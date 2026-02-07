"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function PenaltySettings({ settings, onChange }: { settings: any; onChange: (s: any) => void }) {
  const p = settings.penalties || {};
  const ex = settings.exemplary || {};

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Phạt đi muộn</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Số lần miễn phạt/tháng</Label>
              <Input type="number" min="0" value={p.graceCount ?? 1} onChange={(e) => onChange({ ...settings, penalties: { ...p, graceCount: parseInt(e.target.value) } })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Ngưỡng &quot;nhẹ&quot; (phút)</Label>
              <Input type="number" min="1" value={p.graceMinutes ?? 5} onChange={(e) => onChange({ ...settings, penalties: { ...p, graceMinutes: parseInt(e.target.value) } })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Phạt lần 2 (VNĐ)</Label>
              <Input type="number" step="10000" value={p.level2Amount ?? 50000} onChange={(e) => onChange({ ...settings, penalties: { ...p, level2Amount: parseInt(e.target.value) } })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Phạt lần 3+ (VNĐ)</Label>
              <Input type="number" step="10000" value={p.level3Amount ?? 100000} onChange={(e) => onChange({ ...settings, penalties: { ...p, level3Amount: parseInt(e.target.value) } })} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Gương mẫu</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Giờ gương mẫu</Label>
              <Input type="time" value={ex.earlyTime || "06:55"} onChange={(e) => onChange({ ...settings, exemplary: { ...ex, earlyTime: e.target.value } })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Top thưởng/tháng</Label>
              <Input type="number" min="1" value={ex.topRewardCount ?? 2} onChange={(e) => onChange({ ...settings, exemplary: { ...ex, topRewardCount: parseInt(e.target.value) } })} />
            </div>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Phần thưởng</Label>
            <Input value={ex.rewardDescription || ""} onChange={(e) => onChange({ ...settings, exemplary: { ...ex, rewardDescription: e.target.value } })} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
