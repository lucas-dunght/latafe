"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";

interface Holiday {
  id: string;
  date: string;
  name: string;
  multiplier: number;
}

export function HolidayManager() {
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [formDate, setFormDate] = useState("");
  const [formName, setFormName] = useState("");
  const [formMultiplier, setFormMultiplier] = useState("3.0");
  const [saving, setSaving] = useState(false);

  const year = new Date().getFullYear();

  const fetchHolidays = useCallback(async () => {
    try {
      const res = await fetch(`/api/holidays?year=${year}`);
      const data = await res.json();
      setHolidays(data.holidays || []);
    } catch {
      // ignore
    }
  }, [year]);

  useEffect(() => {
    fetchHolidays();
  }, [fetchHolidays]);

  const resetForm = () => {
    setFormDate("");
    setFormName("");
    setFormMultiplier("3.0");
    setEditId(null);
    setShowForm(false);
  };

  const handleEdit = (h: Holiday) => {
    setEditId(h.id);
    setFormDate(new Date(h.date).toISOString().slice(0, 10));
    setFormName(h.name);
    setFormMultiplier(String(h.multiplier));
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!formDate || !formName) {
      toast.error("Nhập đầy đủ thông tin");
      return;
    }
    setSaving(true);
    try {
      const body = {
        date: formDate,
        name: formName,
        multiplier: parseFloat(formMultiplier),
      };
      const url = editId ? `/api/holidays/${editId}` : "/api/holidays";
      const method = editId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        toast.success(editId ? "Đã cập nhật" : "Đã thêm ngày lễ");
        resetForm();
        fetchHolidays();
      }
    } catch {
      toast.error("Lỗi");
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/holidays/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Đã xóa");
        fetchHolidays();
      }
    } catch {
      toast.error("Lỗi");
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-sm font-medium">
          Quản lý ngày lễ — Năm {year}
        </CardTitle>
        {!showForm && (
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Plus className="mr-1 h-4 w-4" />
            Thêm
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {showForm && (
          <div className="rounded-lg border p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Ngày</Label>
                <Input
                  type="date"
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                />
              </div>
              <div>
                <Label className="text-xs">Tên ngày lễ</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="VD: Tết Dương lịch"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">Hệ số lương</Label>
              <RadioGroup
                value={formMultiplier}
                onValueChange={setFormMultiplier}
                className="flex gap-4 mt-1"
              >
                <div className="flex items-center gap-1">
                  <RadioGroupItem value="2.0" id="m2" />
                  <Label htmlFor="m2" className="text-sm">
                    x 2.0
                  </Label>
                </div>
                <div className="flex items-center gap-1">
                  <RadioGroupItem value="3.0" id="m3" />
                  <Label htmlFor="m3" className="text-sm">
                    x 3.0
                  </Label>
                </div>
              </RadioGroup>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={resetForm}>
                <X className="mr-1 h-3 w-3" />
                Hủy
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? "Đang lưu..." : editId ? "Cập nhật" : "Thêm"}
              </Button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ngày</TableHead>
                <TableHead>Tên</TableHead>
                <TableHead className="text-center">Hệ số</TableHead>
                <TableHead className="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {holidays.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="text-center py-6 text-warm-500"
                  >
                    Chưa có ngày lễ
                  </TableCell>
                </TableRow>
              ) : (
                holidays.map((h) => {
                  const d = new Date(h.date);
                  const dateStr = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()}`;
                  return (
                    <TableRow key={h.id}>
                      <TableCell className="font-mono text-xs">
                        {dateStr}
                      </TableCell>
                      <TableCell>{h.name}</TableCell>
                      <TableCell className="text-center font-mono">
                        x {h.multiplier}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleEdit(h)}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-500"
                            onClick={() => handleDelete(h.id)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
