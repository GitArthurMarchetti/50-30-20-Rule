import { parseCSV } from "./csv-parser";
import { parseAmountString } from "./amount-parser";

export type ImportRow = Record<string, unknown>;

/**
 * Turns a CSV file into rows with description, amount, type and date. Rows with missing data are
 * kept, so the import can report them instead of dropping them silently.
 */
export function readCSVRows(content: string): ImportRow[] {
  const [headerRow, ...dataRows] = parseCSV(content);
  if (!headerRow) return [];

  const headers = headerRow.map((header) => header.toLowerCase());
  const isBankFormat = ["date", "amount", "type of transaction"].every((name) => headers.includes(name));

  return dataRows
    .filter((row) => row.some((cell) => cell !== ""))
    .map((row) => Object.fromEntries(headers.map((header, i) => [header, row[i] ?? ""])))
    .map((row) => (isBankFormat ? fromBankRow(row) : fromStandardRow(row)));
}

function fromStandardRow(row: Record<string, string>): ImportRow {
  return { ...row, amount: parseAmountString(row.amount ?? "") };
}

function fromBankRow(row: Record<string, string>): ImportRow {
  const amount = parseAmountString(row.amount);
  return {
    // The sub-description usually names the store, while the description is generic.
    description: row["sub-description"] || row.description,
    date: row.date,
    amount: amount === null ? null : Math.abs(amount),
    type: isIncome(row["type of transaction"], amount) ? "INCOME" : "NEEDS",
    rawData: row,
  };
}

// The bank's own label wins. The sign only decides when the label is something else.
function isIncome(label: string, amount: number | null): boolean {
  if (/^(credit|cr[eé]dito)/i.test(label)) return true;
  if (/^(debit|d[eé]bito)/i.test(label)) return false;
  return (amount ?? 0) > 0;
}
