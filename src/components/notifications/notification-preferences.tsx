"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Loader2,
  Save,
  Settings2,
  MessageSquare,
  Mail,
  CalendarPlus,
  AlarmClock,
  CalendarCheck,
  MessageCircle,
  AlertTriangle,
  ShieldAlert,
  BarChart3,
  Wallet,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Preferences {
  channels: { zalo: boolean; email: boolean };
  types: Record<string, boolean>;
}

const TYPE_CONFIG: { key: string; label: string; icon: LucideIcon; color: string }[] = [
  { key: "REGISTRATION_OPEN", label: "Đăng ký lịch", icon: CalendarPlus, color: "text-blue-500" },
  { key: "REGISTRATION_REMIND", label: "Nhắc đăng ký", icon: AlarmClock, color: "text-amber-500" },
  { key: "SCHEDULE_APPROVED", label: "Lịch đã duyệt", icon: CalendarCheck, color: "text-evergreen-500" },
  { key: "LATE_REMINDER", label: "Đi muộn", icon: MessageCircle, color: "text-amber-500" },
  { key: "LATE_WARNING", label: "Cảnh báo muộn", icon: AlertTriangle, color: "text-orange-500" },
  { key: "LATE_PENALTY", label: "Phạt muộn", icon: ShieldAlert, color: "text-red-500" },
  { key: "MONTHLY_SUMMARY", label: "Tổng kết tháng", icon: BarChart3, color: "text-blue-500" },
  { key: "PAYROLL_CONFIRMED", label: "Lương xác nhận", icon: Wallet, color: "text-evergreen-500" },
  { key: "EXEMPLARY_AWARD", label: "Gương mẫu", icon: Trophy, color: "text-gold-500" },
];

const CHANNELS = [
  { key: "zalo" as const, label: "Zalo", icon: MessageSquare, desc: "Thông báo qua Zalo OA" },
  { key: "email" as const, label: "Email", icon: Mail, desc: "Thông báo qua email" },
];

export function NotificationPreferences() {
  const [pref, setPref] = useState<Preferences | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetch_() {
      try {
        const res = await fetch("/api/notifications/preferences");
        const data = await res.json();
        setPref(data);
      } catch {
        // ignore
      }
    }
    fetch_();
  }, []);

  const handleSave = async () => {
    if (!pref) return;
    setSaving(true);
    try {
      const res = await fetch("/api/notifications/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pref),
      });
      if (res.ok) {
        toast.success("Đã lưu tùy chỉnh thông báo");
      } else {
        toast.error("Lỗi lưu");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setSaving(false);
  };

  if (!pref) return null;

  return (
    <div className="rounded-2xl border border-warm-200 bg-white shadow-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-warm-100 px-5 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-warm-100">
          <Settings2 className="h-4.5 w-4.5 text-warm-600" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-warm-900">Tùy chỉnh thông báo</h3>
          <p className="text-xs text-warm-400">Cấu hình kênh nhận và loại thông báo</p>
        </div>
      </div>

      <div className="p-5 space-y-6">
        {/* Channels */}
        <div>
          <p className="overline mb-3">Kênh nhận</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CHANNELS.map((ch) => {
              const Icon = ch.icon;
              const checked = pref.channels[ch.key];
              return (
                <label
                  key={ch.key}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-3.5 cursor-pointer transition-all duration-200",
                    checked
                      ? "border-evergreen-300 bg-evergreen-50/50 shadow-sm"
                      : "border-warm-200 hover:border-warm-300 hover:bg-warm-50"
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(c) =>
                      setPref({
                        ...pref,
                        channels: { ...pref.channels, [ch.key]: c === true },
                      })
                    }
                  />
                  <div className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    checked ? "bg-evergreen-100" : "bg-warm-100"
                  )}>
                    <Icon className={cn("h-4.5 w-4.5", checked ? "text-evergreen-600" : "text-warm-400")} />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-warm-900">{ch.label}</p>
                    <p className="text-[11px] text-warm-400">{ch.desc}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Types */}
        <div>
          <p className="overline mb-3">Loại thông báo</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {TYPE_CONFIG.map((t) => {
              const Icon = t.icon;
              const checked = pref.types[t.key] !== false;
              return (
                <label
                  key={t.key}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 cursor-pointer transition-all duration-200",
                    checked
                      ? "border-evergreen-200 bg-evergreen-50/30"
                      : "border-warm-200 hover:border-warm-300 hover:bg-warm-50"
                  )}
                >
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(c) =>
                      setPref({
                        ...pref,
                        types: { ...pref.types, [t.key]: c === true },
                      })
                    }
                  />
                  <Icon className={cn("h-4 w-4 shrink-0", checked ? t.color : "text-warm-300")} />
                  <span className={cn("text-sm", checked ? "text-warm-800 font-medium" : "text-warm-400")}>
                    {t.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Save */}
        <div className="flex justify-end pt-2">
          <Button
            onClick={handleSave}
            disabled={saving}
            size="sm"
            className="gap-2 rounded-xl px-5"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Lưu cài đặt
          </Button>
        </div>
      </div>
    </div>
  );
}
