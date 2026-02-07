import { TableSkeleton } from "@/components/shared/table-skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="animate-pulse space-y-2">
        <div className="h-8 w-48 bg-warm-200 rounded" />
        <div className="h-4 w-72 bg-warm-100 rounded" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 animate-pulse">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl border border-warm-200 p-6 h-24 bg-warm-50" />
        ))}
      </div>
      <TableSkeleton rows={8} cols={8} />
    </div>
  );
}
