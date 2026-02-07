"use client";

import { Star, CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface ShiftData {
  shiftStart: string;
  shiftEnd: string;
  clockIn: string;
  clockOut: string;
  isLate: boolean;
  lateMin?: number;
  isEarlyBird: boolean;
  hours: number;
}

interface AttendanceTimelineProps {
  shifts: ShiftData[];
  dayLabel?: string;
}

function timeToMin(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

const RANGE_START = 6 * 60; // 06:00
const RANGE_END = 23 * 60;  // 23:00
const TOTAL = RANGE_END - RANGE_START;

function pct(min: number): number {
  return Math.max(0, Math.min(100, ((min - RANGE_START) / TOTAL) * 100));
}

export function AttendanceTimeline({ shifts, dayLabel }: AttendanceTimelineProps) {
  const hours = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

  return (
    <div className="rounded-xl border border-warm-200 bg-white p-4">
      {dayLabel && <p className="text-xs font-semibold text-warm-700 mb-3">{dayLabel}</p>}

      {shifts.map((shift, i) => {
        const ssMin = timeToMin(shift.shiftStart);
        const seMin = timeToMin(shift.shiftEnd);
        const ciMin = timeToMin(shift.clockIn);
        const coMin = timeToMin(shift.clockOut);

        return (
          <div key={i} className="mb-4 last:mb-0">
            {/* Bar */}
            <div className="relative h-7 bg-warm-50 rounded-full overflow-hidden">
              {/* Scheduled zone */}
              <div
                className="absolute top-0 h-full bg-warm-200 rounded-full"
                style={{ left: `${pct(ssMin)}%`, width: `${pct(seMin) - pct(ssMin)}%` }}
              />
              {/* Late gap */}
              {shift.isLate && ciMin > ssMin && (
                <div
                  className="absolute top-0 h-full bg-red-200"
                  style={{ left: `${pct(ssMin)}%`, width: `${pct(ciMin) - pct(ssMin)}%` }}
                />
              )}
              {/* Actual work */}
              <div
                className={cn("absolute top-0 h-full rounded-full", shift.isEarlyBird ? "bg-gold-300" : "bg-evergreen-400")}
                style={{ left: `${pct(ciMin)}%`, width: `${pct(coMin) - pct(ciMin)}%` }}
              />
              {/* Clock-in marker */}
              <div className="absolute top-0 w-0.5 h-full bg-evergreen-700" style={{ left: `${pct(ciMin)}%` }} />
              {/* Clock-out marker */}
              <div className="absolute top-0 w-0.5 h-full bg-warm-500" style={{ left: `${pct(coMin)}%` }} />
            </div>

            {/* Time axis */}
            <div className="relative h-3 mt-0.5">
              {hours.map((h) => (
                <span
                  key={h}
                  className="absolute text-[8px] text-warm-300 -translate-x-1/2"
                  style={{ left: `${pct(h * 60)}%` }}
                >
                  {h}
                </span>
              ))}
            </div>

            {/* Labels */}
            <div className="flex flex-wrap gap-x-4 text-[11px] text-warm-600 mt-0.5">
              <span>
                Vào: {shift.clockIn}
                {shift.isEarlyBird && <span className="ml-1 text-gold-600 inline-flex items-center gap-0.5"><Star className="h-3 w-3 fill-gold-400 text-gold-400" /> sớm</span>}
                {shift.isLate && <span className="ml-1 text-red-500 inline-flex items-center gap-0.5"><CircleAlert className="h-3 w-3" /> muộn {shift.lateMin}p</span>}
              </span>
              <span>Ra: {shift.clockOut}</span>
              <span>Thực: {shift.hours}h</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
