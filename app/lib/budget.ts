import type { TransactionType } from "@/app/generated/prisma";

export type BudgetType = Exclude<TransactionType, "ROLLOVER">;

export const BUDGET_TYPES: BudgetType[] = ["INCOME", "NEEDS", "WANTS", "RESERVES", "INVESTMENTS"];

export const BUDGET_LABELS: Record<BudgetType, string> = {
  INCOME: "Income",
  NEEDS: "Needs",
  WANTS: "Wants",
  RESERVES: "Reserves",
  INVESTMENTS: "Investments",
};

export const BUDGET_COLORS: Record<BudgetType, string> = {
  INCOME: "var(--income-title-color)",
  NEEDS: "var(--needs-title-color)",
  WANTS: "var(--wants-title-color)",
  RESERVES: "var(--reserves-title-color)",
  INVESTMENTS: "var(--investments-title-color)",
};

/** Share of the monthly income meant for each type. Income itself has no limit. */
export const BUDGET_SHARES: Record<BudgetType, number | null> = {
  INCOME: null,
  NEEDS: 0.5,
  WANTS: 0.3,
  RESERVES: 0.1,
  INVESTMENTS: 0.1,
};

export interface BudgetProgress {
  target: number;
  /** How much of the target is used, from 0 to 1. */
  progress: number;
  remaining: number;
  /** Spending too much is a warning. Saving more than planned is not. */
  isOverspent: boolean;
}

export function getBudgetProgress(type: BudgetType, amount: number, income: number): BudgetProgress | null {
  const share = BUDGET_SHARES[type];
  if (share === null) return null;

  const target = Math.round(income * share * 100) / 100;
  const remaining = Math.round((target - amount) * 100) / 100;
  return {
    target,
    remaining,
    progress: target > 0 ? Math.min(Math.max(amount / target, 0), 1) : amount > 0 ? 1 : 0,
    isOverspent: remaining < 0 && (type === "NEEDS" || type === "WANTS"),
  };
}
