"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function GeneralSettings({ settings, onChange }: { settings: any; onChange: (s: any) => void }) {
  const g = settings.general || {};

  const update = (key: string, value: string | number) => {
    onChange({ ...settings, general: { ...g, [key]: value } });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Label>Tên quán/cửa hàng</Label>
        <Input value={g.shopName || ""} onChange={(e) => update("shopName", e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label>Địa chỉ</Label>
        <Input value={g.address || ""} onChange={(e) => update("address", e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label>Số điện thoại</Label>
        <Input value={g.phone || ""} onChange={(e) => update("phone", e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label>App URL (cho link trong thông báo)</Label>
        <Input value={g.appUrl || ""} onChange={(e) => update("appUrl", e.target.value)} placeholder="https://..." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Số NV tối thiểu/ca</Label>
          <Input type="number" min="1" value={g.employeesPerShift || 2} onChange={(e) => update("employeesPerShift", parseInt(e.target.value))} />
        </div>
        <div className="space-y-1">
          <Label>Ngày nghỉ tối thiểu/tuần</Label>
          <Input type="number" min="0" value={g.minDaysOff || 1} onChange={(e) => update("minDaysOff", parseInt(e.target.value))} />
        </div>
      </div>
    </div>
  );
}
