import { Prisma, TransactionType } from "@/app/generated/prisma";
import { prisma } from "@/prisma/db";
import { refreshMonthlySummaries } from "@/app/lib/services/summary-service";
import { guessCategory } from "@/app/lib/utils/category-guess";
import { Purchase, todayIn } from "@/app/lib/utils/purchase-parser";

// The phone may send the same purchase twice, when both automations run or a request is repeated
const REPEAT_WINDOW_MS = 60 * 1000;

interface StoreChoice {
  key: string;
  name: string;
  type: TransactionType;
  categoryId: number | null;
}

export async function rememberStore(tx: Prisma.TransactionClient, userId: number, store: StoreChoice): Promise<void> {
  const { key, name, type, categoryId } = store;
  await tx.store.upsert({
    where: { userId_key: { userId, key } },
    update: { type, categoryId },
    create: { userId, key, name, type, categoryId },
  });
}

/**
 * Saves a purchase sent by the phone. A store without a chosen category is saved with a suggestion
 * and marked for review, so the purchase is never missing from the month.
 */
export async function recordPurchase(user: { id: number; time_zone: string | null }, purchase: Purchase) {
  const { storeKey, storeName, amount, foreignAmount } = purchase;
  const userId = user.id;

  return prisma.$transaction(async (tx) => {
    // One purchase at a time per user, so two copies arriving together do not both pass the check
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(503020, ${userId}::int)`;

    const now = new Date();
    const repeated = await tx.transaction.findFirst({
      where: { userId, storeKey, amount, capturedAt: { gte: new Date(now.getTime() - REPEAT_WINDOW_MS) } },
      include: { category: true },
    });
    if (repeated) return { transaction: repeated, isRepeated: true };

    const store = await tx.store.findUnique({ where: { userId_key: { userId, key: storeKey } } });
    const guess = store ? null : guessCategory(storeKey);
    const guessed = guess
      ? await tx.category.findFirst({ where: { userId, name: guess.category, type: guess.type } })
      : null;

    const date = todayIn(user.time_zone, now);
    const transaction = await tx.transaction.create({
      data: {
        userId,
        description: foreignAmount ? `${storeName} (${foreignAmount})` : storeName,
        amount,
        date,
        type: store?.type ?? guess?.type ?? TransactionType.WANTS,
        categoryId: store ? store.categoryId : (guessed?.id ?? null),
        storeKey,
        storeName,
        capturedAt: now,
        needsReview: !store || foreignAmount !== null,
      },
      include: { category: true },
    });

    await tx.user.update({ where: { id: userId }, data: { last_capture_at: now } });
    await refreshMonthlySummaries(tx, userId, date);
    return { transaction, isRepeated: false };
  });
}

/** Stores waiting for a category, the most recent first. */
export async function getStoresToReview(userId: number) {
  const purchases = await prisma.transaction.findMany({
    where: { userId, needsReview: true, storeKey: { not: null } },
    orderBy: { capturedAt: "desc" },
  });

  const stores = new Map<string, { key: string; name: string; categoryId: number | null; purchases: { id: number; description: string; amount: number; date: Date }[] }>();
  for (const { id, storeKey, storeName, categoryId, description, amount, date } of purchases) {
    const key = storeKey!;
    const store = stores.get(key) ?? { key, name: storeName ?? description, categoryId, purchases: [] };
    store.purchases.push({ id, description, amount: amount.toNumber(), date });
    stores.set(key, store);
  }
  return [...stores.values()];
}

/** Applies the chosen category to the waiting purchases of a store and to the next ones. */
export async function confirmStore(
  userId: number,
  key: string,
  category: { id: number; type: TransactionType }
): Promise<number> {
  return prisma.$transaction(async (tx) => {
    const purchases = await tx.transaction.findMany({
      where: { userId, storeKey: key, needsReview: true },
      select: { id: true, date: true, storeName: true },
    });
    if (purchases.length === 0) return 0;

    await rememberStore(tx, userId, {
      key,
      name: purchases[0].storeName ?? key,
      type: category.type,
      categoryId: category.id,
    });
    await tx.transaction.updateMany({
      where: { userId, id: { in: purchases.map(({ id }) => id) } },
      data: { type: category.type, categoryId: category.id, needsReview: false },
    });
    await refreshMonthlySummaries(tx, userId, ...purchases.map(({ date }) => date));
    return purchases.length;
  });
}
