import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/prisma/db";
import { readCaptureKey } from "@/app/lib/capture-key";
import {
  badRequestResponse,
  internalErrorResponse,
  tooManyRequestsResponse,
  unauthorizedResponse,
  unprocessableEntityResponse,
} from "@/app/lib/errors/responses";
import { logError, logSuccess } from "@/app/lib/logger";
import { checkRateLimit } from "@/app/lib/rate-limiter";
import { recordStatement } from "@/app/lib/services/bank-service";
import { parseMovements } from "@/app/lib/utils/bank-statement";
import { safeParseJson } from "@/app/lib/validators";

interface StatementBody {
  account?: unknown;
  receivedAt?: unknown;
  movements?: unknown;
  balance?: unknown;
}

/** Receives the daily emails of the bank from the Gmail script, identified by the capture key. */
export async function POST(request: NextRequest) {
  const keyHash = readCaptureKey(request);
  if (!keyHash) return unauthorizedResponse("Missing capture key");

  try {
    const user = await prisma.user.findUnique({
      where: { capture_key_hash: keyHash },
      select: { id: true, time_zone: true },
    });
    if (!user) return unauthorizedResponse("Invalid capture key");

    if (!checkRateLimit(`bank:${user.id}`, { maxRequests: 60, windowMs: 60 * 1000 }).allowed) {
      return tooManyRequestsResponse();
    }

    const { success, data, error } = await safeParseJson<StatementBody | null>(request);
    if (!success || !data) return badRequestResponse(error || "Invalid request body");

    const { account, movements } = data;
    const receivedAt = new Date(String(data.receivedAt));
    const balance = data.balance ?? null;
    if (typeof account !== "string" || !account || account.length > 40) return badRequestResponse("Invalid account");
    if (Number.isNaN(receivedAt.getTime()) || receivedAt.getTime() > Date.now() + 60 * 1000) {
      return badRequestResponse("Invalid date");
    }
    if (balance !== null && (typeof balance !== "number" || !(Math.abs(balance) < 100_000_000))) {
      return badRequestResponse("Invalid balance");
    }
    if (typeof movements !== "string" || movements.length > 2000) return badRequestResponse("Invalid movements");

    const parsed = parseMovements(movements);
    if (parsed.length === 0 || parsed.length > 10 || parsed.some(({ amount }) => amount >= 100_000_000)) {
      return unprocessableEntityResponse("No movements found");
    }

    const result = await recordStatement(user, { account, receivedAt, movements, balance });
    logSuccess("Bank email received", { userId: user.id, ...result });
    return NextResponse.json(result, { status: result.isRepeated ? 200 : 201 });
  } catch (error) {
    logError("Failed to save bank email", error);
    return internalErrorResponse("Failed to save bank email");
  }
}
