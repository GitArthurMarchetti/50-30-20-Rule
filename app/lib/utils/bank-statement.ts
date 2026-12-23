import { parseAmountString } from "@/app/lib/utils/amount-parser";

export interface Movement {
  code: string;
  amount: number;
}

export interface SignedMovement extends Movement {
  isIncoming: boolean;
}

/** Money that moved without being listed, because the email only shows the last five movements. */
export const UNLISTED = "UNLISTED";

const INCOMING = ["PAYROLL", "DEPOSIT", "MISC PAYMENT", "CUST TRF CR", "CORRECTION"];
const OUTGOING = ["POS PURCHASE", "WITHDRAWAL", "ABM WD", "CUST TRF DR"];
// MISC PAYMENT has always been money coming in, but the name does not promise it
const FIXED_DIRECTION = [...INCOMING, ...OUTGOING].filter((code) => code !== "MISC PAYMENT");

/** Reads "DEPOSIT $120.00 POS PURCHASE $18.40", the most recent movement first. */
export function parseMovements(text: string): Movement[] {
  return [...text.replace(/\s+/g, " ").matchAll(/([A-Z][^$]*?)\s*\$\s?([\d,]+\.\d{2})/gi)].map(([, code, amount]) => ({
    code: code.trim().toUpperCase().slice(0, 60),
    amount: parseAmountString(amount)!,
  }));
}

/**
 * Finds what is new in an email. Every email repeats movements of the previous one, and two equal
 * purchases look the same in both, so the change in the balance decides how many are new.
 */
export function findNewMovements(
  previous: { movements: Movement[]; balance: number | null } | null,
  current: { movements: Movement[]; balance: number | null }
): SignedMovement[] {
  const withUsualDirection = (movements: Movement[]) =>
    movements.map((movement) => ({ ...movement, isIncoming: INCOMING.includes(movement.code) }));
  if (!previous) return withUsualDirection(current.movements);

  const overlaps = findOverlaps(previous.movements, current.movements);
  const unseen = removeSeen(previous.movements, current.movements);
  const candidates = [...overlaps, unseen];
  // Without a balance, what the previous email already shows is taken as the same movement
  const likely = overlaps[0].length < current.movements.length ? overlaps[0] : unseen;
  if (previous.balance === null || current.balance === null) return withUsualDirection(likely);

  const change = toCents(current.balance) - toCents(previous.balance);
  const match =
    candidates.map(withUsualDirection).find((movements) => sumCents(movements) === change) ??
    candidates.flatMap(getOtherDirections).find((movements) => sumCents(movements) === change);
  if (match) return match;

  const movements = withUsualDirection(likely);
  const missing = change - sumCents(movements);
  return [{ code: UNLISTED, amount: Math.abs(missing) / 100, isIncoming: missing > 0 }, ...movements];
}

/** The possible lists of new movements, the shortest first. The last one is always the whole email. */
function findOverlaps(previous: Movement[], current: Movement[]): Movement[][] {
  return Array.from({ length: current.length + 1 }, (_, count) => count)
    .filter((count) => {
      const repeated = current.slice(count);
      return repeated.length <= previous.length && repeated.every((movement, i) => isSame(movement, previous[i]));
    })
    .map((count) => current.slice(0, count));
}

/** Covers a bank that changes the order of the list. */
function removeSeen(previous: Movement[], current: Movement[]): Movement[] {
  const seen = [...previous];
  return current.filter((movement) => {
    const index = seen.findIndex((other) => isSame(movement, other));
    if (index !== -1) seen.splice(index, 1);
    return index === -1;
  });
}

function getOtherDirections(movements: Movement[]): SignedMovement[][] {
  return movements.reduce<SignedMovement[][]>(
    (lists, movement) => {
      const usual = INCOMING.includes(movement.code);
      const directions = FIXED_DIRECTION.includes(movement.code) ? [usual] : [usual, !usual];
      return lists.flatMap((list) => directions.map((isIncoming) => [...list, { ...movement, isIncoming }]));
    },
    [[]]
  );
}

function isSame(a: Movement, b: Movement): boolean {
  return a.code === b.code && a.amount === b.amount;
}

function toCents(value: number): number {
  return Math.round(value * 100);
}

function sumCents(movements: SignedMovement[]): number {
  return movements.reduce((sum, { amount, isIncoming }) => sum + (isIncoming ? 1 : -1) * toCents(amount), 0);
}
