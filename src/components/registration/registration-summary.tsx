"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { WeekNavigation } from "@/components/shared/week-navigation";
import { RegistrationStatus } from "./registration-status";
import {
  DAYS_OF_WEEK,
  DAY_LABELS,
  SHIFT_PERIODS,
  SHIFTS,
  getRegistrationTargetWeek,
} from "@/lib/week-utils";
import type { ShiftPeriod } from "@/lib/week-utils";
import {
  Lock,
  Bell,
  ArrowRight,
  Users,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

interface SummaryEmployee {
  id: string;
  name: string;
  shiftType: string;
}

interface Summary {
  totalEmployees: number;
  registeredCount: number;
  unregistered: { id: string; name: string; employeeCode: string }[];
  byDayShift: Record<
    string,
    Record<string, { count: number; employees: SummaryEmployee[] }>
  >;
}

export function RegistrationSummary() {
  const [weekStart, setWeekStart] = useState<Date>(
    getRegistrationTargetWeek()
  );
  const [summary, setSummary] = useState<Summary | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/registration?weekStart=${weekStart.toISOString()}`
      );
      const data = await res.json();
      setSummary(data.summary);
      setIsLocked(data.isLocked || false);
    } catch {
      // ignore
    }
    setLoading(false);
  }, [weekStart]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLock = async () => {
    try {
      const res = await fetch("/api/registration/lock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: weekStart.toISOString() }),
      });
      if (res.ok) {
        toast.success("Đã khóa đăng ký");
        setIsLocked(true);
      }
    } catch {
      toast.error("Có lỗi xảy ra");
    }
  };

  const handleRemind = async () => {
    try {
      const res = await fetch("/api/registration/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: weekStart.toISOString() }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(
          `Đã nhắc ${data.count} nhân viên: ${data.reminded.join(", ")}`
        );
      }
    } catch {
      toast.error("Có lỗi xảy ra");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <WeekNavigation weekStart={weekStart} onWeekChange={setWeekStart} />
        <RegistrationStatus
          weekStart={weekStart}
          isLocked={isLocked}
          isSubmitted={false}
        />
      </div>

      {loading ? (
        <div className="text-center py-8 text-warm-500">Đang tải...</div>
      ) : summary ? (
        <>
          {/* Stats bar */}
          <div className="flex items-center gap-4 flex-wrap">
            <Badge
              variant="outline"
              className="bg-evergreen-50 text-evergreen-800 px-3 py-1.5 text-sm"
            >
              <Users className="h-4 w-4 mr-1" />
              Đã đăng ký: {summary.registeredCount}/{summary.totalEmployees}
            </Badge>
            {summary.unregistered.length > 0 && (
              <Badge
                variant="outline"
                className="bg-gold-50 text-gold-700 px-3 py-1.5 text-sm"
              >
                <AlertTriangle className="h-4 w-4 mr-1" />
                Chưa đăng ký: {summary.unregistered.length}
              </Badge>
            )}
          </div>

          {/* Unregistered employees */}
          {summary.unregistered.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gold-700">
                  Chưa đăng ký ({summary.unregistered.length} NV)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-3">
                  {summary.unregistered.map((emp) => (
                    <Badge
                      key={emp.id}
                      variant="outline"
                      className="bg-gold-50 text-gold-700"
                    >
                      {emp.employeeCode} - {emp.name}
                    </Badge>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRemind}
                  disabled={isLocked}
                >
                  <Bell className="mr-2 h-4 w-4" />
                  Nhắc tất cả
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Summary table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Bảng tổng hợp nguyện vọng
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-3 font-medium text-warm-500 w-20">
                        Ngày
                      </th>
                      {SHIFT_PERIODS.map((s) => (
                        <th
                          key={s}
                          className="text-left py-2 px-3 font-medium text-warm-500"
                        >
                          {SHIFTS[s].label} ({SHIFTS[s].start}-{SHIFTS[s].end})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {DAYS_OF_WEEK.map((day) => (
                      <tr key={day} className="border-b last:border-0">
                        <td className="py-3 px-3 font-medium">
                          {DAY_LABELS[day]}
                        </td>
                        {SHIFT_PERIODS.map((shift) => {
                          const cell =
                            summary.byDayShift[day]?.[shift];
                          const count = cell?.count || 0;
                          const isSufficient = count >= 2;

                          return (
                            <td
                              key={shift}
                              className={`py-3 px-3 ${
                                count === 0
                                  ? ""
                                  : isSufficient
                                    ? "bg-evergreen-50"
                                    : "bg-red-50"
                              }`}
                            >
                              <div className="flex items-center gap-1 mb-1">
                                <span
                                  className={`text-xs font-medium ${
                                    isSufficient
                                      ? "text-evergreen-700"
                                      : count > 0
                                        ? "text-red-700"
                                        : "text-warm-400"
                                  }`}
                                >
                                  {count} NV
                                </span>
                              </div>
                              {cell?.employees && (
                                <div className="flex flex-wrap gap-1">
                                  {cell.employees.map((emp) => (
                                    <span
                                      key={emp.id}
                                      className={`text-xs ${
                                        emp.shiftType === "AND"
                                          ? "font-bold text-warm-900"
                                          : "text-warm-600"
                                      }`}
                                    >
                                      {emp.name}
                                      {emp.shiftType === "AND" && (
                                        <span className="text-[10px] text-evergreen-600 ml-0.5">
                                          (V)
                                        </span>
                                      )}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center gap-3 mt-4 text-xs text-warm-500">
                <span>
                  <strong>Tên đậm(V)</strong> = đăng ký VÀ (muốn cả 2
                  ca)
                </span>
                <span>Tên thường = đăng ký HOẶC</span>
                <span className="text-evergreen-600">Xanh = đủ NV</span>
                <span className="text-red-600">Đỏ = thiếu NV</span>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={handleLock}
              disabled={isLocked}
            >
              <Lock className="mr-2 h-4 w-4" />
              {isLocked ? "Đã khóa" : "Khóa đăng ký sớm"}
            </Button>
            <Button asChild>
              <Link href="/schedule">
                Chuyển sang Xếp lịch
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </>
      ) : (
        <div className="text-center py-8 text-warm-500">
          Không có dữ liệu
        </div>
      )}
    </div>
  );
}
