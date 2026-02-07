export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header skeleton */}
      <div className="space-y-2">
        <div className="h-8 w-48 bg-warm-200 rounded-lg" />
        <div className="h-4 w-72 bg-warm-100 rounded-lg" />
      </div>

      {/* KPI cards skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-2xl border border-warm-200 bg-white p-6 shadow-soft">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 bg-warm-200 rounded-2xl" />
              <div className="space-y-2">
                <div className="h-6 w-16 bg-warm-200 rounded-lg" />
                <div className="h-3 w-20 bg-warm-100 rounded-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Chart placeholders */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-warm-200 bg-white p-6 h-[280px] shadow-soft" />
        <div className="rounded-2xl border border-warm-200 bg-white p-6 h-[280px] shadow-soft" />
      </div>
    </div>
  );
}
