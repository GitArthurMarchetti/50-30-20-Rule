"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronRight, Store } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDashboard } from "@/app/context/DashboardContex";
import { captureService, type StoreToReview } from "@/app/lib/client/capture-service";
import type { Category } from "@/app/lib/client/category-service";
import { formatCurrency } from "@/app/lib/formatters";

const GROUPS = [
  { type: "NEEDS", label: "Needs" },
  { type: "WANTS", label: "Wants" },
  { type: "RESERVES", label: "Reserves" },
  { type: "INVESTMENTS", label: "Investments" },
];

interface StoreRowProps {
  store: StoreToReview;
  categories: Category[];
  onConfirm: (key: string, categoryId: number) => Promise<void>;
}

function StoreRow({ store, categories, onConfirm }: StoreRowProps) {
  const [categoryId, setCategoryId] = useState(store.categoryId ? String(store.categoryId) : "");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    setIsSaving(true);
    setError("");
    try {
      await onConfirm(store.key, Number(categoryId));
    } catch {
      setError("Could not save. Try again.");
      setIsSaving(false);
    }
  };

  const total = store.purchases.reduce((sum, { amount }) => sum + amount, 0);
  const isForeign = store.purchases.some(({ description }) => description !== store.name);

  return (
    <li className="rounded-2xl bg-white/5 p-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="min-w-0 truncate font-medium">{isForeign ? store.purchases[0].description : store.name}</h3>
        <span className="tabular-nums">{formatCurrency(total)}</span>
      </div>
      {store.purchases.length > 1 && (
        <p className="mt-1 text-sm text-gray-400">{store.purchases.length} purchases</p>
      )}
      {isForeign && (
        <p className="mt-1 text-sm text-gray-400">
          Paid in another currency. Fix the amount on the dashboard when it reaches your statement.
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <select
          aria-label={`Category for ${store.name}`}
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          className="field min-w-0 flex-1"
        >
          <option value="" disabled>Choose a category</option>
          {GROUPS.map(({ type, label }) => (
            <optgroup key={type} label={label}>
              {categories.filter((category) => category.type === type).map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <button
          type="button"
          onClick={confirm}
          disabled={!categoryId || isSaving}
          className="button-primary"
        >
          {isSaving ? "Saving..." : "Confirm"}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-expense">{error}</p>}
    </li>
  );
}

/** Asks once for the category of each new store sent by the phone. Hidden when there is none. */
export default function StoresToReview({ categories }: { categories: Category[] }) {
  const { refetchData } = useDashboard();
  const [stores, setStores] = useState<StoreToReview[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const load = useCallback(async () => setStores(await captureService.getStoresToReview()), []);

  useEffect(() => {
    load().catch(() => {});
  }, [load]);

  // Purchases arrive while the app is in the background
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") load().then(refetchData).catch(() => {});
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [load, refetchData]);

  const confirm = async (key: string, categoryId: number) => {
    await captureService.confirmStore(key, categoryId);
    const remaining = stores.filter((store) => store.key !== key);
    setStores(remaining);
    if (remaining.length === 0) setIsOpen(false);
    await refetchData();
  };

  if (stores.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex min-h-12 shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl bg-[var(--needs-title-color)] px-4 font-medium text-black transition-opacity hover:opacity-90 xl:rounded-full xl:text-sm"
      >
        <Store size={18} />
        {stores.length === 1 ? "1 new store" : `${stores.length} new stores`}
        <ChevronRight size={18} className="ml-auto" />
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="flex flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>New stores</DialogTitle>
            <DialogDescription>
              Choose a category once. The next purchases there are sorted by themselves.
            </DialogDescription>
          </DialogHeader>
          <ul className="-mx-2 min-h-0 space-y-3 overflow-y-auto px-2">
            {stores.map((store) => (
              <StoreRow key={store.key} store={store} categories={categories} onConfirm={confirm} />
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
