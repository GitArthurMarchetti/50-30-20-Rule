"use client";

import { useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const MONTHS = Array.from({ length: 12 }, (_, month) => new Date(2000, month, 1));
const ARROW =
  "flex size-11 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-white/10 hover:text-white";

interface MonthPickerProps {
  selectedDate: Date;
  onChange: (date: Date) => void;
}

export default function MonthPicker({ selectedDate, onChange }: MonthPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [year, setYear] = useState(selectedDate.getFullYear());
  const selectedMonth = selectedDate.getMonth();
  const selectedYear = selectedDate.getFullYear();

  const open = () => {
    setYear(selectedYear);
    setIsOpen(true);
  };
  const pick = (month: number) => {
    onChange(new Date(year, month, 1));
    setIsOpen(false);
  };
  const step = (months: number) => onChange(new Date(selectedYear, selectedMonth + months, 1));

  return (
    <div className="flex items-center justify-between gap-1 xl:justify-start">
      <h1>
        <button
          type="button"
          onClick={open}
          aria-haspopup="dialog"
          className="flex min-h-11 cursor-pointer items-center gap-2 text-2xl font-semibold tracking-tight"
        >
          <span>
            {selectedDate.toLocaleDateString("en", { month: "long" })}{" "}
            <span className="text-gray-400">{selectedYear}</span>
          </span>
          <ChevronDown size={18} className="text-gray-400" />
        </button>
      </h1>
      <div className="-mr-2 flex xl:ml-2 xl:mr-0">
        <button type="button" onClick={() => step(-1)} aria-label="Previous month" className={ARROW}>
          <ChevronLeft size={22} />
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next month" className={ARROW}>
          <ChevronRight size={22} />
        </button>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Choose a month</DialogTitle>
            <DialogDescription className="sr-only">Pick the month to show on the dashboard.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setYear(year - 1)} aria-label="Previous year" className={ARROW}>
              <ChevronLeft size={20} />
            </button>
            <span aria-live="polite" className="text-lg font-semibold tabular-nums">{year}</span>
            <button type="button" onClick={() => setYear(year + 1)} aria-label="Next year" className={ARROW}>
              <ChevronRight size={20} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((date, month) => {
              const isSelected = month === selectedMonth && year === selectedYear;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => pick(month)}
                  aria-label={date.toLocaleDateString("en", { month: "long" })}
                  aria-current={isSelected ? "date" : undefined}
                  className={`h-12 cursor-pointer rounded-xl text-sm font-medium transition-colors ${
                    isSelected ? "bg-white text-black" : "bg-white/5 hover:bg-white/10"
                  }`}
                >
                  {date.toLocaleDateString("en", { month: "short" })}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
