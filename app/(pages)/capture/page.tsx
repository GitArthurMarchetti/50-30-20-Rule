"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, Landmark } from "lucide-react";
import { CopyField, Step } from "@/app/components/local/capture/SetupGuide";
import { captureService, type CaptureStatus } from "@/app/lib/client/capture-service";

export default function CapturePage() {
  const [status, setStatus] = useState<CaptureStatus>();
  const [key, setKey] = useState("");
  const [origin, setOrigin] = useState("");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
    captureService.getStatus().then(setStatus).catch(() => setError("Could not load. Refresh the page to try again."));
  }, []);

  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setIsBusy(false);
    }
  };

  const createKey = () => {
    if (status?.hasKey && !confirm("The current key stops working. The shortcut and the bank script need the new one. Continue?")) return;
    run(async () => {
      setKey((await captureService.createKey()).key);
      setStatus({ hasKey: true, lastCaptureAt: null, lastBankEmailAt: status?.lastBankEmailAt ?? null });
    });
  };

  const removeKey = () => {
    if (!confirm("Purchases and bank emails stop arriving. Continue?")) return;
    run(async () => {
      await captureService.removeKey();
      setKey("");
      setStatus({ hasKey: false, lastCaptureAt: null, lastBankEmailAt: status?.lastBankEmailAt ?? null });
    });
  };

  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-8">
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">
        <ArrowLeft size={18} /> Dashboard
      </Link>

      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Automatic purchases</h1>
      <p className="mt-3 leading-relaxed text-gray-300">
        Pay with Apple Pay and the purchase shows up here, already sorted. Your iPhone sends only the store and
        the amount. Open this page on your iPhone to copy the values.
      </p>

      {status?.hasKey && (
        <p className="mt-4 text-sm text-gray-400">
          {status.lastCaptureAt
            ? `Last purchase received: ${new Date(status.lastCaptureAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}`
            : "Waiting for the first purchase."}
        </p>
      )}
      {error && <p role="alert" className="mt-4 text-expense">{error}</p>}

      <ol className="mt-8 space-y-4">
        <Step number={1} title="Create your key">
          <p>It only lets your iPhone add purchases. It cannot read your data.</p>
          {key ? (
            <>
              <CopyField label="Authorization" value={`Bearer ${key}`} />
              <p className="mt-2 text-sm text-gray-400">Copy it now. It is not shown again.</p>
            </>
          ) : (
            status && (
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" onClick={createKey} disabled={isBusy} className="button-primary">
                  {status.hasKey ? "Replace key" : "Create key"}
                </button>
                {status.hasKey && (
                  <button type="button" onClick={removeKey} disabled={isBusy} className="button-soft text-red-400">
                    Turn off
                  </button>
                )}
              </div>
            )
          )}
        </Step>

        <Step number={2} title="Create the automation">
          <p>
            In the Shortcuts app, open Automation, tap + and choose <strong>Notification</strong>. Select the{" "}
            <strong>Wallet</strong> app and <strong>Run Immediately</strong>. This needs iOS 27.
          </p>
        </Step>

        <Step number={3} title="Send the purchase">
          <p>
            Add the action <strong>Get Contents of URL</strong>, paste this address and set the method to{" "}
            <strong>POST</strong>.
          </p>
          <CopyField label="URL" value={`${origin}/api/capture`} />
          <p className="mt-4">
            Under Headers, add <strong>Authorization</strong> with the value from step 1. Under Request Body, choose
            JSON and add two text fields:
          </p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt><code>store</code></dt>
            <dd>Shortcut Input, then Subtitle</dd>
            <dt><code>amount</code></dt>
            <dd>Shortcut Input, then Body</dd>
          </dl>
        </Step>

        <Step number={4} title="Buy something">
          <p>New stores wait for you on the dashboard. Choose a category once and Gold Rule remembers it.</p>
        </Step>
      </ol>

      <Link
        href="/capture/bank"
        className="secondary-background mt-4 flex items-center gap-4 rounded-2xl p-5 transition-opacity hover:opacity-80"
      >
        <Landmark size={20} className="shrink-0" />
        <span>
          <strong className="font-semibold">Add salary and transfers</strong>
          <span className="block text-sm text-gray-400">From the daily emails of Scotiabank</span>
        </span>
        <ChevronRight size={18} className="ml-auto shrink-0" />
      </Link>
    </main>
  );
}
