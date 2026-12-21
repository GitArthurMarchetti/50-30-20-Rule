import { Skeleton } from "@/components/ui/skeleton";
import FinancialEntryRowSkeleton from "./financials/FinancialEntryRowSkeleton";

export function DashboardHeaderSkeleton() {
  return (
    <div className="flex h-12 items-center gap-4">
      <Skeleton className="size-11 rounded-full" />
      <Skeleton className="h-10 w-48" />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="secondary-background min-h-0 overflow-hidden rounded-lg p-3 first:sm:col-span-2 first:xl:col-span-1">
      <Skeleton className="mx-auto mb-5 mt-2 h-6 w-24" />
      <FinancialEntryRowSkeleton />
      <FinancialEntryRowSkeleton />
    </div>
  );
}

export default function DashboardSkeleton() {
  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:h-full xl:grid-cols-4">
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </section>
  );
}
