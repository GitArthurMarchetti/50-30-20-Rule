"use client";

// ============================================================================
// IMPORTS
// ============================================================================
// External
import { useState, useEffect, useMemo, useCallback } from "react";

// Internal - Context & Services
import { DashboardProvider, useDashboard } from "./context/DashboardContex";
import { categoryService } from "./lib/client/category-service";

// Internal - Components
import DashboardLayout from "./layout/DashboardLayout";
import FinancialCategoryCard from "./components/local/dashboard/Header/financials/FinancialCategoryCard";
import FinancialEntryRow from "./components/local/dashboard/Header/financials/FinancialEntryRow";
import DashboardHeader from "./components/local/dashboard/Header/DashboardHeader";
import DashboardSkeleton, { DashboardHeaderSkeleton } from "./components/local/dashboard/Header/DashboardSkeleton";
import FinancialStatementSkeleton from "./components/local/dashboard/Header/financials/FinancialStatementSkeleton";
import MonthSelector from "./components/local/dashboard/Header/MonthSelector";
import Sidebar from "./components/local/dashboard/Header/Sidebar";
import type { FinancialCategory } from "./types/dashboardTypes";

// ============================================================================
// COMPONENT
// ============================================================================
function DashboardContent() {
  // --------------------------------------------------------------------------
  // State & Context
  // --------------------------------------------------------------------------
  const {
    isRefreshing,
    error,
    data,
    selectedDate,
    deletingIds,
    handleMonthChange,
    handleYearChange,
    refetchData,
    handleDeleteTransaction,
  } = useDashboard();

  const [categoryMap, setCategoryMap] = useState<Map<number, string>>(
    new Map()
  );
  const [isCategoryLoading, setIsCategoryLoading] = useState(true);

  // --------------------------------------------------------------------------
  // Effects
  // --------------------------------------------------------------------------
  const fetchCategories = useCallback(async () => {
    setIsCategoryLoading(true);
    try {
      const categories = await categoryService.getAll();
      const newMap = new Map<number, string>(
        categories.map((cat) => [cat.id, cat.name])
      );
      setCategoryMap(newMap);
    } catch {
      // WHY: Silently handle category fetch failures - component can function without category names
      // Category IDs are still valid even if names can't be loaded
    } finally {
      setIsCategoryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // --------------------------------------------------------------------------
  // Memoized Values (Must be before early returns)
  // --------------------------------------------------------------------------
  const mainCategories = useMemo(() => {
    if (!data?.cards) return [];
    const { income, needs, wants } = data.cards;
    return [income, needs, wants];
  }, [data?.cards]);

  const splitCategories = useMemo(() => {
    if (!data?.cards) return [];
    const { reserves, investments } = data.cards;
    return [reserves, investments];
  }, [data?.cards]);

  const handleRefetch = useCallback(() => {
    refetchData();
  }, [refetchData]);

  // --------------------------------------------------------------------------
  // Early Returns
  // --------------------------------------------------------------------------
  if (error) {
    return (
      <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-expense">{error}</p>
        <button type="button" onClick={handleRefetch} className="transaction-background cursor-pointer rounded-md px-4 py-2 text-sm">
          Try again
        </button>
      </div>
    );
  }

  if (!data || isCategoryLoading) {
    return (
      <DashboardLayout
        header={<DashboardHeaderSkeleton />}
        sidebar={
          <>
            <MonthSelector
              selectedDate={selectedDate}
              onMonthChange={handleMonthChange}
              onYearChange={handleYearChange}
            />
            <FinancialStatementSkeleton />
          </>
        }
      >
        <DashboardSkeleton />
      </DashboardLayout>
    );
  }

  // --------------------------------------------------------------------------
  // Render
  // --------------------------------------------------------------------------
  const renderCard = (category: FinancialCategory) => (
    <FinancialCategoryCard
      key={category.type}
      {...category}
      categoryType={category.type}
      onTransactionAdded={handleRefetch}
      selectedDate={selectedDate}
      isRefreshing={isRefreshing}
    >
      {category.items.map((item) => (
        <FinancialEntryRow
          key={item.id}
          id={item.id}
          label={item.description}
          amount={item.amount}
          categoryTitle={category.title}
          onDelete={handleDeleteTransaction}
          isDeleting={deletingIds.includes(item.id)}
          date={item.date}
          type={item.type}
          categoryId={item.categoryId}
          categoryMap={categoryMap}
        />
      ))}
    </FinancialCategoryCard>
  );

  return (
    <DashboardLayout
      header={<DashboardHeader lastMonthsResult={data.lastMonthsResult} selectedDate={selectedDate} />}
      sidebar={
        <Sidebar
          selectedDate={selectedDate}
          onMonthChange={handleMonthChange}
          onYearChange={handleYearChange}
          financialStatement={data.financialStatement}
          isRefreshing={isRefreshing}
        />
      }
    >
      <section className="grid gap-4 sm:grid-cols-2 xl:h-full xl:grid-cols-4">
        {mainCategories.map(renderCard)}
        <div className="contents xl:grid xl:min-h-0 xl:grid-rows-2 xl:gap-4">
          {splitCategories.map(renderCard)}
        </div>
      </section>
    </DashboardLayout>
  );
}

// ============================================================================
// EXPORT
// ============================================================================
export default function Home() {
  return (
    <DashboardProvider>
      <DashboardContent />
    </DashboardProvider>
  );
}