"use client";

import { ReactNode, useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyField({ label, value, isLong = false }: { label: string; value: string; isLong?: boolean }) {
  const [isCopied, setIsCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(value);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="mt-3">
      <p className="mb-1 text-sm text-gray-400">{label}</p>
      <div className={`flex gap-2 rounded-xl bg-[var(--background)] py-1 pl-3 pr-1 ${isLong ? "items-start" : "items-center"}`}>
        {isLong ? (
          <pre tabIndex={0} aria-label={label} className="max-h-56 min-w-0 [color-scheme:dark] flex-1 overflow-auto py-2 text-xs leading-relaxed">{value}</pre>
        ) : (
          <code className="min-w-0 flex-1 break-all py-2 text-sm">{value}</code>
        )}
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label}`}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-300 transition-colors hover:bg-white/10"
        >
          {isCopied ? <Check size={18} className="text-income" /> : <Copy size={18} />}
        </button>
      </div>
      <span role="status" className="sr-only">{isCopied ? "Copied" : ""}</span>
    </div>
  );
}

export function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="secondary-background rounded-2xl p-5">
      <h2 className="font-semibold">{number}. {title}</h2>
      <div className="mt-2 leading-relaxed text-gray-300">{children}</div>
    </li>
  );
}
