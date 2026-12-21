import { Skeleton } from "@/components/ui/skeleton";

export default function FinancialStatementSkeleton() {
  return (
    <section className="mt-5 flex flex-col gap-2">
      <Skeleton className="mx-auto mb-2 h-6 w-40" />
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-11 w-full rounded-sm" />
      ))}
      <Skeleton className="mt-4 h-11 w-full rounded-sm" />
    </section>
  );
}
