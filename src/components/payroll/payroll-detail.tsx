"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { Loader2, CheckCircle, RotateCcw, Trash2 } from "lucide-react";
import { formatCurrency, EMPLOYEE_TYPE_LABELS } from "@/lib/constants";
import {
  PayrollBreakdown,
  type PayrollBreakdownData,
} from "./payroll-breakdown";
import { AdjustmentForm } from "./adjustment-form";
import { PayrollConfirmDialog } from "./payroll-confirm-dialog";
import { toast } from "sonner";

interface PayrollDetailData {
  payroll: {
    id: string;
    status: string;
    totalHours: number;
    normalPay: number;
    holidayPay: number;
    mealAllowance: number;
    totalPenalty: number;
    totalBonus: number;
    advancePaid: number;
    grossPay: number;
    netPay: number;
    confirmedBy: string | null;
    confirmedAt: string | null;
  };
  employee: {
    id: string;
    name: string;
    employeeCode: string;
    type: string;
    salaryRate: number;
    salaryRatio: number;
  };
  breakdown: PayrollBreakdownData;
  adjustments: {
    id: string;
    type: string;
    description: string;
    amount: number;
    createdBy: string;
    createdAt: string;
  }[];
}

interface PayrollDetailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payrollId: string | null;
  isBoss: boolean;
  onUpdated: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  PENALTY_OTHER: "Phạt khác",
  BONUS: "Thưởng",
  ADVANCE: "Tạm ứng",
};

export function PayrollDetail({
  open,
  onOpenChange,
  payrollId,
  isBoss,
  onUpdated,
}: PayrollDetailProps) {
  const [data, setData] = useState<PayrollDetailData | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    if (!payrollId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/payroll/${payrollId}`);
      const json = await res.json();
      setData(json);
    } catch {
      // ignore
    }
    setLoading(false);
  }, [payrollId]);

  useEffect(() => {
    if (open && payrollId) {
      fetchDetail();
    }
  }, [open, payrollId, fetchDetail]);

  const handleDeleteAdjustment = async (adjId: string) => {
    setDeletingId(adjId);
    try {
      const res = await fetch(`/api/payroll/adjustments/${adjId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Đã xoá khoản điều chỉnh");
        fetchDetail();
        onUpdated();
      } else {
        toast.error("Lỗi xoá khoản điều chỉnh");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setDeletingId(null);
  };

  const handleAdjustmentSuccess = () => {
    fetchDetail();
    onUpdated();
  };

  const handleConfirmSuccess = () => {
    fetchDetail();
    onUpdated();
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {data ? (
                <div className="flex items-center gap-2">
                  <span>{data.employee.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {data.employee.employeeCode}
                  </Badge>
                  {data.payroll.status === "CONFIRMED" && (
                    <Badge className="bg-evergreen-100 text-evergreen-700 hover:bg-evergreen-100">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Đã xác nhận
                    </Badge>
                  )}
                </div>
              ) : (
                "Chi tiết lương"
              )}
            </SheetTitle>
          </SheetHeader>

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-warm-400" />
            </div>
          ) : data ? (
            <div className="space-y-4 mt-4">
              {/* Employee info */}
              <div className="flex flex-wrap gap-4 text-sm text-warm-600">
                <span>
                  Loại:{" "}
                  {EMPLOYEE_TYPE_LABELS[data.employee.type] ||
                    data.employee.type}
                </span>
                <span>
                  Đơn giá: {formatCurrency(data.employee.salaryRate)}đ/h
                </span>
                <span>Hệ số: ×{data.employee.salaryRatio}</span>
              </div>

              {/* Breakdown */}
              <PayrollBreakdown
                breakdown={data.breakdown}
                isBoss={isBoss}
              />

              {/* Adjustments list (Boss only) */}
              {isBoss && data.adjustments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-warm-700">
                    Khoản điều chỉnh
                  </h4>
                  {data.adjustments.map((adj) => (
                    <div
                      key={adj.id}
                      className="flex items-center justify-between rounded-lg border p-3 text-sm"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={
                              adj.type === "BONUS"
                                ? "bg-evergreen-50 text-evergreen-700"
                                : adj.type === "ADVANCE"
                                  ? "bg-gold-50 text-gold-700"
                                  : "bg-red-50 text-red-700"
                            }
                          >
                            {TYPE_LABELS[adj.type] || adj.type}
                          </Badge>
                          <span>{adj.description}</span>
                        </div>
                        <p className="text-xs text-warm-400 mt-1">
                          Bởi {adj.createdBy} ·{" "}
                          {new Date(adj.createdAt).toLocaleDateString("vi-VN")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-medium">
                          {formatCurrency(adj.amount)}đ
                        </span>
                        {data.payroll.status !== "CONFIRMED" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-warm-400 hover:text-red-600"
                            disabled={deletingId === adj.id}
                            onClick={() => handleDeleteAdjustment(adj.id)}
                          >
                            {deletingId === adj.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add adjustment form (Boss, DRAFT only) */}
              {isBoss && data.payroll.status !== "CONFIRMED" && (
                <>
                  <Separator />
                  <AdjustmentForm
                    payrollId={data.payroll.id}
                    onSuccess={handleAdjustmentSuccess}
                  />
                </>
              )}

              {/* Confirm/Reset button (Boss only) */}
              {isBoss && (
                <>
                  <Separator />
                  <div className="flex gap-2">
                    {data.payroll.status !== "CONFIRMED" ? (
                      <Button
                        className="flex-1"
                        onClick={() => setConfirmOpen(true)}
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Xác nhận lương
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => setConfirmOpen(true)}
                      >
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Mở lại chỉnh sửa
                      </Button>
                    )}
                  </div>
                  {data.payroll.confirmedBy && (
                    <p className="text-xs text-warm-400 text-center">
                      Xác nhận bởi {data.payroll.confirmedBy} lúc{" "}
                      {data.payroll.confirmedAt
                        ? new Date(data.payroll.confirmedAt).toLocaleString(
                            "vi-VN"
                          )
                        : ""}
                    </p>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-warm-500">
              Không tìm thấy dữ liệu
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Confirm dialog */}
      {data && (
        <PayrollConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          payrollId={data.payroll.id}
          currentStatus={data.payroll.status}
          employeeName={data.employee.name}
          onSuccess={handleConfirmSuccess}
        />
      )}
    </>
  );
}
