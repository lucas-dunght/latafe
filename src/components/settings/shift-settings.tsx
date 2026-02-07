"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const DAY_OPTIONS = [
  { value: "MON", label: "Thứ 2" },
  { value: "TUE", label: "Thứ 3" },
  { value: "WED", label: "Thứ 4" },
  { value: "THU", label: "Thứ 5" },
  { value: "FRI", label: "Thứ 6" },
  { value: "SAT", label: "Thứ 7" },
  { value: "SUN", label: "Chủ nhật" },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function ShiftSettings({ settings, onChange }: { settings: any; onChange: (s: any) => void }) {
  const s = settings.shifts || {};

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const update = (path: string, value: any) => {
    const parts = path.split(".");
    const newShifts = JSON.parse(JSON.stringify(s));
    let obj = newShifts;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!obj[parts[i]]) obj[parts[i]] = {};
      obj = obj[parts[i]];
    }
    obj[parts[parts.length - 1]] = value;
    onChange({ ...settings, shifts: newShifts });
  };

  return (
    <div className="space-y-4">
      {[
        { key: "morning", label: "Ca Sáng" },
        { key: "afternoon", label: "Ca Chiều" },
        { key: "evening", label: "Ca Tối" },
      ].map((shift) => (
        <Card key={shift.key}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">{shift.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-xs">Bắt đầu</Label>
                <Input type="time" value={s[shift.key]?.start || ""} onChange={(e) => update(`${shift.key}.start`, e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Kết thúc</Label>
                <Input type="time" value={s[shift.key]?.end || ""} onChange={(e) => update(`${shift.key}.end`, e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Đăng ký</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Mở đăng ký</Label>
              <Select value={s.registration?.openDay || "FRI"} onValueChange={(v) => update("registration.openDay", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{DAY_OPTIONS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Deadline</Label>
              <Select value={s.registration?.deadlineDay || "SAT"} onValueChange={(v) => update("registration.deadlineDay", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{DAY_OPTIONS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Deadline lúc</Label>
              <Input type="time" value={s.registration?.deadlineTime || "18:00"} onChange={(e) => update("registration.deadlineTime", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Nhắc nhở lúc</Label>
              <Input type="time" value={s.registration?.remindTime || "12:00"} onChange={(e) => update("registration.remindTime", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Hỗ trợ ăn ca</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Mức hỗ trợ (VNĐ/bữa)</Label>
              <Input type="number" value={settings.meal?.allowanceAmount || 25000} onChange={(e) => onChange({ ...settings, meal: { ...settings.meal, allowanceAmount: parseInt(e.target.value) } })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Tối thiểu giờ/ngày</Label>
              <Input type="number" value={settings.meal?.minHours || 8} onChange={(e) => onChange({ ...settings, meal: { ...settings.meal, minHours: parseInt(e.target.value) } })} />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
