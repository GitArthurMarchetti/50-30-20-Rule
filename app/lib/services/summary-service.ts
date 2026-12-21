import { Decimal } from "@prisma/client/runtime/library";
import { Prisma } from "@/app/generated/prisma";
import { prisma } from "@/prisma/db";
import { startOfMonth, startOfNextMonth } from "@/app/lib/months";

/**
 * Rebuilds the MonthlySummary of the given dates from their transactions, then every balance of the
 * user, because a change in one month also changes all the later ones. Call it inside the same
 * database transaction that creates, edits or deletes a Transaction.
 */
export async function refreshMonthlySummaries(
  tx: Prisma.TransactionClient,
  userId: number,
  ...dates: Date[]
): Promise<void> {
  const months = new Set(dates.map((date) => startOfMonth(date).getTime()));

  for (const time of months) {
    const month = new Date(time);
    const totals = await tx.transaction.groupBy({
      by: ["type"],
      where: { userId, date: { gte: month, lt: startOfNextMonth(month) } },
      _sum: { amount: true },
    });
    const total = (type: string) => totals.find((t) => t.type === type)?._sum.amount ?? new Decimal(0);
    const data = {
      total_income: total("INCOME"),
      needs_expenses: total("NEEDS"),
      wants_expenses: total("WANTS"),
      total_savings: total("RESERVES"),
      total_investments: total("INVESTMENTS"),
    };

    await tx.monthlySummary.upsert({
      where: { userId_month_year: { userId, month_year: month } },
      update: data,
      create: { ...data, userId, month_year: month, final_balance: 0 },
    });
  }

  await tx.$executeRaw`
    UPDATE monthly_summaries AS summary
    SET final_balance = running.balance
    FROM (
      SELECT id, SUM(total_income - needs_expenses - wants_expenses - total_savings - total_investments)
                   OVER (ORDER BY month_year) AS balance
      FROM monthly_summaries
      WHERE "userId" = ${userId}
    ) AS running
    WHERE summary.id = running.id AND summary.final_balance <> running.balance
  `;
}

/**
 * What is left from all the months before the given one. Adds up the monthly totals instead of
 * reading the last final_balance, so months without transactions do not reset it.
 */
export async function getBalanceBefore(userId: number, month: Date): Promise<Decimal> {
  const { _sum } = await prisma.monthlySummary.aggregate({
    where: { userId, month_year: { lt: startOfMonth(month) } },
    _sum: {
      total_income: true,
      needs_expenses: true,
      wants_expenses: true,
      total_savings: true,
      total_investments: true,
    },
  });

  return (_sum.total_income ?? new Decimal(0))
    .sub(_sum.needs_expenses ?? 0)
    .sub(_sum.wants_expenses ?? 0)
    .sub(_sum.total_savings ?? 0)
    .sub(_sum.total_investments ?? 0);
}
