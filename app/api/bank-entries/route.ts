import { NextResponse } from "next/server";
import { TransactionType } from "@/app/generated/prisma";
import { prisma } from "@/prisma/db";
import { AuthenticatedHandler, withAuth } from "@/app/lib/auth-helpers";
import { badRequestResponse, notFoundResponse } from "@/app/lib/errors/responses";
import { getEntriesToReview, resolveEntry } from "@/app/lib/services/bank-service";
import { safeParseJson } from "@/app/lib/validators";

type Handler = AuthenticatedHandler<Record<string, never>>;

const getHandler: Handler = async (_request, _context, { userId }) =>
  NextResponse.json(await getEntriesToReview(userId));

/** Without a category, the movement is closed and nothing is added. */
const postHandler: Handler = async (request, _context, { userId }) => {
  const { data } = await safeParseJson<{ id?: unknown; categoryId?: unknown } | null>(request);
  const { id, categoryId } = data ?? {};
  if (!Number.isInteger(id) || (categoryId !== null && !Number.isInteger(categoryId))) {
    return badRequestResponse("Movement ID and category ID are required");
  }

  const entry = await prisma.bankEntry.findFirst({ where: { id: id as number, userId } });
  if (!entry) return notFoundResponse("Movement not found");

  const category =
    categoryId === null
      ? null
      : await prisma.category.findFirst({
          where: {
            id: categoryId as number,
            userId,
            type: { notIn: [TransactionType.ROLLOVER, ...(entry.isIncoming ? [] : [TransactionType.INCOME])] },
          },
        });
  if (categoryId !== null && !category) return notFoundResponse("Category not found");

  const isResolved = await resolveEntry(userId, entry.id, category);
  return isResolved ? NextResponse.json({ id: entry.id }) : notFoundResponse("Movement not found");
};

export const GET = withAuth(getHandler, { requireCsrf: false, requireContentType: false });
export const POST = withAuth(postHandler);
