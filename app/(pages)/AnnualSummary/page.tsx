"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import {
  annualSummaryService,
  type AnnualSummaryData,
  type SummaryTotals,
} from "@/app/lib/client/annual-summary-service";
import { formatCurrency } from "@/app/lib/formatters";

const COLUMNS: { key: keyof SummaryTotals; label: string; color: string }[] = [
  { key: "total_income", label: "Income", color: "title-income" },
  { key: "needs_expenses", label: "Needs", color: "title-needs" },
  { key: "wants_expenses", label: "Wants", color: "title-wants" },
  { key: "total_savings", label: "Reserves", color: "title-reserves" },
  { key: "total_investments", label: "Investments", color: "title-reserves" },
  { key: "final_balance", label: "Balance", color: "text-white" },
];

const monthName = (month: number) =>
  new Date(Date.UTC(2000, month, 1)).toLocaleDateString("en", { month: "long", timeZone: "UTC" });

function Amounts({ totals }: { totals: SummaryTotals }) {
  return COLUMNS.map(({ key }) => {
    const value = Number(totals[key]);
    return (
      <td key={key} className={`px-4 py-3 text-right ${value < 0 ? "text-expense" : ""}`}>
        {formatCurrency(value)}
      </td>
    );
  });
}

function AnnualSummary() {
  const year = Number(useSearchParams().get("year")) || new Date().getFullYear();
  const [result, setResult] = useState<{ year: number; data?: AnnualSummaryData; error?: string }>();

  useEffect(() => {
    let isCurrent = true;
    annualSummaryService
      .getAnnualSummary({ year })
      .then((data) => isCurrent && setResult({ year, data }))
      .catch(() => isCurrent && setResult({ year, error: "Could not load this year. Refresh the page to try again." }));
    return () => {
      isCurrent = false;
    };
  }, [year]);

  const { data, error } = result?.year === year ? result : {};
  const yearLink = "transaction-background flex size-10 items-center justify-center rounded-md";

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-8">
      <Link href="/" className="simple-button-style inline-flex items-center gap-2 text-sm">
        <ArrowLeft size={18} /> Dashboard
      </Link>

      <div className="my-8 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{year}</h1>
        <nav aria-label="Year" className="flex gap-2">
          <Link href={`/AnnualSummary?year=${year - 1}`} aria-label="Previous year" className={yearLink}>
            <ChevronLeft size={18} />
          </Link>
          <Link href={`/AnnualSummary?year=${year + 1}`} aria-label="Next year" className={yearLink}>
            <ChevronRight size={18} />
          </Link>
        </nav>
      </div>

      {error && <p role="alert" className="text-expense">{error}</p>}
      {!data && !error && <p className="text-gray-400">Loading...</p>}
      {data?.months.length === 0 && <p className="text-gray-400">No transactions in {year}.</p>}

      {data && data.months.length > 0 && (
        <div className="secondary-background overflow-x-auto rounded-lg">
          <table className="w-full min-w-[48rem] text-sm tabular-nums">
            <thead>
              <tr>
                <th scope="col" className="px-4 py-4 text-left font-semibold">Month</th>
                {COLUMNS.map(({ key, label, color }) => (
                  <th key={key} scope="col" className={`px-4 py-4 text-right font-semibold ${color}`}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.months.map((month) => (
                <tr key={month.month} className="border-t border-white/10">
                  <th scope="row" className="px-4 py-3 text-left font-medium">{monthName(month.month)}</th>
                  <Amounts totals={month} />
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-white/30 font-semibold">
                <th scope="row" className="px-4 py-4 text-left">Year</th>
                <Amounts totals={data} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </main>
  );
}

export default function AnnualSummaryPage() {
  return (
    <Suspense>
      <AnnualSummary />
    </Suspense>
  );
}
