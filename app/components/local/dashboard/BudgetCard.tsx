import { Plus, Trash2 } from "lucide-react";
import { BUDGET_COLORS, BUDGET_LABELS, BUDGET_SHARES, getBudgetProgress, type BudgetType } from "@/app/lib/budget";
import { formatCurrency } from "@/app/lib/formatters";
import type { TransactionItem } from "@/app/types/dashboardTypes";
import ProgressBar from "./ProgressBar";

interface BudgetCardProps {
  type: BudgetType;
  amount: number;
  income: number;
  items: TransactionItem[];
  categoryNames: Map<number, string>;
  deletingIds: number[];
  /** Small screens show one card at a time. */
  isSelected: boolean;
  onAdd: (type: BudgetType) => void;
  onEdit: (item: TransactionItem) => void;
  onDelete: (id: number) => void;
}

// Dates are stored as midnight UTC
const formatDay = (date: Date | string) =>
  new Date(date).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });

export default function BudgetCard({
  type,
  amount,
  income,
  items,
  categoryNames,
  deletingIds,
  isSelected,
  onAdd,
  onEdit,
  onDelete,
}: BudgetCardProps) {
  const label = BUDGET_LABELS[type];
  const budget = getBudgetProgress(type, amount, income);
  const share = BUDGET_SHARES[type];

  return (
    <section
      aria-label={label}
      className={`secondary-background min-h-0 flex-col overflow-hidden rounded-2xl ${isSelected ? "flex" : "hidden xl:flex"}`}
    >
      <header className="px-5 pt-5 xl:pb-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold" style={{ color: BUDGET_COLORS[type] }}>
            {label}
            {share !== null && <span className="ml-2 text-sm font-normal text-gray-400">{share * 100}%</span>}
          </h2>
          <button
            type="button"
            onClick={() => onAdd(type)}
            aria-label={`Add to ${label}`}
            className="-my-1 -mr-2 hidden size-9 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-white/10 hover:text-white xl:flex"
          >
            <Plus size={20} />
          </button>
        </div>
        <p className="mt-1 hidden text-2xl font-semibold tracking-tight tabular-nums xl:block">{formatCurrency(amount)}</p>
        {budget && (
          <>
            <div className="mt-3 hidden xl:block">
              <ProgressBar type={type} progress={budget.progress} isOverspent={budget.isOverspent} />
            </div>
            <p className={`mt-1 text-sm xl:mt-2 ${budget.isOverspent ? "text-expense" : "text-gray-400"}`}>
              {budget.target === 0
                ? "Add your income to see the limit"
                : budget.remaining >= 0
                  ? `${formatCurrency(budget.remaining)} left of ${formatCurrency(budget.target)}`
                  : budget.isOverspent
                    ? `${formatCurrency(-budget.remaining)} over ${formatCurrency(budget.target)}`
                    : `${formatCurrency(-budget.remaining)} above the ${formatCurrency(budget.target)} goal`}
            </p>
          </>
        )}
      </header>

      {items.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-gray-400">Nothing here this month</p>
      ) : (
        <ul className="min-h-0 flex-1 p-2 xl:overflow-y-auto">
          {items.map((item) => (
            <li
              key={item.id}
              className={`group relative rounded-xl transition-[opacity,background-color] hover:bg-white/5 ${
                deletingIds.includes(item.id) ? "pointer-events-none opacity-40" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-xl px-3 py-3 text-left"
              >
                <span className="truncate font-medium">{item.description}</span>
                <span className={`tabular-nums transition-opacity [@media(hover:hover)]:group-hover:opacity-0 ${type === "INCOME" ? "text-income" : ""}`}>
                  {formatCurrency(item.amount)}
                </span>
                <span className="col-span-2 truncate text-sm text-gray-400">
                  {formatDay(item.date)}
                  {item.categoryId && categoryNames.has(item.categoryId) && ` · ${categoryNames.get(item.categoryId)}`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete ${item.description}`}
                className="absolute right-2 top-1/2 hidden size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-red-400 opacity-0 transition-opacity hover:bg-red-500/15 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex"
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
