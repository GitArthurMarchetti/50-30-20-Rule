import { NextResponse } from "next/server";
import { TransactionType } from "@/app/generated/prisma";
import { prisma } from "@/prisma/db";
import { AuthenticatedHandler, withAuth } from "@/app/lib/auth-helpers";
import { badRequestResponse, notFoundResponse } from "@/app/lib/errors/responses";
import { confirmStore, getStoresToReview } from "@/app/lib/services/store-service";
import { safeParseJson } from "@/app/lib/validators";

type Handler = AuthenticatedHandler<Record<string, never>>;

const getHandler: Handler = async (_request, _context, { userId }) =>
  NextResponse.json(await getStoresToReview(userId));

const postHandler: Handler = async (request, _context, { userId }) => {
  const { data } = await safeParseJson<{ key?: unknown; categoryId?: unknown } | null>(request);
  const { key, categoryId } = data ?? {};
  if (typeof key !== "string" || !Number.isInteger(categoryId)) {
    return badRequestResponse("Store key and category ID are required");
  }

  const category = await prisma.category.findFirst({
    where: {
      id: categoryId as number,
      userId,
      type: { notIn: [TransactionType.INCOME, TransactionType.ROLLOVER] },
    },
  });
  if (!category) return notFoundResponse("Category not found");

  const updated = await confirmStore(userId, key, category);
  return updated === 0 ? notFoundResponse("Store not found") : NextResponse.json({ updated });
};

export const GET = withAuth(getHandler, { requireCsrf: false, requireContentType: false });
export const POST = withAuth(postHandler);
