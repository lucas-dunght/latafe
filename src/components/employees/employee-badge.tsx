import { Badge } from "@/components/ui/badge";
import { EMPLOYEE_TYPE_LABELS, EMPLOYEE_STATUS_LABELS } from "@/lib/constants";

export function TypeBadge({ type }: { type: string }) {
  const className =
    type === "FULL_TIME"
      ? "bg-evergreen-50 text-evergreen-700 border border-evergreen-200 hover:bg-evergreen-50"
      : type === "MANAGER"
        ? "bg-evergreen-700 text-white border border-evergreen-600 hover:bg-evergreen-700"
        : "bg-warm-100 text-warm-600 border border-warm-200 hover:bg-warm-100";

  return (
    <Badge variant="outline" className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${className}`}>
      {EMPLOYEE_TYPE_LABELS[type] || type}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const className =
    status === "OFFICIAL"
      ? "bg-evergreen-50 text-evergreen-700 border border-evergreen-200 hover:bg-evergreen-50"
      : status === "PROBATION"
        ? "bg-gold-50 text-gold-700 border border-gold-200 hover:bg-gold-50"
        : "bg-warm-100 text-warm-500 border border-warm-200 hover:bg-warm-100";

  return (
    <Badge variant="outline" className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${className}`}>
      {EMPLOYEE_STATUS_LABELS[status] || status}
    </Badge>
  );
}
