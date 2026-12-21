import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/prisma/db";
import { hashCaptureKey } from "@/app/lib/capture-key";
import {
  badRequestResponse,
  internalErrorResponse,
  tooManyRequestsResponse,
  unauthorizedResponse,
  unprocessableEntityResponse,
} from "@/app/lib/errors/responses";
import { logError, logSuccess } from "@/app/lib/logger";
import { checkRateLimit } from "@/app/lib/rate-limiter";
import { recordPurchase } from "@/app/lib/services/store-service";
import { parsePurchase } from "@/app/lib/utils/purchase-parser";
import { safeParseJson, sanitizeDescription } from "@/app/lib/validators";

/**
 * Receives a purchase from the iPhone shortcut. There is no session or CSRF token here: the request
 * is identified by the user's capture key, which can only add purchases.
 */
export async function POST(request: NextRequest) {
  const key = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!key) return unauthorizedResponse("Missing capture key");

  try {
    const user = await prisma.user.findUnique({
      where: { capture_key_hash: hashCaptureKey(key) },
      select: { id: true, time_zone: true },
    });
    if (!user) return unauthorizedResponse("Invalid capture key");

    if (!checkRateLimit(`capture:${user.id}`, { maxRequests: 30, windowMs: 60 * 1000 }).allowed) {
      return tooManyRequestsResponse();
    }

    const { success, data, error } = await safeParseJson<{ store?: unknown; amount?: unknown } | null>(request);
    if (!success || !data) return badRequestResponse(error || "Invalid request body");

    const purchase = parsePurchase(data.store, data.amount);
    if ("error" in purchase) return unprocessableEntityResponse(purchase.error);
    purchase.storeName = sanitizeDescription(purchase.storeName);

    const { transaction, isRepeated } = await recordPurchase(user, purchase);
    logSuccess("Purchase captured", { userId: user.id, transactionId: transaction.id, isRepeated });
    return NextResponse.json(
      {
        store: purchase.storeName,
        amount: purchase.amount,
        type: transaction.type,
        category: transaction.category?.name ?? null,
        needsReview: transaction.needsReview,
      },
      { status: isRepeated ? 200 : 201 }
    );
  } catch (error) {
    logError("Failed to capture purchase", error);
    return internalErrorResponse("Failed to capture purchase");
  }
}
