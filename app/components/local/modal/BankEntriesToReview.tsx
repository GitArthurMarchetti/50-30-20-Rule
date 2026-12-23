"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Landmark } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CategorySelect from "@/app/components/local/modal/CategorySelect";
import { useDashboard } from "@/app/context/DashboardContex";
import { captureService, type BankEntryToReview } from "@/app/lib/client/capture-service";
import type { Category } from "@/app/lib/client/category-service";
import { formatCurrency } from "@/app/lib/formatters";

interface EntryRowProps {
  entry: BankEntryToReview;
  categories: Category[];
  onResolve: (id: number, categoryId: number | null) => Promise<void>;
}

function EntryRow({ entry, categories, onResolve }: EntryRowProps) {
  const [categoryId, setCategoryId] = useState(entry.categoryId ? String(entry.categoryId) : "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const resolve = async (choice: number | null) => {
    setIsSaving(true);
    setError("");
    try {
      await onResolve(entry.id, choice);
    } catch {
      setError("Could not save. Try again.");
      setIsSaving(false);
    }
  };

  const type = categories.find(({ id }) => String(id) === categoryId)?.type;
  const day = new Date(entry.date).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });

  return (
    <li className="rounded-2xl bg-white/5 p-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="min-w-0 truncate font-medium">{entry.description}</h3>
        <span className={`tabular-nums ${entry.isIncoming ? "text-income" : ""}`}>
          {entry.isIncoming ? "+" : "-"}{formatCurrency(entry.amount)}
        </span>
      </div>
      <p className="mt-1 text-sm text-gray-400">
        {entry.isUnlisted
          ? `The email of ${day} shows only five movements. Check your account for the rest.`
          : entry.isIncoming && type && type !== "INCOME"
            ? `Around ${day}. Lowers what you used in this category.`
            : `Around ${day}`}
      </p>
      <div className="mt-3 flex">
        <CategorySelect
          label={`Category for ${entry.description}, ${formatCurrency(entry.amount)}`}
          value={categoryId}
          categories={categories}
          hasIncome={entry.isIncoming}
          onChange={setCategoryId}
        />
      </div>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={() => resolve(null)} disabled={isSaving} className="button-soft flex-1">
          Do not add
        </button>
        <button
          type="button"
          onClick={() => resolve(Number(categoryId))}
          disabled={!categoryId || isSaving}
          className="button-primary flex-1"
        >
          {isSaving ? "Saving..." : "Add"}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-expense">{error}</p>}
    </li>
  );
}

/** Asks about the bank movements that Gold Rule could not sort alone. Hidden when there is none. */
export default function BankEntriesToReview({ categories }: { categories: Category[] }) {
  const { refetchData } = useDashboard();
  const [entries, setEntries] = useState<BankEntryToReview[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const load = useCallback(async () => setEntries(await captureService.getBankEntries()), []);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") load().catch(() => {});
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [load]);

  const resolve = async (id: number, categoryId: number | null) => {
    await captureService.resolveBankEntry(id, categoryId);
    const remaining = entries.filter((entry) => entry.id !== id);
    setEntries(remaining);
    if (remaining.length === 0) setIsOpen(false);
    await refetchData();
  };

  if (entries.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex min-h-12 shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl bg-[var(--income-title-color)] px-4 font-medium text-black transition-opacity hover:opacity-90 xl:rounded-full xl:text-sm"
      >
        <Landmark size={18} />
        {entries.length} from your bank
        <ChevronRight size={18} className="ml-auto" />
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>From your bank</DialogTitle>
            <DialogDescription>
              These are not in Gold Rule yet. If you already added one with another amount, do not add it again.
            </DialogDescription>
          </DialogHeader>
          <ul className="-mx-2 min-h-0 space-y-3 overflow-y-auto px-2">
            {entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} categories={categories} onResolve={resolve} />
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
