import { BUDGET_COLORS, BUDGET_LABELS, BUDGET_TYPES, type BudgetType } from "@/app/lib/budget";
import { formatCurrency } from "@/app/lib/formatters";

interface SplitBarProps {
  amounts: Record<BudgetType, number>;
  available: number;
  className?: string;
}

const SPENDING_TYPES = BUDGET_TYPES.filter((type) => type !== "INCOME");

/** Where the money of the month went, in the color of each type. The empty part is what is left. */
export default function SplitBar({ amounts, available, className = "" }: SplitBarProps) {
  const spent = SPENDING_TYPES.reduce((sum, type) => sum + amounts[type], 0);
  const total = Math.max(available, spent);
  const used = SPENDING_TYPES.filter((type) => amounts[type] > 0);

  return (
    <div
      role="img"
      aria-label={used.map((type) => `${BUDGET_LABELS[type]} ${formatCurrency(amounts[type])}`).join(", ") || "Nothing spent"}
      className={`flex gap-0.5 overflow-hidden rounded-full bg-white/10 ${className}`}
    >
      {used.map((type) => (
        <div
          key={type}
          className="min-w-1 transition-[width] duration-500 ease-out"
          style={{ width: `${(amounts[type] / total) * 100}%`, backgroundColor: BUDGET_COLORS[type] }}
        />
      ))}
    </div>
  );
}
