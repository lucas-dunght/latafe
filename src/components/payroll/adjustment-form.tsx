"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

const ADJUSTMENT_TYPES = [
  { value: "PENALTY_OTHER", label: "Phạt khác" },
  { value: "BONUS", label: "Thưởng" },
  { value: "ADVANCE", label: "Tạm ứng" },
];

interface AdjustmentFormProps {
  payrollId: string;
  onSuccess: () => void;
}

export function AdjustmentForm({ payrollId, onSuccess }: AdjustmentFormProps) {
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!type || !description || !amount) {
      toast.error("Vui lòng điền đầy đủ thông tin");
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error("Số tiền không hợp lệ");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/payroll/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payrollId,
          type,
          description,
          amount: numAmount,
        }),
      });

      if (res.ok) {
        toast.success("Đã thêm khoản điều chỉnh");
        setType("");
        setDescription("");
        setAmount("");
        onSuccess();
      } else {
        const data = await res.json();
        toast.error(data.error || "Lỗi thêm khoản điều chỉnh");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setSubmitting(false);
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          Thêm điều chỉnh
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Loại</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn loại" />
                </SelectTrigger>
                <SelectContent>
                  {ADJUSTMENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Số tiền (đ)</Label>
              <Input
                type="number"
                min="0"
                step="1000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50000"
              />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Mô tả</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Lý do..."
              rows={2}
            />
          </div>
          <Button type="submit" size="sm" disabled={submitting} className="w-full">
            {submitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            Thêm
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
