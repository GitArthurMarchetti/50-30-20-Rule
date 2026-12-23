"use client";

import { useRef, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/app/context/ToastContext";
import { BUDGET_COLORS, BUDGET_LABELS, BUDGET_TYPES, type BudgetType } from "@/app/lib/budget";
import type { Category } from "@/app/lib/client/category-service";
import { transactionService } from "@/app/lib/client/transaction-service";
import { dayToDate, suggestedDay } from "@/app/lib/months";
import { parseAmountString } from "@/app/lib/utils/amount-parser";
import type { TransactionItem } from "@/app/types/dashboardTypes";

interface TransactionFormProps {
  /** The transaction to edit. Without it, the form creates a new one. */
  transaction?: TransactionItem;
  defaultType: BudgetType;
  selectedDate: Date;
  categories: Category[];
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDelete: (id: number) => void;
}

// Digits are all 1ch wide. Dots and commas take less than half of that.
const getAmountWidth = (text: string) => {
  const digits = text.replace(/\D/g, "").length;
  return `${digits + (text.length - digits) * 0.45 + 0.1}ch`;
};

export default function TransactionForm({
  transaction,
  defaultType,
  selectedDate,
  categories,
  onClose,
  onSaved,
  onDelete,
}: TransactionFormProps) {
  const { showToast } = useToast();
  const amountRef = useRef<HTMLInputElement>(null);
  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState(transaction ? transaction.amount.toFixed(2) : "");
  const [description, setDescription] = useState(transaction?.description ?? "");
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ? String(transaction.categoryId) : "");
  const [day, setDay] = useState(() =>
    transaction ? new Date(transaction.date).toISOString().slice(0, 10) : suggestedDay(selectedDate)
  );
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const changeType = (next: BudgetType) => {
    if (next === type) return;
    setType(next);
    setCategoryId("");
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const value = parseAmountString(amount);
    // Money that came back is saved as a negative amount and can stay that way
    if (!value || (value < 0 && !(transaction && transaction.amount < 0))) {
      setError("Enter an amount greater than zero.");
      amountRef.current?.focus();
      return;
    }

    setIsSaving(true);
    setError("");
    const data = {
      description: description.trim(),
      amount: value,
      type,
      date: dayToDate(day),
      categoryId: categoryId ? Number(categoryId) : null,
    };
    try {
      await (transaction ? transactionService.update(transaction.id, data) : transactionService.create(data));
      showToast(transaction ? "Changes saved" : `Added to ${BUDGET_LABELS[type]}`);
      onClose();
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Try again.");
      setIsSaving(false);
    }
  };

  const remove = () => {
    if (!transaction) return;
    onDelete(transaction.id);
    onClose();
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-md"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          if (!transaction) amountRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{transaction ? "Edit transaction" : "New transaction"}</DialogTitle>
          <DialogDescription className="sr-only">Type, amount, name, category and date.</DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="grid min-w-0 gap-5">
          <div>
            <label htmlFor="amount" className="sr-only">Amount</label>
            <div className="flex items-baseline justify-center gap-1 text-5xl font-semibold tracking-tight">
              <span className="text-2xl text-gray-400">$</span>
              <input
                ref={amountRef}
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/[^\d.,]/g, ""))}
                className="min-w-0 max-w-full bg-transparent tabular-nums outline-none placeholder:text-white/20"
                style={{ width: getAmountWidth(amount || "0.00") }}
                required
              />
            </div>
          </div>

          <div role="group" aria-label="Type" className="grid grid-cols-6 gap-1.5">
            {BUDGET_TYPES.map((option, index) => (
              <button
                key={option}
                type="button"
                aria-pressed={option === type}
                onClick={() => changeType(option)}
                style={option === type ? { backgroundColor: BUDGET_COLORS[option] } : undefined}
                className={`h-11 cursor-pointer rounded-xl text-sm font-medium transition-colors ${index < 3 ? "col-span-2" : "col-span-3"} ${
                  option === type ? "text-black" : "bg-white/5 text-gray-300 hover:bg-white/10"
                }`}
              >
                {BUDGET_LABELS[option]}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="description" className="field-label">Name</label>
            <input
              id="description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={255}
              pattern=".*\S.*"
              title="Enter a name"
              className="field"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0">
              <label htmlFor="categoryId" className="field-label">Category</label>
              <select
                id="categoryId"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className="field"
              >
                <option value="">No category</option>
                {categories.filter((category) => category.type === type).map(({ id, name }) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            </div>
            <div className="min-w-0">
              <label htmlFor="date" className="field-label">Date</label>
              <input
                id="date"
                type="date"
                value={day}
                onChange={(event) => setDay(event.target.value)}
                className="field"
                required
              />
            </div>
          </div>

          {error && <p role="alert" className="text-sm text-expense">{error}</p>}

          <div className="flex gap-3">
            {transaction && (
              <button type="button" onClick={remove} className="button-soft text-red-400">Delete</button>
            )}
            <button type="submit" disabled={isSaving} className="button-primary flex-1">
              {isSaving ? "Saving..." : transaction ? "Save" : `Add to ${BUDGET_LABELS[type]}`}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
