"use client";

import { cn } from "@/lib/utils";

interface DayStatus {
  date: string;
  status: "good" | "warning" | "bad" | "off";
}

interface StatusDotsProps {
  days: DayStatus[];
  size?: "sm" | "md";
  showSummary?: boolean;
}

const DOT_COLORS: Record<string, string> = {
  good: "bg-evergreen-500",
  warning: "bg-gold-400",
  bad: "bg-red-500",
  off: "bg-warm-200",
};

export function StatusDots({
  days,
  size = "sm",
  showSummary = true,
}: StatusDotsProps) {
  const dotSize = size === "sm" ? "w-[5px] h-[5px]" : "w-[7px] h-[7px]";

  const good = days.filter((d) => d.status === "good").length;
  const bad = days.filter((d) => d.status === "bad").length;
  const warn = days.filter((d) => d.status === "warning").length;
  const workDays = days.filter((d) => d.status !== "off").length;
  const pct = workDays > 0 ? Math.round((good / workDays) * 100) : 0;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-[2px]">
        {days.map((day, i) => (
          <div
            key={day.date || i}
            className={cn("rounded-full", dotSize, DOT_COLORS[day.status])}
            title={`${day.date}: ${day.status}`}
          />
        ))}
      </div>
      {showSummary && (
        <p className="mt-1 text-[10px] text-warm-500 leading-none">
          {pct}% {bad > 0 && <span className="text-red-500">{bad} muộn</span>}
          {warn > 0 && <span className="text-gold-600"> {warn} cảnh báo</span>}
        </p>
      )}
    </div>
  );
}
