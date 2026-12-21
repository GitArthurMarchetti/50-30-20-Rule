import { describe, expect, it } from "vitest";
import { parseAmountString } from "@/app/lib/utils/amount-parser";
import { readCSVRows } from "@/app/lib/utils/import-rows";

describe("parseAmountString", () => {
  it.each([
    ["1,234.56", 1234.56],
    ["1.234,56", 1234.56],
    ["1.234.567,89", 1234567.89],
    ["1.234", 1234],
    ["1,234", 1234],
    ["12,5", 12.5],
    ["R$ 12,50", 12.5],
    ["$20", 20],
    [".50", 0.5],
    ["-20.00", -20],
    ["(20.00)", -20],
  ])("reads %s", (text, amount) => expect(parseAmountString(text)).toBe(amount));

  it.each(["", "abc", "-"])("rejects %j", (text) => expect(parseAmountString(text)).toBeNull());
});

describe("readCSVRows", () => {
  const bank = (...rows: string[]) =>
    readCSVRows(["Date,Description,Sub-description,Type of Transaction,Amount,Balance", ...rows].join("\r\n"));

  it("imports a debit as an expense and a credit as income", () => {
    const rows = bank("2026-10-03,Purchase,Shop,Debit,20.00,0", "2026-10-04,Deposit,Pay,Credit,2000.00,0");
    expect(rows.map((row) => row.type)).toEqual(["NEEDS", "INCOME"]);
  });

  it("uses the sign when the bank has no debit or credit label", () => {
    const rows = bank("2026-10-03,Shop,,Other,-20.00,0", "2026-10-04,Pay,,Other,20.00,0");
    expect(rows.map((row) => [row.type, row.amount])).toEqual([["NEEDS", 20], ["INCOME", 20]]);
  });

  it("keeps commas inside quoted fields", () => {
    const [row] = bank('2026-10-03,Purchase,"Uber, trip",Debit,"1,234.56",0');
    expect(row).toMatchObject({ description: "Uber, trip", amount: 1234.56 });
  });

  it("keeps rows with missing data so they can be reported", () => {
    expect(bank("2026-10-03,,,Debit,20.00,0", ",Shop,,Debit,,0")).toHaveLength(2);
  });

  it("reads files separated by semicolons", () => {
    const [row] = readCSVRows("date;description;amount;type\n2026-11-04;Rent;1.234,56;NEEDS\n\n");
    expect(row).toMatchObject({ description: "Rent", amount: 1234.56, type: "NEEDS" });
  });
});
