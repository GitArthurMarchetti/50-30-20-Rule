import { FinancialStatementRowProps } from "@/app/types/financialsType";

export default function FinancialStatementRow({ label, amount, percentage, isBad }: FinancialStatementRowProps) {
  return (
    <div
      className={`grid grid-cols-[1fr_auto_3.25rem] items-center gap-2 rounded-sm bg-white/10 px-3 py-3 text-sm font-semibold tabular-nums ${
        isBad ? "text-expense" : ""
      }`}
    >
      <p className="truncate">{label}</p>
      <p>{amount}</p>
      <p className="text-right font-normal opacity-70">{percentage}</p>
    </div>
  );
}
