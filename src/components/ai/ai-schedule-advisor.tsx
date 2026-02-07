"use client";

import { useState, useEffect } from "react";
import {
  Calendar,
  Brain,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Users,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { AIBadge } from "./ai-badge";
import { AIThinking } from "./ai-thinking";

interface ScheduleAdvisorResult {
  coverageRate: number;
  fairnessScore: number;
  totalShifts: number;
  reasoning: string[];
  warnings: string[];
  schedule: Record<string, unknown>;
}

interface AIScheduleAdvisorProps {
  weekStart: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApply: (schedule: Record<string, unknown>) => void;
}

export function AIScheduleAdvisor({
  weekStart,
  open,
  onOpenChange,
  onApply,
}: AIScheduleAdvisorProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ScheduleAdvisorResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      fetchAdvice();
    } else {
      setResult(null);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, weekStart]);

  async function fetchAdvice() {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/ai/schedule-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: ScheduleAdvisorResult = await response.json();
      setResult(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Lỗi không xác định";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  function handleApply() {
    if (result?.schedule) {
      onApply(result.schedule);
      onOpenChange(false);
    }
  }

  function handleEdit() {
    if (result?.schedule) {
      onApply(result.schedule);
      onOpenChange(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader className="border-b border-warm-200 pb-4">
          <div className="flex items-center gap-2">
            <SheetTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-evergreen-600" />
              AI Gợi ý lịch làm việc
            </SheetTitle>
            <AIBadge />
          </div>
          <SheetDescription>
            Tuần bắt đầu: {weekStart}
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {/* Loading state */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-12">
              <Brain className="mb-4 h-10 w-10 text-evergreen-600 opacity-50" />
              <AIThinking />
              <p className="mt-3 text-xs text-warm-400">
                Đang phân tích dữ liệu nhân viên và lịch sử...
              </p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
              <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-400" />
              <p className="text-sm text-red-600">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchAdvice}
                className="mt-3"
              >
                Thử lại
              </Button>
            </div>
          )}

          {/* Results */}
          {result && !isLoading && (
            <div className="space-y-5">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-warm-200 bg-white p-3 text-center shadow-card">
                  <Users className="mx-auto mb-1 h-5 w-5 text-evergreen-600" />
                  <div className="text-lg font-bold text-warm-900">
                    {result.totalShifts}
                  </div>
                  <div className="text-[11px] text-warm-500">Tổng ca</div>
                </div>
                <div className="rounded-xl border border-warm-200 bg-white p-3 text-center shadow-card">
                  <BarChart3 className="mx-auto mb-1 h-5 w-5 text-gold-500" />
                  <div className="text-lg font-bold text-warm-900">
                    {result.coverageRate}%
                  </div>
                  <div className="text-[11px] text-warm-500">Phủ sóng</div>
                </div>
                <div className="rounded-xl border border-warm-200 bg-white p-3 text-center shadow-card">
                  <Clock className="mx-auto mb-1 h-5 w-5 text-blue-500" />
                  <div className="text-lg font-bold text-warm-900">
                    {result.fairnessScore}%
                  </div>
                  <div className="text-[11px] text-warm-500">Công bằng</div>
                </div>
              </div>

              {/* Reasoning */}
              {result.reasoning.length > 0 && (
                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-warm-800">
                    <CheckCircle2 className="h-4 w-4 text-evergreen-500" />
                    Lý do gợi ý
                  </h4>
                  <ul className="space-y-1.5">
                    {result.reasoning.map((reason, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-sm text-warm-600"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-evergreen-400" />
                        {reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Warnings */}
              {result.warnings.length > 0 && (
                <div>
                  <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-warm-800">
                    <AlertTriangle className="h-4 w-4 text-gold-500" />
                    Lưu ý
                  </h4>
                  <ul className="space-y-1.5">
                    {result.warnings.map((warning, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 rounded-lg border border-gold-200 bg-gold-50 px-3 py-2 text-sm text-gold-800"
                      >
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-500" />
                        {warning}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        {result && !isLoading && (
          <SheetFooter className="border-t border-warm-200 pt-4">
            <div className="flex w-full gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => onOpenChange(false)}
              >
                Bỏ qua
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={handleEdit}
              >
                Chỉnh sửa
              </Button>
              <Button
                className="flex-1 bg-evergreen-700 text-white hover:bg-evergreen-800"
                onClick={handleApply}
              >
                Áp dụng
              </Button>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
