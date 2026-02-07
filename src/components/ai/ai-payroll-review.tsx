"use client";

import { useState, useEffect } from "react";
import {
  Brain,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { AIBadge } from "./ai-badge";
import { AIThinking } from "./ai-thinking";

type Severity = "critical" | "warning" | "info";

interface PayrollIssue {
  severity: Severity;
  title: string;
  description: string;
}

interface PayrollReviewResult {
  score: number;
  status: "ok" | "warning" | "critical";
  issues: PayrollIssue[];
  summary: string;
  optimization: string;
}

interface AIPayrollReviewProps {
  month: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SEVERITY_CONFIG: Record<
  Severity,
  { color: string; bg: string; border: string; icon: React.ElementType }
> = {
  critical: {
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    icon: XCircle,
  },
  warning: {
    color: "text-gold-600",
    bg: "bg-gold-50",
    border: "border-gold-200",
    icon: AlertTriangle,
  },
  info: {
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: Info,
  },
};

function getStatusBadge(status: PayrollReviewResult["status"]) {
  switch (status) {
    case "ok":
      return {
        label: "Đạt chuẩn",
        className: "bg-evergreen-100 text-evergreen-700",
        icon: CheckCircle2,
      };
    case "warning":
      return {
        label: "Cần xem lại",
        className: "bg-gold-100 text-gold-700",
        icon: AlertTriangle,
      };
    case "critical":
      return {
        label: "Có vấn đề",
        className: "bg-red-100 text-red-700",
        icon: XCircle,
      };
  }
}

export function AIPayrollReview({
  month,
  open,
  onOpenChange,
}: AIPayrollReviewProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PayrollReviewResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      fetchReview();
    } else {
      setResult(null);
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, month]);

  async function fetchReview() {
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/ai/payroll-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: PayrollReviewResult = await response.json();
      setResult(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Lỗi không xác định";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  const statusBadge = result ? getStatusBadge(result.status) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-evergreen-600" />
              AI Kiểm tra lương
            </DialogTitle>
            <AIBadge />
          </div>
          <DialogDescription>
            Kiểm tra bảng lương tháng {month}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Loading */}
          {isLoading && (
            <div className="flex flex-col items-center justify-center py-8">
              <Brain className="mb-4 h-10 w-10 text-evergreen-600 opacity-50" />
              <AIThinking />
              <p className="mt-3 text-xs text-warm-400">
                Đang phân tích bảng lương...
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
              <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-red-400" />
              <p className="text-sm text-red-600">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchReview}
                className="mt-3"
              >
                Thử lại
              </Button>
            </div>
          )}

          {/* Results */}
          {result && !isLoading && (
            <>
              {/* Score bar */}
              <div className="rounded-xl border border-warm-200 bg-white p-4 shadow-card">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-warm-700">
                    Điểm đánh giá
                  </span>
                  {statusBadge && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        statusBadge.className
                      )}
                    >
                      <statusBadge.icon className="h-3 w-3" />
                      {statusBadge.label}
                    </span>
                  )}
                </div>
                <div className="mb-1 flex items-end gap-1">
                  <span className="text-3xl font-bold text-warm-900">
                    {result.score}
                  </span>
                  <span className="mb-1 text-sm text-warm-500">/100</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-warm-100">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-700 ease-out",
                      result.score >= 80
                        ? "bg-evergreen-500"
                        : result.score >= 60
                          ? "bg-gold-400"
                          : "bg-red-500"
                    )}
                    style={{ width: `${result.score}%` }}
                  />
                </div>
              </div>

              {/* Issues list */}
              {result.issues.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-semibold text-warm-800">
                    Vấn đề phát hiện ({result.issues.length})
                  </h4>
                  <div className="space-y-2">
                    {result.issues.map((issue, i) => {
                      const config = SEVERITY_CONFIG[issue.severity];
                      const IconComponent = config.icon;
                      return (
                        <div
                          key={i}
                          className={cn(
                            "rounded-lg border p-3",
                            config.bg,
                            config.border
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <IconComponent
                              className={cn("mt-0.5 h-4 w-4 shrink-0", config.color)}
                            />
                            <div>
                              <div
                                className={cn(
                                  "text-sm font-medium",
                                  config.color
                                )}
                              >
                                {issue.title}
                              </div>
                              <div className="mt-0.5 text-xs text-warm-600">
                                {issue.description}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Summary */}
              {result.summary && (
                <div className="rounded-xl border border-warm-200 bg-warm-50 p-4">
                  <h4 className="mb-1 text-sm font-semibold text-warm-800">
                    Tóm tắt
                  </h4>
                  <p className="text-sm leading-relaxed text-warm-600">
                    {result.summary}
                  </p>
                </div>
              )}

              {/* Optimization */}
              {result.optimization && (
                <div className="rounded-xl border border-evergreen-200 bg-evergreen-50 p-4">
                  <h4 className="mb-1 text-sm font-semibold text-evergreen-800">
                    Gợi ý tối ưu
                  </h4>
                  <p className="text-sm leading-relaxed text-evergreen-700">
                    {result.optimization}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        {result && !isLoading && (
          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Đóng
            </Button>
            <Button
              className="bg-evergreen-700 text-white hover:bg-evergreen-800"
              onClick={() => onOpenChange(false)}
            >
              <CheckCircle2 className="mr-1.5 h-4 w-4" />
              Xác nhận OK
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
