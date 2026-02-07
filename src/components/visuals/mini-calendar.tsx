"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";

interface MiniCalendarProps {
  month?: string;
  data: { date: string; status: string }[];
  onDayClick?: (date: string) => void;
}

const DOT_COLORS: Record<string, string> = {
  work: "bg-evergreen-400",
  on_time: "bg-evergreen-400",
  early_bird: "bg-gold-400 ring-1 ring-gold-500",
  early: "bg-gold-400 ring-1 ring-gold-500",
  late: "bg-red-400",
  late_light: "bg-gold-400",
  late_heavy: "bg-red-400",
  off: "bg-warm-200",
  absent: "bg-red-300",
};

const DAY_HEADERS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

export function MiniCalendar({ month: initialMonth, data, onDayClick }: MiniCalendarProps) {
  const now = new Date();
  const [current, setCurrent] = useState(() => {
    if (initialMonth) {
      const [y, m] = initialMonth.split("-").map(Number);
      return { year: y, month: m };
    }
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
  });

  const navigate = (dir: -1 | 1) => {
    setCurrent((prev) => {
      let m = prev.month + dir;
      let y = prev.year;
      if (m < 1) { m = 12; y--; }
      if (m > 12) { m = 1; y++; }
      return { year: y, month: m };
    });
  };

  const { year, month } = current;
  const firstDay = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  let startDay = firstDay.getDay() - 1;
  if (startDay < 0) startDay = 6;

  const dataMap = new Map(data.map((d) => [d.date, d.status]));
  const today = now.toISOString().split("T")[0];

  const cells: ({ day: number; date: string; status: string } | null)[] = [];
  for (let i = 0; i < startDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    cells.push({
      day: d,
      date: dateStr,
      status: dataMap.get(dateStr) || "off",
    });
  }

  return (
    <div className="w-[200px] select-none">
      {/* Month header */}
      <div className="flex items-center justify-between mb-2">
        <button onClick={() => navigate(-1)} className="p-1 rounded hover:bg-warm-100 text-warm-400 hover:text-warm-600">
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <span className="text-xs font-semibold text-warm-700">
          Tháng {month}, {year}
        </span>
        <button onClick={() => navigate(1)} className="p-1 rounded hover:bg-warm-100 text-warm-400 hover:text-warm-600">
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 gap-0.5 mb-1">
        {DAY_HEADERS.map((d) => (
          <div key={d} className="text-center text-[9px] font-bold text-warm-400">{d}</div>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-0.5">
        {(cells as ({ day: number; date: string; status: string } | null)[]).map((cell, i) => {
          if (!cell) return <div key={`e-${i}`} className="h-7" />;
          const c = cell as { day: number; date: string; status: string };
          const isToday = c.date === today;
          return (
            <button
              key={c.date}
              onClick={() => onDayClick?.(c.date)}
              className={cn(
                "h-7 flex flex-col items-center justify-center gap-0.5 rounded text-[9px] text-warm-500 transition-colors",
                isToday && "ring-1 ring-evergreen-500 font-bold text-evergreen-700",
                onDayClick && "hover:bg-warm-100 cursor-pointer"
              )}
              title={`${c.date}: ${c.status}`}
            >
              <span>{c.day}</span>
              <div className={cn("w-1.5 h-1.5 rounded-full", DOT_COLORS[c.status] || DOT_COLORS.off)} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
