import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="grid content-start gap-6 xl:h-full xl:grid-rows-[auto_1fr]">
      <div className="grid gap-5 xl:grid-cols-[14rem_1fr] xl:items-end xl:gap-12">
        <Skeleton className="h-18 w-56 rounded-2xl" />
        <Skeleton className="h-3 rounded-full" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 xl:h-full xl:grid-cols-4 xl:gap-4">
        <Skeleton className="h-16 rounded-2xl max-sm:col-span-2 sm:h-28 xl:h-full" />
        <Skeleton className="h-28 rounded-2xl xl:h-full" />
        <Skeleton className="h-28 rounded-2xl xl:h-full" />
        <Skeleton className="h-28 rounded-2xl xl:h-full" />
        <Skeleton className="h-28 rounded-2xl xl:hidden" />
      </div>
    </div>
  );
}
