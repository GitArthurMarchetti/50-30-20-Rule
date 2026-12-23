"use client";

import { useEffect, useMemo, useState } from "react";
import BudgetCard from "./components/local/dashboard/BudgetCard";
import BudgetTiles from "./components/local/dashboard/BudgetTiles";
import DashboardNav from "./components/local/dashboard/DashboardNav";
import DashboardSkeleton from "./components/local/dashboard/DashboardSkeleton";
import MonthPicker from "./components/local/dashboard/MonthPicker";
import MonthSummary from "./components/local/dashboard/MonthSummary";
import BankEntriesToReview from "./components/local/modal/BankEntriesToReview";
import StoresToReview from "./components/local/modal/StoresToReview";
import TransactionForm from "./components/local/modal/TransactionForm";
import { DashboardProvider, useDashboard } from "./context/DashboardContex";
import DashboardLayout from "./layout/DashboardLayout";
import type { BudgetType } from "./lib/budget";
import { categoryService, type Category } from "./lib/client/category-service";
import type { TransactionItem } from "./types/dashboardTypes";

type FormState = { type: BudgetType; transaction?: TransactionItem };

function Dashboard() {
  const { data, error, isRefreshing, selectedDate, deletingIds, setSelectedDate, refetchData, deleteTransaction } =
    useDashboard();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedType, setSelectedType] = useState<BudgetType>("NEEDS");
  const [form, setForm] = useState<FormState>();

  // Without the categories the dashboard still works, only their names are missing
  useEffect(() => {
    categoryService.getAll().then(setCategories).catch(() => {});
  }, []);
  const categoryNames = useMemo(() => new Map(categories.map(({ id, name }) => [id, name])), [categories]);

  if (error) {
    return (
      <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-expense">{error}</p>
        <button type="button" onClick={refetchData} className="button-soft">Try again</button>
      </div>
    );
  }

  const renderContent = () => {
    if (!data) return <DashboardSkeleton />;

    const { cards, financialStatement: totals, lastMonthsResult } = data;
    const amounts: Record<BudgetType, number> = {
      INCOME: totals.currentMonthIncome,
      NEEDS: totals.fixedExpenses,
      WANTS: totals.variableExpenses,
      RESERVES: totals.reserves,
      INVESTMENTS: totals.investments,
    };
    const items: Record<BudgetType, TransactionItem[]> = {
      INCOME: cards.income.items,
      NEEDS: cards.needs.items,
      WANTS: cards.wants.items,
      RESERVES: cards.reserves.items,
      INVESTMENTS: cards.investments.items,
    };
    const renderCard = (type: BudgetType) => (
      <BudgetCard
        key={type}
        type={type}
        amount={amounts[type]}
        income={amounts.INCOME}
        items={items[type]}
        categoryNames={categoryNames}
        deletingIds={deletingIds}
        isSelected={type === selectedType}
        onAdd={(addType) => setForm({ type: addType })}
        onEdit={(transaction) => setForm({ type, transaction })}
        onDelete={deleteTransaction}
      />
    );

    return (
      <div
        aria-busy={isRefreshing}
        className={`grid gap-5 transition-opacity duration-200 xl:h-full xl:grid-rows-[auto_minmax(0,1fr)] xl:gap-6 ${
          isRefreshing ? "opacity-50" : ""
        }`}
      >
        <div className="grid gap-5 xl:flex xl:items-end xl:gap-8 xl:[&>section]:flex-1">
          <MonthSummary
            amounts={amounts}
            available={totals.revenue}
            previousBalance={lastMonthsResult}
            result={totals.result}
          />
          <StoresToReview categories={categories} />
          <BankEntriesToReview categories={categories} />
        </div>
        <div className="grid gap-3 xl:min-h-0 xl:grid-cols-4 xl:gap-4">
          <BudgetTiles amounts={amounts} selected={selectedType} onSelect={setSelectedType} />
          {(["INCOME", "NEEDS", "WANTS"] as const).map(renderCard)}
          <div className="contents xl:grid xl:min-h-0 xl:grid-rows-2 xl:gap-4">
            {(["RESERVES", "INVESTMENTS"] as const).map(renderCard)}
          </div>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout
      title={<MonthPicker selectedDate={selectedDate} onChange={setSelectedDate} />}
      nav={
        <DashboardNav
          year={selectedDate.getFullYear()}
          onAdd={() => setForm({ type: selectedType })}
          onImported={refetchData}
        />
      }
    >
      {renderContent()}
      {form && (
        <TransactionForm
          transaction={form.transaction}
          defaultType={form.type}
          selectedDate={selectedDate}
          categories={categories}
          onClose={() => setForm(undefined)}
          onSaved={refetchData}
          onDelete={deleteTransaction}
        />
      )}
    </DashboardLayout>
  );
}

export default function Home() {
  return (
    <DashboardProvider>
      <Dashboard />
    </DashboardProvider>
  );
}
