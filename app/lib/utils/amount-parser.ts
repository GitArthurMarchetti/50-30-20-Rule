/**
 * Parses an amount written in any common format, keeping its sign:
 * "1,234.56", "1.234,56", "R$ 12,50", "-20.00" and "(20.00)".
 */
export function parseAmountString(text: string): number | null {
  const cleaned = text.replace(/[^\d.,()-]/g, "");
  const digits = cleaned.replace(/[()-]/g, "");
  if (!/\d/.test(digits)) return null;

  const isNegative = cleaned.includes("-") || /^\(.*\)$/.test(cleaned);
  const decimalIndex = findDecimalSeparator(digits);
  const whole = (decimalIndex === -1 ? digits : digits.slice(0, decimalIndex)).replace(/[.,]/g, "");
  const cents = decimalIndex === -1 ? "" : digits.slice(decimalIndex + 1);

  const amount = Number(`${whole || "0"}.${cents || "0"}`);
  if (!Number.isFinite(amount)) return null;
  return isNegative && amount !== 0 ? -amount : amount;
}

// With both separators, the last one marks the decimals. With only one kind, three digits after it
// (or more than one of it) means thousands: money never has three decimal places.
function findDecimalSeparator(digits: string): number {
  const lastDot = digits.lastIndexOf(".");
  const lastComma = digits.lastIndexOf(",");
  if (lastDot !== -1 && lastComma !== -1) return Math.max(lastDot, lastComma);

  const last = Math.max(lastDot, lastComma);
  if (last === -1) return -1;
  const isRepeated = digits.indexOf(digits[last]) !== last;
  return isRepeated || digits.length - last - 1 === 3 ? -1 : last;
}
