"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface DayData {
  date: string;
  status: string;
  hours?: number;
  lateMin?: number;
}

interface HeatmapCalendarProps {
  month: string;
  data: DayData[];
  onDayClick?: (date: string) => void;
}

const STATUS_COLORS: Record<string, string> = {
  on_time: "bg-evergreen-200 border-evergreen-300",
  early_bird: "bg-evergreen-300 border-evergreen-400",
  late_light: "bg-gold-100 border-gold-300",
  late_heavy: "bg-red-100 border-red-300",
  absent: "bg-red-200 border-red-300",
  leave: "bg-warm-200 border-warm-300 border-dashed",
  holiday: "bg-gold-50 border-gold-200",
  off: "bg-warm-100 border-warm-200 opacity-50",
};

const DAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function HeatmapCalendar({ month, data, onDayClick }: HeatmapCalendarProps) {
  const [year, mon] = month.split("-").map(Number);
  const firstDay = new Date(year, mon - 1, 1);
  const daysInMonth = new Date(year, mon, 0).getDate();

  // Monday=0 index
  let startDay = firstDay.getDay() - 1;
  if (startDay < 0) startDay = 6;

  const dataMap = new Map(data.map((d) => [d.date, d]));
  const today = new Date().toISOString().split("T")[0];

  const cells: (DayData & { day: number } | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(mon).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayData = dataMap.get(dateStr);
    cells.push({
      day: d,
      date: dateStr,
      status: dayData?.status || "off",
      hours: dayData?.hours,
      lateMin: dayData?.lateMin,
    });
  }

  // Stats
  const onTime = data.filter((d) => d.status === "on_time" || d.status === "early_bird").length;
  const late = data.filter((d) => d.status === "late_light" || d.status === "late_heavy").length;
  const totalHours = data.reduce((s, d) => s + (d.hours || 0), 0);
  const earlyBird = data.filter((d) => d.status === "early_bird").length;

  return (
    <div className="rounded-2xl border border-warm-200 bg-white p-4">
      {/* Header */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {DAY_HEADERS.map((d) => (
          <div key={d} className="text-center text-[10px] font-bold uppercase tracking-wider text-warm-400">
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, i) => {
          if (!cell) return <div key={`empty-${i}`} />;
          const isToday = cell.date === today;
          return (
            <button
              key={cell.date}
              onClick={() => onDayClick?.(cell.date)}
              className={cn(
                "relative flex items-center justify-center rounded-lg border text-xs font-medium transition-all h-9",
                STATUS_COLORS[cell.status] || STATUS_COLORS.off,
                isToday && "ring-2 ring-evergreen-500",
                onDayClick && "cursor-pointer hover:scale-105"
              )}
              title={`${cell.date} — ${cell.status}${cell.lateMin ? ` (muộn ${cell.lateMin}p)` : ""}${cell.hours ? ` ${cell.hours}h` : ""}`}
            >
              {cell.day}
              {cell.status === "early_bird" && <Star className="absolute -top-1 -right-1 h-2.5 w-2.5 fill-gold-400 text-gold-400" />}
            </button>
          );
        })}
      </div>

      {/* Summary */}
      <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-warm-500">
        <span>{data.filter((d) => d.status !== "off").length} ngày</span>
        <span>{totalHours.toFixed(1)}h</span>
        {late > 0 && <span className="text-red-500">Muộn {late}</span>}
        {earlyBird > 0 && <span className="text-evergreen-600 inline-flex items-center gap-0.5">GM {earlyBird}<Star className="h-3 w-3 fill-gold-400 text-gold-400" /></span>}
        <span>{onTime > 0 ? Math.round((onTime / (onTime + late)) * 100) : 0}% đúng giờ</span>
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap gap-2">
        {[
          { label: "Đúng giờ", cls: "bg-evergreen-200" },
          { label: "Gương mẫu", cls: "bg-evergreen-300" },
          { label: "Muộn nhẹ", cls: "bg-gold-100" },
          { label: "Muộn nặng", cls: "bg-red-100" },
          { label: "Nghỉ", cls: "bg-warm-100" },
        ].map((l) => (
          <div key={l.label} className="flex items-center gap-1">
            <div className={cn("w-3 h-3 rounded", l.cls)} />
            <span className="text-[10px] text-warm-400">{l.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
