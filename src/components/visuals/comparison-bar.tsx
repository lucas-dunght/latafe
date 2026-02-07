"use client";

import { cn } from "@/lib/utils";

interface SimpleBarProps {
  value: number;
  max: number;
  color?: "green" | "gold" | "danger";
  showValue?: boolean;
  format?: string;
  height?: number | "sm" | "md" | "lg";
  segments?: never;
}

interface SegmentedBarProps {
  segments: { label: string; value: number; color: string }[];
  height?: number | "sm" | "md" | "lg";
  value?: never;
  max?: never;
  color?: never;
  showValue?: never;
  format?: never;
}

type ComparisonBarProps = SimpleBarProps | SegmentedBarProps;

const BAR_COLORS = {
  green: "bg-evergreen-500",
  gold: "bg-gold-500",
  danger: "bg-red-500",
};

const HEIGHT_MAP: Record<string, number> = { sm: 4, md: 8, lg: 12 };

function resolveHeight(h: number | "sm" | "md" | "lg" | undefined): number {
  if (typeof h === "number") return h;
  if (typeof h === "string") return HEIGHT_MAP[h] || 8;
  return 6;
}

export function ComparisonBar(props: ComparisonBarProps) {
  const h = resolveHeight(props.height);

  // Segmented mode
  if ("segments" in props && props.segments) {
    const total = props.segments.reduce((s, seg) => s + seg.value, 0);
    if (total === 0) return null;

    return (
      <div className="w-full">
        <div
          className="flex w-full rounded-full overflow-hidden bg-warm-100"
          style={{ height: `${h}px` }}
        >
          {props.segments.map((seg, i) => {
            const pct = (seg.value / total) * 100;
            if (pct === 0) return null;
            return (
              <div
                key={i}
                className="h-full transition-all duration-700 ease-out first:rounded-l-full last:rounded-r-full"
                style={{ width: `${pct}%`, backgroundColor: seg.color }}
                title={`${seg.label}: ${seg.value}`}
              />
            );
          })}
        </div>
        {/* Legend */}
        <div className="flex flex-wrap gap-3 mt-2">
          {props.segments.map((seg, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <div
                className="w-2 h-2 rounded-sm shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-[10px] text-warm-500">{seg.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Simple bar mode
  const { value = 0, max = 100, color = "green", showValue = true, format = "" } = props as SimpleBarProps;
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0;

  return (
    <div className="flex items-center gap-2 w-full">
      <div
        className="flex-1 rounded-full overflow-hidden bg-warm-100"
        style={{ height: `${h}px` }}
      >
        <div
          className={cn("h-full rounded-full transition-all duration-700 ease-out", BAR_COLORS[color])}
          style={{ width: `${pct}%` }}
        />
      </div>
      {showValue && (
        <span className="text-[11px] font-medium tabular-nums text-warm-600 w-14 text-right shrink-0">
          {typeof value === "number" && value % 1 !== 0 ? value.toFixed(1) : value}
          {format}
        </span>
      )}
    </div>
  );
}
