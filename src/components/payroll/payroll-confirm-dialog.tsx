"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, CheckCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";

interface PayrollConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payrollId: string | null;
  currentStatus: string;
  employeeName: string;
  onSuccess: () => void;
}

export function PayrollConfirmDialog({
  open,
  onOpenChange,
  payrollId,
  currentStatus,
  employeeName,
  onSuccess,
}: PayrollConfirmDialogProps) {
  const [loading, setLoading] = useState(false);
  const isConfirming = currentStatus !== "CONFIRMED";

  const handleAction = async () => {
    if (!payrollId) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/payroll/${payrollId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: isConfirming ? "CONFIRMED" : "DRAFT",
        }),
      });

      if (res.ok) {
        toast.success(
          isConfirming
            ? `Đã xác nhận lương ${employeeName}`
            : `Đã mở lại lương ${employeeName}`
        );
        onOpenChange(false);
        onSuccess();
      } else {
        const data = await res.json();
        toast.error(data.error || "Lỗi cập nhật");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setLoading(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>
            {isConfirming ? "Xác nhận lương" : "Mở lại lương"}
          </DialogTitle>
          <DialogDescription>
            {isConfirming
              ? `Xác nhận bảng lương cho ${employeeName}? Sau khi xác nhận, lương không thể chỉnh sửa.`
              : `Mở lại bảng lương ${employeeName} để chỉnh sửa?`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Huỷ
          </Button>
          <Button
            onClick={handleAction}
            disabled={loading}
            variant={isConfirming ? "default" : "outline"}
          >
            {loading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : isConfirming ? (
              <CheckCircle className="mr-2 h-4 w-4" />
            ) : (
              <RotateCcw className="mr-2 h-4 w-4" />
            )}
            {isConfirming ? "Xác nhận" : "Mở lại"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
