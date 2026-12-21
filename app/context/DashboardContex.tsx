"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { dashboardService } from "../lib/client/dashboard-service";
import { transactionService } from "../lib/client/transaction-service";
import { formatDateForAPI } from "../lib/client/utils";
import type { DashboardData } from "../types/dashboardTypes";

interface DashboardContextType {
  data: DashboardData | null;
  isRefreshing: boolean;
  error: string | null;
  selectedDate: Date;
  deletingIds: number[];
  setSelectedDate: (date: Date) => void;
  refetchData: () => Promise<void>;
  deleteTransaction: (id: number) => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

const toMessage = (err: unknown) => (err instanceof Error ? err.message : "An error occurred.");

export const DashboardProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [deletingIds, setDeletingIds] = useState<number[]>([]);
  const lastRequest = useRef(0);

  // Only the newest request counts, so stepping quickly through the months never shows an old one
  const refetchData = useCallback(async () => {
    const request = ++lastRequest.current;
    try {
      const result = await dashboardService.getDashboard({ month: formatDateForAPI(selectedDate), includeResult: true });
      if (request !== lastRequest.current) return;
      setData(result);
      setError(null);
    } catch (err) {
      if (request === lastRequest.current) setError(toMessage(err));
    } finally {
      if (request === lastRequest.current) setIsRefreshing(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    setIsRefreshing(true);
    refetchData();
  }, [refetchData]);

  const deleteTransaction = useCallback(
    async (id: number) => {
      setDeletingIds((ids) => [...ids, id]);
      try {
        await transactionService.deleteTransaction(id);
        await refetchData();
      } catch (err) {
        setError(toMessage(err));
      } finally {
        setDeletingIds((ids) => ids.filter((deletingId) => deletingId !== id));
      }
    },
    [refetchData]
  );

  const value = useMemo(
    () => ({ data, isRefreshing, error, selectedDate, deletingIds, setSelectedDate, refetchData, deleteTransaction }),
    [data, isRefreshing, error, selectedDate, deletingIds, refetchData, deleteTransaction]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
};

export const useDashboard = (): DashboardContextType => {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
};
