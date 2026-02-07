"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { WeekNavigation } from "@/components/shared/week-navigation";
import { AssignmentDialog } from "./assignment-dialog";
import { ConflictWarnings } from "./conflict-warnings";
import {
  DAYS_OF_WEEK,
  DAY_LABELS,
  SHIFT_PERIODS,
  SHIFTS,
  getRegistrationTargetWeek,
  formatShortDate,
  getDateForDay,
} from "@/lib/week-utils";
import type { ShiftPeriod, DayOfWeek } from "@/lib/week-utils";
import {
  Zap,
  RefreshCw,
  CheckCircle2,
  Plus,
  X,
  Loader2,
  Brain,
} from "lucide-react";
import { toast } from "sonner";
import { AIScheduleAdvisor } from "@/components/ai/ai-schedule-advisor";
import { GradientProgress } from "@/components/visuals/gradient-progress";

interface Assignment {
  id: string;
  employeeId: string;
  dayOfWeek: string;
  shift: string;
  isPeakExtra: boolean;
  peakStartTime: string | null;
  peakEndTime: string | null;
  status: string;
  employee: {
    id: string;
    name: string;
    type: string;
    employeeCode: string;
  };
}

interface Schedule {
  id: string;
  weekStart: string;
  status: string;
  assignments: Assignment[];
}

interface Conflict {
  type: string;
  message: string;
}

interface Warning {
  type: string;
  message: string;
}

interface Stats {
  totalAssignments: number;
  fulfillmentRate: number;
  employeeShiftCounts: { employeeId: string; name: string; count: number }[];
}

interface Employee {
  id: string;
  name: string;
  type: string;
  employeeCode: string;
}

export function ScheduleBoard({ isBoss }: { isBoss: boolean }) {
  const [weekStart, setWeekStart] = useState<Date>(
    getRegistrationTargetWeek()
  );
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [stats, setStats] = useState<Stats | undefined>();
  const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(false);
  const [autoAssigning, setAutoAssigning] = useState(false);
  const [approving, setApproving] = useState(false);
  const [aiAdvisorOpen, setAiAdvisorOpen] = useState(false);

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDay, setDialogDay] = useState<DayOfWeek>("MON");
  const [dialogShift, setDialogShift] = useState<ShiftPeriod>("MORNING");

  const fetchSchedule = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/schedule?weekStart=${weekStart.toISOString()}`
      );
      const data = await res.json();
      setSchedule(data.schedule || null);
      setConflicts([]);
      setWarnings([]);
      setStats(undefined);
    } catch {
      // ignore
    }
    setLoading(false);
  }, [weekStart]);

  const fetchEmployees = useCallback(async () => {
    try {
      const res = await fetch("/api/employees?limit=999");
      const data = await res.json();
      setAllEmployees(data.data || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchSchedule();
    if (isBoss) fetchEmployees();
  }, [fetchSchedule, fetchEmployees, isBoss]);

  const handleAutoAssign = async () => {
    setAutoAssigning(true);
    try {
      const res = await fetch("/api/schedule/auto-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: weekStart.toISOString() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSchedule(data.schedule);
        setConflicts(data.conflicts || []);
        setWarnings(data.warnings || []);
        setStats(data.stats);
        toast.success("Xếp lịch tự động hoàn tất");
      } else {
        toast.error(data.error || "Lỗi xếp lịch");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setAutoAssigning(false);
  };

  const handleApprove = async () => {
    if (!schedule) return;
    setApproving(true);
    try {
      const res = await fetch("/api/schedule/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleId: schedule.id }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Đã duyệt lịch tuần");
        fetchSchedule();
      } else {
        toast.error(data.errors?.join("; ") || data.error || "Lỗi duyệt");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setApproving(false);
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    try {
      const res = await fetch(`/api/schedule/assignments/${assignmentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Đã xóa NV khỏi ca");
        fetchSchedule();
      }
    } catch {
      toast.error("Lỗi");
    }
  };

  const openAddDialog = (day: DayOfWeek, shift: ShiftPeriod) => {
    setDialogDay(day);
    setDialogShift(shift);
    setDialogOpen(true);
  };

  // Get assignments for a cell
  function getCellAssignments(day: string, shift: string): Assignment[] {
    if (!schedule) return [];
    return schedule.assignments.filter(
      (a) => a.dayOfWeek === day && a.shift === shift
    );
  }

  const statusLabel =
    schedule?.status === "APPROVED"
      ? "Đã duyệt"
      : schedule?.status === "LOCKED"
        ? "Đã khóa"
        : "Bản nháp";

  const statusColor =
    schedule?.status === "APPROVED"
      ? "bg-evergreen-100 text-evergreen-700"
      : schedule?.status === "LOCKED"
        ? "bg-warm-100 text-warm-700"
        : "bg-gold-100 text-gold-700";

  const isEditable =
    isBoss && schedule && schedule.status !== "LOCKED";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <WeekNavigation
            weekStart={weekStart}
            onWeekChange={setWeekStart}
          />
          {schedule && (
            <Badge variant="outline" className={statusColor}>
              {statusLabel}
            </Badge>
          )}
        </div>

        {isBoss && (
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setAiAdvisorOpen(true)}
              className="border-evergreen-200 text-evergreen-700 hover:bg-evergreen-50"
            >
              <Brain className="mr-2 h-4 w-4" />
              AI Đề xuất
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAutoAssign}
              disabled={autoAssigning}
            >
              {autoAssigning ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Zap className="mr-2 h-4 w-4" />
              )}
              Xếp tự động
            </Button>
            {schedule && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    handleAutoAssign();
                  }}
                  disabled={autoAssigning}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Xếp lại
                </Button>
                {schedule.status !== "APPROVED" &&
                  schedule.status !== "LOCKED" && (
                    <Button
                      size="sm"
                      onClick={handleApprove}
                      disabled={approving}
                    >
                      {approving ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                      )}
                      Duyệt lịch
                    </Button>
                  )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Board */}
      {loading ? (
        <div className="text-center py-12 text-warm-500">Đang tải...</div>
      ) : !schedule ? (
        <Card>
          <CardContent className="text-center py-12 text-warm-500">
            {isBoss
              ? 'Chưa có lịch cho tuần này. Bấm "Xếp tự động" để bắt đầu.'
              : "Chưa có lịch cho tuần này."}
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            {/* Table header */}
            <div className="grid grid-cols-[80px_1fr_1fr_1fr] gap-1 mb-1">
              <div className="text-xs font-medium text-warm-500 p-2" />
              {SHIFT_PERIODS.map((s) => (
                <div
                  key={s}
                  className="text-xs font-medium text-warm-500 p-2 text-center"
                >
                  {SHIFTS[s].label} ({SHIFTS[s].start}-{SHIFTS[s].end})
                </div>
              ))}
            </div>

            {/* Rows */}
            {DAYS_OF_WEEK.map((day) => (
              <div
                key={day}
                className="grid grid-cols-[80px_1fr_1fr_1fr] gap-1 mb-1"
              >
                {/* Day label */}
                <div className="flex flex-col justify-center p-2 rounded-lg bg-warm-50">
                  <span className="text-sm font-medium">
                    {DAY_LABELS[day]}
                  </span>
                  <span className="text-[10px] text-warm-400">
                    {formatShortDate(getDateForDay(weekStart, day))}
                  </span>
                </div>

                {/* Shift cells */}
                {SHIFT_PERIODS.map((shift) => {
                  const cellAssignments = getCellAssignments(day, shift);
                  const regularCount = cellAssignments.filter(
                    (a) => !a.isPeakExtra
                  ).length;
                  const hasPeak = cellAssignments.some(
                    (a) => a.isPeakExtra
                  );
                  const isSufficient = regularCount >= 2;

                  return (
                    <div
                      key={shift}
                      className={`rounded-lg border p-2 min-h-[80px] ${
                        regularCount === 0
                          ? "bg-white border-warm-200"
                          : isSufficient
                            ? "bg-evergreen-50 border-evergreen-200"
                            : "bg-red-50 border-red-300"
                      } ${hasPeak ? "ring-1 ring-evergreen-200" : ""}`}
                    >
                      <div className="space-y-1">
                        {cellAssignments.map((a) => (
                          <div
                            key={a.id}
                            className={`flex items-center gap-1 text-xs rounded px-1.5 py-1 ${
                              a.isPeakExtra
                                ? "bg-gold-100 text-gold-700"
                                : "bg-white/80"
                            }`}
                          >
                            <span className="truncate flex-1 font-medium">
                              {a.isPeakExtra && "+"}
                              {a.employee.name}
                            </span>
                            {a.isPeakExtra && a.peakStartTime && (
                              <span className="text-[10px] text-gold-500">
                                {a.peakStartTime}-{a.peakEndTime}
                              </span>
                            )}
                            <Badge
                              variant="outline"
                              className={`text-[8px] px-1 py-0 leading-tight ${
                                a.employee.type === "FULL_TIME"
                                  ? "bg-evergreen-50 text-evergreen-600 border-evergreen-200"
                                  : a.employee.type === "MANAGER"
                                    ? "bg-evergreen-50 text-evergreen-700 border-evergreen-200"
                                    : "bg-evergreen-50 text-evergreen-700 border-evergreen-200"
                              }`}
                            >
                              {a.employee.type === "FULL_TIME"
                                ? "FT"
                                : a.employee.type === "MANAGER"
                                  ? "QL"
                                  : "PT"}
                            </Badge>
                            {isEditable && (
                              <button
                                onClick={() =>
                                  handleRemoveAssignment(a.id)
                                }
                                className="text-warm-400 hover:text-red-500 shrink-0"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        ))}

                        {/* Understaffed indicator */}
                        {!isSufficient && regularCount < 2 && (
                          <div className="text-[10px] text-red-500 font-medium">
                            Thiếu {2 - regularCount} NV
                          </div>
                        )}

                        {/* Add button */}
                        {isEditable && (
                          <button
                            onClick={() =>
                              openAddDialog(
                                day as DayOfWeek,
                                shift as ShiftPeriod
                              )
                            }
                            className="w-full text-[10px] text-warm-400 hover:text-evergreen-700 hover:bg-evergreen-50 rounded py-0.5 transition-colors flex items-center justify-center gap-0.5"
                          >
                            <Plus className="h-3 w-3" />
                            Thêm
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Conflicts & Stats */}
      <ConflictWarnings
        conflicts={conflicts}
        warnings={warnings}
        stats={stats}
      />

      {/* AI Schedule Advisor */}
      <AIScheduleAdvisor
        weekStart={weekStart.toISOString()}
        open={aiAdvisorOpen}
        onOpenChange={setAiAdvisorOpen}
        onApply={() => {
          fetchSchedule();
          toast.success("Đã áp dụng gợi ý AI");
        }}
      />

      {/* Add Dialog */}
      {schedule && (
        <AssignmentDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          scheduleId={schedule.id}
          dayOfWeek={dialogDay}
          shift={dialogShift}
          existingEmployeeIds={getCellAssignments(
            dialogDay,
            dialogShift
          ).map((a) => a.employeeId)}
          allEmployees={allEmployees}
          onSuccess={fetchSchedule}
        />
      )}
    </div>
  );
}
