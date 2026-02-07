export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-48 bg-warm-200 rounded" />
        <div className="h-4 w-72 bg-warm-100 rounded" />
      </div>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-9 w-24 bg-warm-100 rounded" />
        ))}
      </div>
      <div className="rounded-2xl border border-warm-200 p-6 space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-32 bg-warm-200 rounded" />
            <div className="h-10 w-full bg-warm-100 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
