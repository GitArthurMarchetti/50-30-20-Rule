import { BUDGET_COLORS, type BudgetType } from "@/app/lib/budget";

interface ProgressBarProps {
  type: BudgetType;
  progress: number;
  isOverspent: boolean;
}

export default function ProgressBar({ type, progress, isOverspent }: ProgressBarProps) {
  return (
    <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-white/10">
      <span
        className="block h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${progress * 100}%`, backgroundColor: isOverspent ? "var(--color-red)" : BUDGET_COLORS[type] }}
      />
    </span>
  );
}
