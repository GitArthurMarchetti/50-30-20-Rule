"use client";

import { Fragment, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import {
  annualSummaryService,
  type AnnualSummaryData,
  type SummaryTotals,
} from "@/app/lib/client/annual-summary-service";
import SplitBar from "@/app/components/local/dashboard/SplitBar";
import { BUDGET_COLORS, type BudgetType } from "@/app/lib/budget";
import { formatCurrency } from "@/app/lib/formatters";

const COLUMNS: { key: keyof SummaryTotals; label: string; type?: BudgetType }[] = [
  { key: "total_income", label: "Income", type: "INCOME" },
  { key: "needs_expenses", label: "Needs", type: "NEEDS" },
  { key: "wants_expenses", label: "Wants", type: "WANTS" },
  { key: "total_savings", label: "Reserves", type: "RESERVES" },
  { key: "total_investments", label: "Investments", type: "INVESTMENTS" },
  { key: "final_balance", label: "Balance" },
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

/** The same numbers as a table row, for screens where the table does not fit. */
function MonthCard({ title, totals }: { title: string; totals: SummaryTotals }) {
  const balance = Number(totals.final_balance);
  return (
    <li className="secondary-background rounded-2xl p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-semibold">{title}</h2>
        <span className={`text-lg font-semibold tabular-nums ${balance < 0 ? "text-expense" : ""}`}>
          <span className="sr-only">Balance </span>
          {formatCurrency(balance)}
        </span>
      </div>
      <SplitBar
        amounts={{
          INCOME: Number(totals.total_income),
          NEEDS: Number(totals.needs_expenses),
          WANTS: Number(totals.wants_expenses),
          RESERVES: Number(totals.total_savings),
          INVESTMENTS: Number(totals.total_investments),
        }}
        available={Number(totals.total_income)}
        className="my-4 h-2"
      />
      <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-sm sm:grid-cols-[1fr_auto_1fr_auto] sm:gap-x-8">
        {COLUMNS.map(({ key, label, type }) =>
          type ? (
            <Fragment key={key}>
              <dt style={{ color: BUDGET_COLORS[type] }}>{label}</dt>
              <dd className="text-right tabular-nums">{formatCurrency(Number(totals[key]))}</dd>
            </Fragment>
          ) : null
        )}
      </dl>
    </li>
  );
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
  const yearLink = "flex size-11 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-white/10 hover:text-white";

  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-8">
      <Link href="/" className="-ml-1 inline-flex min-h-11 items-center gap-2 text-sm text-gray-400 transition-colors hover:text-white">
        <ArrowLeft size={18} /> Dashboard
      </Link>

      <div className="mb-6 mt-4 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{year}</h1>
        <nav aria-label="Year" className="-mr-2 flex">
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
        <>
        <ul className="grid gap-3 lg:hidden">
          <MonthCard title={`All of ${year}`} totals={data} />
          {data.months.map((month) => (
            <MonthCard key={month.month} title={monthName(month.month)} totals={month} />
          ))}
        </ul>
        <div className="secondary-background hidden overflow-hidden rounded-2xl lg:block">
          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr>
                <th scope="col" className="px-4 py-4 text-left font-semibold">Month</th>
                {COLUMNS.map(({ key, label, type }) => (
                  <th key={key} scope="col" className="px-4 py-4 text-right font-semibold" style={type && { color: BUDGET_COLORS[type] }}>{label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.months.map((month) => (
                <tr key={month.month} className="border-t border-white/5">
                  <th scope="row" className="px-4 py-3 text-left font-medium">{monthName(month.month)}</th>
                  <Amounts totals={month} />
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-white/15 font-semibold">
                <th scope="row" className="px-4 py-4 text-left">Year</th>
                <Amounts totals={data} />
              </tr>
            </tfoot>
          </table>
        </div>
        </>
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
