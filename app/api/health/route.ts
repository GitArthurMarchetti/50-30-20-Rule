import { NextResponse } from "next/server";
import { prisma } from "@/prisma/db";
import { logError } from "@/app/lib/logger";

export const dynamic = "force-dynamic";

/**
 * Public health check. Runs a real query so that scheduled pings
 * also stop Supabase from pausing the database for inactivity.
 */
export async function GET() {
  try {
    await prisma.user.findFirst({ select: { id: true } });
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    logError("Health check failed", error);
    return NextResponse.json({ status: "error" }, { status: 503 });
  }
}
