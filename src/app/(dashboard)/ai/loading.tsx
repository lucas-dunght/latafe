export default function Loading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-8 w-48 bg-warm-200 rounded" />
        <div className="h-4 w-72 bg-warm-100 rounded" />
      </div>
      <div className="rounded-2xl border border-warm-200 bg-white p-6 h-[500px]" />
    </div>
  );
}
