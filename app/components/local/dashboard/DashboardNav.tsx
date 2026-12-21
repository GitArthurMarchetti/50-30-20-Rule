"use client";

import Link from "next/link";
import { ChartNoAxesColumn, CircleUserRound, Plus, Smartphone } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import TransactionImportButton from "../modal/TransactionImportButton";
import { UserSheet } from "./UserSheetContent";

interface DashboardNavProps {
  year: number;
  onAdd: () => void;
  onImported: () => void;
}

/** A bar at the thumb on small screens, a row at the top of the page from 1280px up. */
export default function DashboardNav({ year, onAdd, onImported }: DashboardNavProps) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-[var(--secondary-background)]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl xl:static xl:border-0 xl:bg-transparent xl:p-0 xl:backdrop-blur-none"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2 py-2 xl:flex xl:max-w-none xl:gap-1 xl:p-0">
        <Link href={`/AnnualSummary?year=${year}`} className="nav-item">
          <ChartNoAxesColumn size={20} /> Year
        </Link>
        <TransactionImportButton onImportSuccess={onImported} />
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add transaction"
          className="mx-auto flex size-13 cursor-pointer items-center justify-center rounded-full bg-white text-black transition-transform active:scale-95 xl:hidden"
        >
          <Plus size={26} />
        </button>
        <Link href="/capture" className="nav-item">
          <Smartphone size={20} /> Automatic
        </Link>
        <Sheet>
          <SheetTrigger className="nav-item">
            <CircleUserRound size={20} /> Account
          </SheetTrigger>
          <SheetContent side="right" className="secondary-background border-none">
            <UserSheet />
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
