import { BankEntry, BankStatement, Category, Prisma, TransactionType } from "@/app/generated/prisma";
import { prisma } from "@/prisma/db";
import { refreshMonthlySummaries } from "@/app/lib/services/summary-service";
import { findNewMovements, parseMovements, UNLISTED } from "@/app/lib/utils/bank-statement";
import { todayIn } from "@/app/lib/utils/purchase-parser";

const { INCOME, NEEDS, WANTS, RESERVES, INVESTMENTS } = TransactionType;
const DAY_MS = 24 * 60 * 60 * 1000;
// A purchase can take a few days to reach the account
const MATCH_DAYS = 4;

const DESCRIPTIONS: Record<string, string> = {
  PAYROLL: "Salary",
  DEPOSIT: "Deposit",
  "MISC PAYMENT": "Payment received",
  "CUST TRF DR": "Transfer to savings",
  "CUST TRF CR": "Transfer from savings",
  CORRECTION: "Money back",
  "POS PURCHASE": "Card purchase",
  WITHDRAWAL: "Transfer sent",
  "ABM WD": "Cash withdrawal",
  [UNLISTED]: "Not listed by the bank",
};

// First suggestion for each movement, always shown for confirmation
const SUGGESTIONS: Record<string, [TransactionType, string]> = {
  DEPOSIT: [INCOME, "Extra Income"],
  "MISC PAYMENT": [INCOME, "Extra Income"],
  "CUST TRF DR": [RESERVES, "General Savings"],
  "CUST TRF CR": [RESERVES, "General Savings"],
};

export interface StatementInput {
  account: string;
  receivedAt: Date;
  movements: string;
  balance: number | null;
}

type EntryWithStatement = BankEntry & { statement: BankStatement };

function describe(code: string): string {
  return DESCRIPTIONS[code] ?? code.charAt(0) + code.slice(1).toLowerCase();
}

/** Same lock as the purchases of the phone, so nothing is matched while something else is saved. */
function lockUser(tx: Prisma.TransactionClient, userId: number) {
  return tx.$executeRaw`SELECT pg_advisory_xact_lock(503020, ${userId}::int)`;
}

/** Saves the new movements of an email. Sending the same email again changes nothing. */
export async function recordStatement(user: { id: number; time_zone: string | null }, input: StatementInput) {
  const userId = user.id;
  const { account, receivedAt, movements, balance } = input;

  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);

    const previous = await tx.bankStatement.findFirst({
      where: { userId, account },
      orderBy: { receivedAt: "desc" },
    });
    if (previous && previous.receivedAt >= receivedAt) return { added: 0, pending: 0, isRepeated: true };

    const found = findNewMovements(
      previous && { movements: parseMovements(previous.movements), balance: previous.balance?.toNumber() ?? null },
      { movements: parseMovements(movements), balance }
    );
    const statement = await tx.bankStatement.create({ data: { userId, account, receivedAt, movements, balance } });
    // The email is sent early in the morning and shows the movements until the day before
    const date = new Date(todayIn(user.time_zone, receivedAt).getTime() - DAY_MS);

    let pending = 0;
    // The oldest first, so a purchase exists before the correction that cancels it
    for (const { code, amount, isIncoming } of found.reverse()) {
      const entry = await tx.bankEntry.create({
        data: { userId, statementId: statement.id, code, amount, isIncoming, date },
        include: { statement: true },
      });
      const isSettled =
        (await cancelPurchase(tx, entry)) ||
        (await linkTransaction(tx, entry)) ||
        (await saveKnownMovement(tx, entry)) ||
        (await settleUnlisted(tx, entry, previous?.receivedAt));
      if (!isSettled) pending++;
    }
    return { added: found.length, pending, isRepeated: false };
  });
}

/** A correction gives back a purchase that was not chosen yet, so neither one needs an answer. */
async function cancelPurchase(tx: Prisma.TransactionClient, entry: EntryWithStatement): Promise<boolean> {
  if (entry.code !== "CORRECTION") return false;
  const purchase = await tx.bankEntry.findFirst({
    where: {
      userId: entry.userId,
      code: "POS PURCHASE",
      amount: entry.amount,
      isPending: true,
      statement: { account: entry.statement.account },
    },
    orderBy: { id: "desc" },
  });
  if (!purchase) return false;
  await tx.bankEntry.updateMany({ where: { id: { in: [purchase.id, entry.id] } }, data: { isPending: false } });
  return true;
}

/**
 * Looks for the same movement already in Gold Rule, sent by the phone or typed by the user. Each
 * transaction answers for one movement only, so two equal purchases need two transactions.
 */
async function linkTransaction(tx: Prisma.TransactionClient, entry: EntryWithStatement): Promise<boolean> {
  const types = getMatchingTypes(entry);
  if (types.length === 0) return false;

  const isCardMovement = entry.code === "POS PURCHASE" || entry.code === UNLISTED;
  const transaction = await tx.transaction.findFirst({
    where: {
      userId: entry.userId,
      amount: entry.amount,
      type: { in: types },
      bankEntry: null,
      date: { gte: new Date(entry.date.getTime() - MATCH_DAYS * DAY_MS) },
      ...(isCardMovement ? {} : { storeKey: null }),
      OR: [{ date: { lte: entry.date } }, { capturedAt: { lte: entry.statement.receivedAt } }],
    },
    orderBy: [{ date: "desc" }, { id: "desc" }],
  });
  if (!transaction) return false;
  await tx.bankEntry.update({ where: { id: entry.id }, data: { transactionId: transaction.id, isPending: false } });
  return true;
}

function getMatchingTypes({ code, isIncoming }: BankEntry): TransactionType[] {
  if (code === "CUST TRF DR") return [RESERVES, INVESTMENTS];
  if (!isIncoming) return [NEEDS, WANTS, RESERVES, INVESTMENTS];
  return code === "CUST TRF CR" || code === "CORRECTION" ? [] : [INCOME];
}

/** Salary is always income. Transfers between accounts follow the last choice of the user. */
async function saveKnownMovement(tx: Prisma.TransactionClient, entry: EntryWithStatement): Promise<boolean> {
  let category: Category | null = null;
  if (entry.code === "PAYROLL") {
    category = await tx.category.findFirst({ where: { userId: entry.userId, type: INCOME, name: "Salary" } });
    await saveTransaction(tx, entry, { type: INCOME, categoryId: category?.id ?? null });
    return true;
  }
  if (entry.code.startsWith("CUST TRF")) {
    category = await getSavingsChoice(tx, entry.userId);
    if (category) await saveTransaction(tx, entry, { type: category.type, categoryId: category.id });
  }
  return category !== null;
}

async function getSavingsChoice(tx: Prisma.TransactionClient, userId: number): Promise<Category | null> {
  const last = await tx.bankEntry.findFirst({
    where: {
      userId,
      code: { startsWith: "CUST TRF" },
      transaction: { type: { in: [RESERVES, INVESTMENTS] }, categoryId: { not: null } },
    },
    orderBy: { id: "desc" },
    include: { transaction: { include: { category: true } } },
  });
  return last?.transaction?.category ?? null;
}

/** Purchases of the phone explain part of what the email did not list. Only the rest is asked. */
async function settleUnlisted(
  tx: Prisma.TransactionClient,
  entry: EntryWithStatement,
  since: Date | undefined
): Promise<boolean> {
  if (entry.code !== UNLISTED || entry.isIncoming) return false;
  const { _sum } = await tx.transaction.aggregate({
    where: {
      userId: entry.userId,
      bankEntry: null,
      capturedAt: { gt: since, lte: entry.statement.receivedAt },
    },
    _sum: { amount: true },
  });
  const rest = entry.amount.sub(_sum.amount ?? 0);
  if (rest.isNegative()) return false;
  await tx.bankEntry.update({
    where: { id: entry.id },
    data: rest.isZero() ? { isPending: false } : { amount: rest },
  });
  return rest.isZero();
}

/** Money that comes back lowers the type it left, so savings used again are not income. */
async function saveTransaction(
  tx: Prisma.TransactionClient,
  entry: BankEntry,
  { type, categoryId }: { type: TransactionType; categoryId: number | null }
): Promise<void> {
  const isReturn = entry.isIncoming && type !== INCOME;
  const transaction = await tx.transaction.create({
    data: {
      userId: entry.userId,
      description: describe(entry.code),
      amount: isReturn ? entry.amount.neg() : entry.amount,
      date: entry.date,
      type,
      categoryId,
    },
  });
  await tx.bankEntry.update({ where: { id: entry.id }, data: { transactionId: transaction.id, isPending: false } });
  await refreshMonthlySummaries(tx, entry.userId, entry.date);
}

/** Movements waiting for an answer, after checking what the user added since the email arrived. */
export async function getEntriesToReview(userId: number) {
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const entries = await tx.bankEntry.findMany({
      where: { userId, isPending: true },
      orderBy: { id: "desc" },
      include: { statement: true },
    });
    if (entries.length === 0) return [];

    const categories = await tx.category.findMany({ where: { userId } });
    const waiting = [];
    for (const entry of entries) {
      if (await linkTransaction(tx, entry)) continue;
      const [type, name] = SUGGESTIONS[entry.code] ?? [];
      waiting.push({
        id: entry.id,
        description: describe(entry.code),
        amount: entry.amount.toNumber(),
        isIncoming: entry.isIncoming,
        isUnlisted: entry.code === UNLISTED,
        date: entry.date,
        categoryId: categories.find((category) => category.type === type && category.name === name)?.id ?? null,
      });
    }
    return waiting;
  });
}

/** Saves a movement in the chosen category, or only closes it when there is none. */
export async function resolveEntry(userId: number, id: number, category: Category | null): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const entry = await tx.bankEntry.findFirst({ where: { id, userId, isPending: true } });
    if (!entry) return false;
    if (category) await saveTransaction(tx, entry, { type: category.type, categoryId: category.id });
    else await tx.bankEntry.update({ where: { id }, data: { isPending: false } });
    return true;
  });
}
