"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";

interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  phone: string;
  email: string | null;
  type: string;
  status: string;
  salaryRate: number;
  salaryRatio: number;
  mealAllowance: boolean;
  joinDate: string;
  zaloId: string | null;
}

interface EmployeeFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employee: Employee | null;
  onSuccess: () => void;
}

export function EmployeeForm({
  open,
  onOpenChange,
  employee,
  onSuccess,
}: EmployeeFormProps) {
  const isEditing = !!employee;

  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    type: "PART_TIME",
    status: "PROBATION",
    salaryRate: "",
    salaryRatio: "1.0",
    mealAllowance: false,
    joinDate: new Date().toISOString().split("T")[0],
    zaloId: "",
  });

  useEffect(() => {
    if (employee) {
      setForm({
        name: employee.name,
        phone: employee.phone,
        email: employee.email || "",
        type: employee.type,
        status: employee.status,
        salaryRate: String(employee.salaryRate),
        salaryRatio: String(employee.salaryRatio),
        mealAllowance: employee.mealAllowance,
        joinDate: new Date(employee.joinDate).toISOString().split("T")[0],
        zaloId: employee.zaloId || "",
      });
    } else {
      setForm({
        name: "",
        phone: "",
        email: "",
        type: "PART_TIME",
        status: "PROBATION",
        salaryRate: "",
        salaryRatio: "1.0",
        mealAllowance: false,
        joinDate: new Date().toISOString().split("T")[0],
        zaloId: "",
      });
    }
  }, [employee, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.name || !form.phone || !form.salaryRate || !form.joinDate) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    setLoading(true);
    try {
      const url = isEditing
        ? `/api/employees/${employee.id}`
        : "/api/employees";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Có lỗi xảy ra");
      }

      toast.success(
        isEditing
          ? "Cập nhật nhân viên thành công"
          : "Thêm nhân viên thành công"
      );
      onSuccess();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>
            {isEditing ? "Sửa nhân viên" : "Thêm nhân viên mới"}
          </SheetTitle>
        </SheetHeader>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Basic info */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">
                Họ tên <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nguyễn Văn A"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">
                Số điện thoại <span className="text-red-500">*</span>
              </Label>
              <Input
                id="phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0901234567"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="email@example.com"
              />
            </div>
          </div>

          <Separator />

          {/* Classification */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-warm-900">Phân loại</h3>

            <div className="space-y-2">
              <Label>Loại nhân viên</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PART_TIME">Part-time</SelectItem>
                  <SelectItem value="FULL_TIME">Full-time</SelectItem>
                  <SelectItem value="MANAGER">Quản lý</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Trạng thái</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PROBATION">Thử việc</SelectItem>
                  <SelectItem value="OFFICIAL">Chính thức</SelectItem>
                  <SelectItem value="INACTIVE">Nghỉ việc</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* Salary */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-warm-900">
              Lương & chế độ
            </h3>

            <div className="space-y-2">
              <Label htmlFor="salaryRate">
                Lương/giờ (VND) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="salaryRate"
                type="number"
                value={form.salaryRate}
                onChange={(e) =>
                  setForm({ ...form, salaryRate: e.target.value })
                }
                placeholder="30000"
              />
            </div>

            <div className="space-y-2">
              <Label>Tỷ lệ hưởng</Label>
              <Select
                value={form.salaryRatio}
                onValueChange={(v) => setForm({ ...form, salaryRatio: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0.9">0.9 (Thử việc)</SelectItem>
                  <SelectItem value="1.0">1.0 (Chính thức)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="mealAllowance">Hỗ trợ ăn ca</Label>
              <Switch
                id="mealAllowance"
                checked={form.mealAllowance}
                onCheckedChange={(v) =>
                  setForm({ ...form, mealAllowance: v })
                }
              />
            </div>
          </div>

          <Separator />

          {/* Contact */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-warm-900">Liên lạc</h3>

            <div className="space-y-2">
              <Label htmlFor="zaloId">Zalo ID</Label>
              <Input
                id="zaloId"
                value={form.zaloId}
                onChange={(e) => setForm({ ...form, zaloId: e.target.value })}
                placeholder="Zalo ID"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="joinDate">
                Ngày vào làm <span className="text-red-500">*</span>
              </Label>
              <Input
                id="joinDate"
                type="date"
                value={form.joinDate}
                onChange={(e) =>
                  setForm({ ...form, joinDate: e.target.value })
                }
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Hủy
            </Button>
            <Button type="submit" className="flex-1" disabled={loading}>
              {loading ? "Đang lưu..." : "Lưu"}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
