export function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-2xl border border-warm-200 bg-white shadow-soft animate-pulse overflow-hidden">
      {/* Header */}
      <div className="flex gap-4 border-b border-warm-200 px-4 py-3 bg-warm-50">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 bg-warm-200 rounded-lg flex-1" />
        ))}
      </div>
      {/* Rows */}
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4 border-b border-warm-200 last:border-0 px-4 py-3.5">
          {Array.from({ length: cols }).map((_, c) => (
            <div key={c} className="h-4 bg-warm-100 rounded-lg flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}
