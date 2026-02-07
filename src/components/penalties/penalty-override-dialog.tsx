"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatCurrency } from "@/lib/constants";
import { toast } from "sonner";

interface PenaltyRecord {
  id: string;
  employeeId: string;
  lateCount: number;
  lateMinutes: number;
  penaltyAmount: number;
  notificationType: string;
  employee: { id: string; name: string; employeeCode: string };
  attendance: {
    id: string;
    date: string;
    clockIn: string;
    assignedShift: string;
    lateMinutes: number;
  } | null;
}

interface PenaltyOverrideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  penalty: PenaltyRecord | null;
  onSuccess: () => void;
}

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Sáng",
  AFTERNOON: "Chiều",
  EVENING: "Tối",
};

export function PenaltyOverrideDialog({
  open,
  onOpenChange,
  penalty,
  onSuccess,
}: PenaltyOverrideDialogProps) {
  const [selectedAmount, setSelectedAmount] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (penalty) {
      setSelectedAmount(String(penalty.penaltyAmount));
      setCustomAmount("");
    }
  }, [penalty]);

  if (!penalty) return null;

  const date = penalty.attendance?.date
    ? new Date(penalty.attendance.date)
    : null;
  const dateStr = date
    ? `${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1).toString().padStart(2, "0")}/${date.getFullYear()}`
    : "—";

  const handleSave = async () => {
    const amount =
      selectedAmount === "custom"
        ? parseInt(customAmount) || 0
        : parseInt(selectedAmount);

    setSaving(true);
    try {
      const res = await fetch(`/api/penalties/${penalty.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ penaltyAmount: amount }),
      });
      if (res.ok) {
        toast.success("Đã cập nhật mức phạt");
        onSuccess();
        onOpenChange(false);
      } else {
        const data = await res.json();
        toast.error(data.error || "Lỗi");
      }
    } catch {
      toast.error("Lỗi kết nối");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Sửa mức phạt</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="text-sm space-y-1 rounded-lg bg-warm-50 p-3">
            <p>
              <strong>{penalty.employee.name}</strong> (
              {penalty.employee.employeeCode})
            </p>
            <p>
              Ngày: {dateStr} — Ca{" "}
              {penalty.attendance
                ? SHIFT_LABELS[penalty.attendance.assignedShift]
                : "—"}
            </p>
            <p>
              Đi muộn: {penalty.lateMinutes} phút (lần {penalty.lateCount})
            </p>
          </div>

          <div>
            <Label className="text-sm font-medium">Mức phạt mới</Label>
            <RadioGroup
              value={selectedAmount}
              onValueChange={setSelectedAmount}
              className="mt-2 space-y-2"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="0" id="r0" />
                <Label htmlFor="r0">0đ (Nhắc nhở)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="50000" id="r50" />
                <Label htmlFor="r50">{formatCurrency(50000)}đ</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="100000" id="r100" />
                <Label htmlFor="r100">{formatCurrency(100000)}đ</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="custom" id="rcustom" />
                <Label htmlFor="rcustom">Tùy chỉnh:</Label>
                <Input
                  type="number"
                  value={customAmount}
                  onChange={(e) => {
                    setCustomAmount(e.target.value);
                    setSelectedAmount("custom");
                  }}
                  placeholder="Nhập số tiền"
                  className="w-32 h-8"
                />
                <span className="text-sm text-warm-500">đ</span>
              </div>
            </RadioGroup>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Đang lưu..." : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
