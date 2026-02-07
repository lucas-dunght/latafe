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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { DAY_LABELS, SHIFTS } from "@/lib/week-utils";
import type { ShiftPeriod, DayOfWeek } from "@/lib/week-utils";
import { toast } from "sonner";

interface Employee {
  id: string;
  name: string;
  type: string;
  employeeCode: string;
}

interface AssignmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scheduleId: string;
  dayOfWeek: DayOfWeek;
  shift: ShiftPeriod;
  existingEmployeeIds: string[];
  allEmployees: Employee[];
  onSuccess: () => void;
}

export function AssignmentDialog({
  open,
  onOpenChange,
  scheduleId,
  dayOfWeek,
  shift,
  existingEmployeeIds,
  allEmployees,
  onSuccess,
}: AssignmentDialogProps) {
  const [selectedId, setSelectedId] = useState<string>("");
  const [isPeak, setIsPeak] = useState(false);
  const [peakStart, setPeakStart] = useState("09:00");
  const [peakEnd, setPeakEnd] = useState("11:00");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelectedId("");
    setIsPeak(false);
  }, [open]);

  const availableEmployees = allEmployees.filter(
    (e) => !existingEmployeeIds.includes(e.id)
  );

  const handleSave = async () => {
    if (!selectedId) {
      toast.error("Chọn nhân viên");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/schedule/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduleId,
          employeeId: selectedId,
          dayOfWeek,
          shift,
          isPeakExtra: isPeak,
          peakStartTime: isPeak ? peakStart : null,
          peakEndTime: isPeak ? peakEnd : null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error);
      }
      toast.success("Đã thêm NV");
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Thêm NV — {DAY_LABELS[dayOfWeek]} ca {SHIFTS[shift].label}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="max-h-60 overflow-y-auto space-y-1">
            {availableEmployees.length === 0 ? (
              <p className="text-sm text-warm-500 py-4 text-center">
                Không còn NV khả dụng
              </p>
            ) : (
              availableEmployees.map((emp) => (
                <label
                  key={emp.id}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer transition-colors ${
                    selectedId === emp.id
                      ? "bg-evergreen-50 border border-evergreen-200"
                      : "hover:bg-warm-50 border border-transparent"
                  }`}
                >
                  <Checkbox
                    checked={selectedId === emp.id}
                    onCheckedChange={() =>
                      setSelectedId(
                        selectedId === emp.id ? "" : emp.id
                      )
                    }
                  />
                  <span className="font-mono text-xs text-warm-400">
                    {emp.employeeCode}
                  </span>
                  <span className="text-sm font-medium">{emp.name}</span>
                  <Badge
                    variant="outline"
                    className={`text-[10px] ml-auto ${
                      emp.type === "FULL_TIME"
                        ? "bg-evergreen-50 text-evergreen-700"
                        : emp.type === "MANAGER"
                          ? "bg-evergreen-50 text-evergreen-700"
                          : "bg-evergreen-50 text-evergreen-800"
                    }`}
                  >
                    {emp.type === "FULL_TIME"
                      ? "FT"
                      : emp.type === "MANAGER"
                        ? "QL"
                        : "PT"}
                  </Badge>
                </label>
              ))
            )}
          </div>

          {/* Peak hour toggle */}
          <div className="border-t pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm">NV peak hour (ca gãy)</Label>
              <Switch checked={isPeak} onCheckedChange={setIsPeak} />
            </div>
            {isPeak && (
              <div className="flex items-center gap-2">
                <Input
                  type="time"
                  value={peakStart}
                  onChange={(e) => setPeakStart(e.target.value)}
                  className="w-32"
                />
                <span className="text-sm text-warm-500">-</span>
                <Input
                  type="time"
                  value={peakEnd}
                  onChange={(e) => setPeakEnd(e.target.value)}
                  className="w-32"
                />
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button onClick={handleSave} disabled={!selectedId || saving}>
            {saving ? "Đang thêm..." : "Thêm"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
