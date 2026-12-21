import { BUDGET_COLORS, BUDGET_LABELS, BUDGET_TYPES, getBudgetProgress, type BudgetType } from "@/app/lib/budget";
import { formatCurrency } from "@/app/lib/formatters";
import ProgressBar from "./ProgressBar";

interface BudgetTilesProps {
  amounts: Record<BudgetType, number>;
  selected: BudgetType;
  onSelect: (type: BudgetType) => void;
}

/** On small screens, the totals of each type double as the switch between their lists. */
export default function BudgetTiles({ amounts, selected, onSelect }: BudgetTilesProps) {
  return (
    <div role="group" aria-label="Budget" className="grid grid-cols-2 gap-2 sm:grid-cols-5 xl:hidden">
      {BUDGET_TYPES.map((type) => {
        const budget = getBudgetProgress(type, amounts[type], amounts.INCOME);
        const isSelected = type === selected;
        return (
          <button
            key={type}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(type)}
            style={isSelected ? { boxShadow: `inset 0 0 0 1.5px ${BUDGET_COLORS[type]}` } : undefined}
            className={`secondary-background flex cursor-pointer flex-col rounded-2xl p-4 text-left transition-[box-shadow,background-color] duration-200 ${
              type === "INCOME" ? "max-sm:col-span-2 max-sm:flex-row max-sm:items-center max-sm:justify-between" : ""
            }`}
          >
            <span className="text-sm font-medium" style={{ color: BUDGET_COLORS[type] }}>{BUDGET_LABELS[type]}</span>
            <span className={`text-lg font-semibold tabular-nums sm:mt-1 ${type === "INCOME" ? "" : "mt-1"}`}>
              {formatCurrency(amounts[type])}
            </span>
            {budget && (
              <span className="mt-3 w-full">
                <ProgressBar type={type} progress={budget.progress} isOverspent={budget.isOverspent} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
