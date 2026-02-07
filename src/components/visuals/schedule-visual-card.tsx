"use client";

import { CheckCircle2, AlertTriangle, Plus, Sunrise, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

interface Employee {
  code: string;
  name: string;
  type: string;
  isPeak?: boolean;
}

interface ScheduleVisualCardProps {
  day: string;
  date: string;
  shift: "morning" | "afternoon" | "evening";
  employees: Employee[];
  minRequired: number;
  isToday?: boolean;
}

const SHIFT_CONFIG = {
  morning: { icon: Sunrise, label: "SÁNG", time: "07-12", iconColor: "text-gold-400" },
  afternoon: { icon: Sun, label: "CHIỀU", time: "12-17", iconColor: "text-gold-500" },
  evening: { icon: Moon, label: "TỐI", time: "17-22", iconColor: "text-evergreen-300" },
};

const TYPE_BADGES: Record<string, string> = {
  FULL_TIME: "bg-evergreen-100 text-evergreen-700",
  PART_TIME: "bg-gold-100 text-gold-700",
  MANAGER: "bg-warm-100 text-warm-700",
};

export function ScheduleVisualCard({
  day,
  date,
  shift,
  employees,
  minRequired,
  isToday,
}: ScheduleVisualCardProps) {
  const cfg = SHIFT_CONFIG[shift];
  const Icon = cfg.icon;
  const count = employees.length;
  const isFull = count >= minRequired;
  const isEmpty = count === 0;

  return (
    <div
      className={cn(
        "rounded-xl p-4 min-h-[100px] border-l-4 bg-white border border-warm-200 transition-all",
        isFull ? "border-l-evergreen-400" : isEmpty ? "border-l-warm-300 border-l-dashed" : "border-l-red-400",
        isToday && "ring-2 ring-gold-400 shadow-md"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className={cn("h-4 w-4", cfg.iconColor)} />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-warm-400">{cfg.label}</span>
            <span className="ml-1.5 text-[10px] text-warm-400">{cfg.time}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {isFull ? (
            <CheckCircle2 className="h-4 w-4 text-evergreen-500" />
          ) : isEmpty ? (
            <Plus className="h-4 w-4 text-warm-400" />
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 text-red-500 animate-pulse" />
              <span className="text-[10px] font-semibold text-red-500">Thiếu {minRequired - count}</span>
            </>
          )}
        </div>
      </div>

      {/* Today badge */}
      {isToday && (
        <span className="inline-block mb-2 rounded-full bg-gold-100 border border-gold-300 px-2 py-0.5 text-[9px] font-bold text-gold-700">
          Hôm nay
        </span>
      )}

      {/* Employee chips */}
      <div className="flex flex-wrap gap-1.5">
        {employees.map((emp) => (
          <div
            key={emp.code}
            className={cn(
              "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 shadow-sm",
              emp.isPeak ? "bg-gold-50 border-gold-200" : "bg-white border-warm-200"
            )}
          >
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-evergreen-700 text-[9px] font-bold text-white">
              {emp.name.charAt(0)}
            </div>
            <span className="text-xs font-medium text-warm-800">{emp.name}</span>
            <span className={cn("text-[9px] font-semibold rounded px-1", TYPE_BADGES[emp.type] || TYPE_BADGES.FULL_TIME)}>
              {emp.type === "PART_TIME" ? "PT" : emp.type === "MANAGER" ? "QL" : "FT"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
