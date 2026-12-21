import { formatCurrency } from "@/app/lib/formatters";
import FinancialStatementRow from "./FinancialStatmentRowProps";

interface FinancialStatementProps {
  totalIncome: number;
  totalNeeds: number;
  totalWants: number;
  totalReserves: number;
  investments: number; 
  finalBalance: number;
}

export default function FinancialStatement({
  totalIncome,
  totalNeeds,
  totalWants,
  investments, 
  totalReserves,
  finalBalance,
}: FinancialStatementProps) {
  const isRowInBadSituation = (label: string, value: number) => {
    if (totalIncome === 0) return false;
    const percentageOfRevenue = (value / totalIncome) * 100;

    switch (label) {
      case "Needs":
        return percentageOfRevenue > 50;
      case "Wants":
        return percentageOfRevenue > 30;
      case "Reserves":
        return percentageOfRevenue > 10;
      case "Investments":
        return percentageOfRevenue > 10;
      case "Result":
        return percentageOfRevenue < 0; 
      default:
        return false;
    }

  };

  const calculatePercentage = (value: number) => {
    // Ensure we have valid numbers
    const income = Number(totalIncome) || 0;
    const val = Number(value) || 0;
    
    if (income === 0) {
      return "0%";
    }
    
    // Handle negative values (like Result can be negative)
    const percentage = (val / income) * 100;
    
    // Round to 1 decimal place for better precision, but show as integer if whole number
    const rounded = Math.round(percentage * 10) / 10;
    return rounded % 1 === 0 ? `${rounded.toFixed(0)}%` : `${rounded.toFixed(1)}%`;
  };

  const statementData = {
    rows: [
      { label: "Available", amount: formatCurrency(totalIncome), percentage: "100%", isBad: false },
      {
        label: "Needs",
        amount: formatCurrency(totalNeeds),
        percentage: calculatePercentage(totalNeeds),
        isBad: isRowInBadSituation("Needs", totalNeeds)
      },
      {
        label: "Wants",
        amount: formatCurrency(totalWants),
        percentage: calculatePercentage(totalWants),
        isBad: isRowInBadSituation("Wants", totalWants)
      },
      {
        label: "Reserves",
        amount: formatCurrency(totalReserves),
        percentage: calculatePercentage(totalReserves),
        isBad: isRowInBadSituation("Reserves", totalReserves) 
      },
      {
        label: "Investments",
        amount: formatCurrency(investments),
        percentage: calculatePercentage(investments),
        isBad: isRowInBadSituation("Investments", investments) 
      },
    ],
    result: {
      label: "Result",
      amount: formatCurrency(finalBalance),
      percentage: calculatePercentage(finalBalance),
      isBad: isRowInBadSituation("Result", finalBalance)
    },
  };

  return (
    <section className="mt-5 flex flex-col gap-2">
      <h2 className="title mb-2 text-center">Financial Statement</h2>
      {statementData.rows.map((row) => (
        <FinancialStatementRow key={row.label} {...row} />
      ))}
      <div className="mt-4">
        <FinancialStatementRow {...statementData.result} />
      </div>
    </section>
  );
}
