import { Decimal } from "@prisma/client/runtime/library";
import { prisma } from "@/prisma/db";
import { getBalanceBefore } from "./summary-service";

export async function getAnnualSummary(userId: number, year: number) {
  const firstDay = new Date(Date.UTC(year, 0, 1));
  const [startingBalance, summaries] = await Promise.all([
    getBalanceBefore(userId, firstDay),
    prisma.monthlySummary.findMany({
      where: { userId, month_year: { gte: firstDay, lt: new Date(Date.UTC(year + 1, 0, 1)) } },
      orderBy: { month_year: "asc" },
    }),
  ]);

  const zero = new Decimal(0);
  const totals = {
    total_income: zero,
    needs_expenses: zero,
    wants_expenses: zero,
    total_savings: zero,
    total_investments: zero,
  };
  let balance = startingBalance;

  const months = summaries.map((summary) => {
    const { total_income, needs_expenses, wants_expenses, total_savings, total_investments } = summary;
    totals.total_income = totals.total_income.add(total_income);
    totals.needs_expenses = totals.needs_expenses.add(needs_expenses);
    totals.wants_expenses = totals.wants_expenses.add(wants_expenses);
    totals.total_savings = totals.total_savings.add(total_savings);
    totals.total_investments = totals.total_investments.add(total_investments);
    balance = balance
      .add(total_income)
      .sub(needs_expenses)
      .sub(wants_expenses)
      .sub(total_savings)
      .sub(total_investments);

    return {
      month: summary.month_year.getUTCMonth(),
      total_income,
      needs_expenses,
      wants_expenses,
      total_savings,
      total_investments,
      final_balance: balance,
    };
  });

  return { year, ...totals, final_balance: balance, months };
}
