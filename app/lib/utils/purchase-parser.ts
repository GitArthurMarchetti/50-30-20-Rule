import { parseAmountString } from "@/app/lib/utils/amount-parser";

export interface Purchase {
  storeName: string;
  storeKey: string;
  amount: number;
  /** The amount as the phone showed it, only when it is not in Canadian dollars. */
  foreignAmount: string | null;
}

const NOT_A_PURCHASE = /\b(declined|refund(ed)?|reversed|reversal|cancell?ed)\b/i;
const MONEY = /^-?\s*(?:[A-Z]{0,3}\s?[$€£¥]\s?\d[\d.,]*|[A-Z]{3}\s?\d[\d.,]*|\d[\d.,]*[.,]\d{2})\s*(?:[A-Z]{3})?$/i;
const CANADIAN = /^(?:CA?\s?\$|CAD|\$)?\s*[\d.,]+\s*(?:CAD)?$/i;

/**
 * Reads the store and the amount of an Apple Wallet notification. The lines can come in separate
 * fields or together, because it depends on how the shortcut was set up.
 */
export function parsePurchase(store: unknown, amount: unknown): Purchase | { error: string } {
  const lines = [store, amount]
    .filter((value) => value != null)
    .flatMap((value) => String(value).split("\n"))
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  if (lines.some((line) => NOT_A_PURCHASE.test(line))) return { error: "Not a completed purchase" };

  const amountIndex = lines.findLastIndex((line) => MONEY.test(line));
  if (amountIndex === -1) return { error: "No amount found" };
  const storeLine = lines.find((_, index) => index !== amountIndex);
  if (!storeLine) return { error: "No store found" };

  const amountText = lines[amountIndex];
  const value = parseAmountString(amountText);
  if (!value || value < 0 || value >= 100_000_000) return { error: "Invalid amount" };

  const storeName = storeLine.replace(/,\s*[^,]+,\s*[A-Z]{2}$/, "").slice(0, 200);
  return {
    storeName,
    storeKey: toStoreKey(storeName),
    amount: Math.round(value * 100) / 100,
    foreignAmount: CANADIAN.test(amountText) ? null : amountText,
  };
}

/** "STARBUCKS COFFEE #1234" and "Starbucks Coffee" are the same store. */
export function toStoreKey(name: string): string {
  const key = name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/#\s*\d+/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return key || name.toLowerCase();
}

/** Today in the time zone of the user, stored as midnight UTC like every transaction date. */
export function todayIn(timeZone: string | null, now = new Date()): Date {
  const day = new Intl.DateTimeFormat("en-CA", {
    timeZone: timeZone ?? "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return new Date(`${day}T00:00:00.000Z`);
}
