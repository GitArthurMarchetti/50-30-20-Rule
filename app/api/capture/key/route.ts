import { NextResponse } from "next/server";
import { prisma } from "@/prisma/db";
import { AuthenticatedHandler, withAuth } from "@/app/lib/auth-helpers";
import { createCaptureKey } from "@/app/lib/capture-key";
import { badRequestResponse } from "@/app/lib/errors/responses";
import { safeParseJson } from "@/app/lib/validators";

type Handler = AuthenticatedHandler<Record<string, never>>;

const getHandler: Handler = async (_request, _context, { userId }) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      capture_key_hash: true,
      last_capture_at: true,
      bankStatements: { orderBy: { receivedAt: "desc" }, take: 1, select: { receivedAt: true } },
    },
  });
  return NextResponse.json({
    hasKey: user.capture_key_hash !== null,
    lastCaptureAt: user.last_capture_at,
    lastBankEmailAt: user.bankStatements[0]?.receivedAt ?? null,
  });
};

/** Creates a key, replacing the previous one. It is only readable in this response. */
const postHandler: Handler = async (request, _context, { userId }) => {
  const { data } = await safeParseJson<{ timeZone?: unknown } | null>(request);
  const timeZone = data?.timeZone;
  if (typeof timeZone !== "string" || !isTimeZone(timeZone)) return badRequestResponse("Invalid time zone");

  const { key, hash } = createCaptureKey();
  await prisma.user.update({
    where: { id: userId },
    data: { capture_key_hash: hash, time_zone: timeZone, last_capture_at: null },
  });
  return NextResponse.json({ key }, { status: 201 });
};

const deleteHandler: Handler = async (_request, _context, { userId }) => {
  await prisma.user.update({ where: { id: userId }, data: { capture_key_hash: null, last_capture_at: null } });
  return NextResponse.json({ message: "Capture key removed" });
};

function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const GET = withAuth(getHandler, { requireCsrf: false, requireContentType: false });
export const POST = withAuth(postHandler);
export const DELETE = withAuth(deleteHandler, { requireContentType: false });
