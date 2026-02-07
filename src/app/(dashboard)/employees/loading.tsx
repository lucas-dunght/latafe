import { TableSkeleton } from "@/components/shared/table-skeleton";

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="animate-pulse space-y-2">
        <div className="h-8 w-48 bg-warm-200 rounded" />
        <div className="h-4 w-72 bg-warm-100 rounded" />
      </div>
      <TableSkeleton rows={8} cols={7} />
    </div>
  );
}
