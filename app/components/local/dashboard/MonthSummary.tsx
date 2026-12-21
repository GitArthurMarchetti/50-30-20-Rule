import type { BudgetType } from "@/app/lib/budget";
import { formatCurrency } from "@/app/lib/formatters";
import SplitBar from "./SplitBar";

interface MonthSummaryProps {
  amounts: Record<BudgetType, number>;
  available: number;
  previousBalance: number;
  result: number;
}

export default function MonthSummary({ amounts, available, previousBalance, result }: MonthSummaryProps) {
  const previous =
    previousBalance === 0
      ? ""
      : previousBalance > 0
        ? `, with ${formatCurrency(previousBalance)} from previous months`
        : `, after ${formatCurrency(-previousBalance)} missing from previous months`;

  return (
    <section aria-label="Month summary" className="grid gap-5 xl:grid-cols-[auto_1fr] xl:items-end xl:gap-12">
      <div>
        <h2 className="text-sm text-gray-400">{result < 0 ? "Short this month" : "Left this month"}</h2>
        <p className={`mt-1 text-5xl font-semibold tracking-tight tabular-nums ${result < 0 ? "text-expense" : ""}`}>
          {formatCurrency(Math.abs(result))}
        </p>
      </div>
      <div className="xl:pb-2">
        <SplitBar amounts={amounts} available={available} className="h-3" />
        <p className="mt-2 text-sm text-gray-400">
          {formatCurrency(available)} available{previous}
        </p>
      </div>
    </section>
  );
}
