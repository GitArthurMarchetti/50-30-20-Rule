"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CopyField, Step } from "@/app/components/local/capture/SetupGuide";
import { getBankScript } from "@/app/lib/bank-script";
import { captureService } from "@/app/lib/client/capture-service";

export default function BankEmailsPage() {
  const [script, setScript] = useState("");
  const [lastBankEmailAt, setLastBankEmailAt] = useState<string | null>(null);

  useEffect(() => {
    // The Swedish format is year, month and day
    setScript(getBankScript(window.location.origin, new Date().toLocaleDateString("sv")));
    captureService.getStatus().then((status) => setLastBankEmailAt(status.lastBankEmailAt)).catch(() => {});
  }, []);

  return (
    <main className="mx-auto max-w-2xl p-4 sm:p-8">
      <Link href="/capture" className="-ml-1 inline-flex min-h-11 items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">
        <ArrowLeft size={18} /> Automatic purchases
      </Link>

      <h1 className="mt-4 text-3xl font-semibold tracking-tight">Bank emails</h1>
      <p className="mt-3 leading-relaxed text-gray-300">
        Salary, deposits and transfers do not go through Apple Pay. Scotiabank lists them in a daily email, and a
        script in your Gmail sends that list here. Purchases that your iPhone already sent are not added again.
      </p>
      {lastBankEmailAt && (
        <p className="mt-4 text-sm text-gray-400">
          Last email received: {new Date(lastBankEmailAt).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" })}
        </p>
      )}

      <ol className="mt-8 space-y-4">
        <Step number={1} title="Turn on the emails">
          <p>
            In the Scotiabank app, open InfoAlerts and turn on Email for{" "}
            <strong>Last 5 transactions (bank accounts)</strong> and <strong>Account balance</strong>, every day.
          </p>
        </Step>

        <Step number={2} title="Create the script">
          <p>
            On a computer, open{" "}
            <a href="https://script.google.com/create" target="_blank" rel="noreferrer" className="underline underline-offset-4">
              script.google.com
            </a>{" "}
            with the Gmail that receives the emails. Replace what is there with this and save.
          </p>
          <CopyField label="Script" value={script} isLong />
        </Step>

        <Step number={3} title="Add your key">
          <p>
            Open Project Settings and add a script property named <strong>CAPTURE_KEY</strong>. The value is the key of
            your iPhone shortcut: copy it from the Authorization header there. A new key would stop the shortcut.
          </p>
        </Step>

        <Step number={4} title="Start it">
          <p>
            Back in the editor, choose <strong>start</strong> and tap Run. Google asks for access to your Gmail and warns
            that the app is not verified, because the script is yours. It only reads the emails of Scotiabank.
          </p>
        </Step>
      </ol>
    </main>
  );
}
