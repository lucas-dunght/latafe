"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RegistrationStatus } from "./registration-status";
import { WeekNavigation } from "@/components/shared/week-navigation";
import {
  DAYS_OF_WEEK,
  DAY_LABELS,
  SHIFT_PERIODS,
  SHIFTS,
  getRegistrationTargetWeek,
  isDeadlinePassed,
  formatShortDate,
  getDateForDay,
} from "@/lib/week-utils";
import type { ShiftPeriod, DayOfWeek } from "@/lib/week-utils";
import { Save, Calendar } from "lucide-react";
import { toast } from "sonner";

interface DayEntry {
  dayOfWeek: DayOfWeek;
  shifts: ShiftPeriod[];
  shiftType: "OR" | "AND";
}

interface ScheduleAssignment {
  dayOfWeek: string;
  shift: string;
  employee: { name: string };
}

export function RegistrationForm() {
  const [weekStart, setWeekStart] = useState<Date>(
    getRegistrationTargetWeek()
  );
  const [entries, setEntries] = useState<DayEntry[]>(
    DAYS_OF_WEEK.map((d) => ({ dayOfWeek: d, shifts: [], shiftType: "OR" }))
  );
  const [isLocked, setIsLocked] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [mySchedule, setMySchedule] = useState<ScheduleAssignment[]>([]);

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/registration/my?weekStart=${weekStart.toISOString()}`
      );
      const data = await res.json();
      const regs = data.data || [];

      if (regs.length > 0) {
        setIsSubmitted(true);
        const newEntries = DAYS_OF_WEEK.map((d) => {
          const reg = regs.find(
            (r: { dayOfWeek: string }) => r.dayOfWeek === d
          );
          return {
            dayOfWeek: d,
            shifts: reg ? (reg.shifts as ShiftPeriod[]) : [],
            shiftType: reg ? reg.shiftType : "OR",
          };
        });
        setEntries(newEntries);
        setIsLocked(regs.some((r: { isLocked: boolean }) => r.isLocked));
      } else {
        setIsSubmitted(false);
        setIsLocked(false);
        setEntries(
          DAYS_OF_WEEK.map((d) => ({
            dayOfWeek: d,
            shifts: [],
            shiftType: "OR" as const,
          }))
        );
      }
    } catch {
      // ignore
    }
    setLoading(false);
  }, [weekStart]);

  // Fetch approved schedule for current week
  const fetchMySchedule = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/schedule?weekStart=${weekStart.toISOString()}&status=APPROVED`
      );
      const data = await res.json();
      if (data.schedule?.assignments) {
        setMySchedule(data.schedule.assignments);
      } else {
        setMySchedule([]);
      }
    } catch {
      setMySchedule([]);
    }
  }, [weekStart]);

  useEffect(() => {
    fetchRegistrations();
    fetchMySchedule();
  }, [fetchRegistrations, fetchMySchedule]);

  const toggleShift = (dayIndex: number, shift: ShiftPeriod) => {
    const newEntries = [...entries];
    const entry = { ...newEntries[dayIndex] };
    if (entry.shifts.includes(shift)) {
      entry.shifts = entry.shifts.filter((s) => s !== shift);
    } else {
      entry.shifts = [...entry.shifts, shift];
    }
    // Auto-set shiftType
    if (entry.shifts.length < 2) {
      entry.shiftType = "OR";
    }
    newEntries[dayIndex] = entry;
    setEntries(newEntries);
  };

  const setShiftType = (dayIndex: number, type: "OR" | "AND") => {
    const newEntries = [...entries];
    newEntries[dayIndex] = { ...newEntries[dayIndex], shiftType: type };
    setEntries(newEntries);
  };

  const handleSubmit = async () => {
    // Validate
    const daysWithShifts = entries.filter((e) => e.shifts.length > 0);
    const daysOff = entries.filter((e) => e.shifts.length === 0);

    if (daysWithShifts.length === 0) {
      toast.error("Phải đăng ký ít nhất 1 ngày có ca");
      return;
    }
    if (daysOff.length === 0) {
      toast.error("Phải có ít nhất 1 ngày nghỉ");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weekStart: weekStart.toISOString(),
          entries: entries.map((e) => ({
            dayOfWeek: e.dayOfWeek,
            shifts: e.shifts,
            shiftType: e.shiftType,
          })),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Có lỗi xảy ra");
      }

      toast.success("Gửi đăng ký thành công");
      setIsSubmitted(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  };

  const disabled = isLocked || isDeadlinePassed(weekStart);
  const totalShifts = entries.reduce((sum, e) => sum + e.shifts.length, 0);
  const totalDays = entries.filter((e) => e.shifts.length > 0).length;

  return (
    <div className="space-y-6">
      {/* Week Navigation + Status */}
      <div className="space-y-3">
        <WeekNavigation weekStart={weekStart} onWeekChange={setWeekStart} />
        <RegistrationStatus
          weekStart={weekStart}
          isLocked={isLocked}
          isSubmitted={isSubmitted}
        />
      </div>

      {/* Registration Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Chọn ca làm việc
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-warm-500">
              Đang tải...
            </div>
          ) : (
            <div className="space-y-1">
              {/* Header */}
              <div className="hidden sm:grid grid-cols-[100px_1fr_100px] gap-2 px-3 py-2 text-xs font-medium text-warm-500 uppercase">
                <div>Ngày</div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {SHIFT_PERIODS.map((s) => (
                    <div key={s}>
                      {SHIFTS[s].label} ({SHIFTS[s].start}-{SHIFTS[s].end})
                    </div>
                  ))}
                </div>
                <div className="text-center">Kiểu</div>
              </div>

              {/* Rows */}
              {entries.map((entry, idx) => {
                const dayDate = getDateForDay(weekStart, entry.dayOfWeek);
                const isOff = entry.shifts.length === 0;
                const needsType = entry.shifts.length >= 2;

                return (
                  <div
                    key={entry.dayOfWeek}
                    className={`grid grid-cols-1 sm:grid-cols-[100px_1fr_100px] gap-2 items-center rounded-lg px-3 py-3 ${
                      isOff
                        ? "bg-warm-50"
                        : "bg-white border border-warm-200"
                    }`}
                  >
                    {/* Day label */}
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">
                        {DAY_LABELS[entry.dayOfWeek]}
                      </span>
                      <span className="text-xs text-warm-400">
                        {formatShortDate(dayDate)}
                      </span>
                    </div>

                    {/* Shift checkboxes */}
                    <div className="grid grid-cols-3 gap-2">
                      {SHIFT_PERIODS.map((shift) => (
                        <label
                          key={shift}
                          className={`flex items-center gap-2 rounded-md px-3 py-2 cursor-pointer transition-colors ${
                            entry.shifts.includes(shift)
                              ? "bg-evergreen-50 border border-evergreen-200"
                              : "bg-warm-50 border border-transparent hover:bg-warm-100"
                          } ${disabled ? "opacity-50 pointer-events-none" : ""}`}
                        >
                          <Checkbox
                            checked={entry.shifts.includes(shift)}
                            onCheckedChange={() => toggleShift(idx, shift)}
                            disabled={disabled}
                          />
                          <span className="text-sm sm:hidden">
                            {SHIFTS[shift].label}
                          </span>
                          <span className="text-sm hidden sm:inline">
                            {SHIFTS[shift].label}
                          </span>
                        </label>
                      ))}
                    </div>

                    {/* Shift type selector */}
                    <div className="flex justify-center">
                      {isOff ? (
                        <Badge
                          variant="outline"
                          className="bg-warm-100 text-warm-500"
                        >
                          Nghỉ
                        </Badge>
                      ) : needsType ? (
                        <Select
                          value={entry.shiftType}
                          onValueChange={(v) =>
                            setShiftType(idx, v as "OR" | "AND")
                          }
                          disabled={disabled}
                        >
                          <SelectTrigger className="w-[90px] h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="OR">Hoặc</SelectItem>
                            <SelectItem value="AND">Và</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant="outline"
                          className="bg-evergreen-50 text-evergreen-700"
                        >
                          1 ca
                        </Badge>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Summary + Submit */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-4 border-t mt-4">
                <div className="text-sm text-warm-600">
                  Đăng ký <strong>{totalDays}/7</strong> ngày |{" "}
                  <strong>{totalShifts}</strong> ca
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={disabled || saving}
                  className="w-full sm:w-auto"
                >
                  <Save className="mr-2 h-4 w-4" />
                  {saving
                    ? "Đang gửi..."
                    : isSubmitted
                      ? "Cập nhật đăng ký"
                      : "Gửi đăng ký"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* My Approved Schedule */}
      {mySchedule.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Lịch đã được duyệt
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {DAYS_OF_WEEK.map((day) => {
                const dayAssignments = mySchedule.filter(
                  (a) => a.dayOfWeek === day
                );
                if (dayAssignments.length === 0) return null;
                return (
                  <div
                    key={day}
                    className="rounded-lg bg-evergreen-50 border border-evergreen-200 p-3"
                  >
                    <div className="font-medium text-sm text-evergreen-800">
                      {DAY_LABELS[day]}
                    </div>
                    <div className="mt-1 space-y-1">
                      {dayAssignments.map((a, i) => (
                        <div
                          key={i}
                          className="text-xs text-evergreen-700"
                        >
                          {SHIFTS[a.shift as ShiftPeriod].label} (
                          {SHIFTS[a.shift as ShiftPeriod].start}-
                          {SHIFTS[a.shift as ShiftPeriod].end})
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
