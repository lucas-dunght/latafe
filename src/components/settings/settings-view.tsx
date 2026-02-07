"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GeneralSettings } from "./general-settings";
import { ShiftSettings } from "./shift-settings";
import { PenaltySettings } from "./penalty-settings";
import { NotificationSettings } from "./notification-settings";
import { AccountSettings } from "./account-settings";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

export function SettingsView({ email, role }: { email: string; role: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/settings");
        const data = await res.json();
        setSettings(data);
      } catch {
        // ignore
      }
      setLoading(false);
    }
    fetchSettings();
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          general: settings.general,
          shifts: settings.shifts,
          penalties: settings.penalties,
          exemplary: settings.exemplary,
          meal: settings.meal,
        }),
      });
      if (res.ok) {
        toast.success("Đã lưu cài đặt");
      } else {
        toast.error("Lỗi lưu");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setSaving(false);
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleSaveNotifConfig = async (config: any) => {
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notificationConfig: config }),
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-warm-400" />
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-12 text-warm-500">
        Lỗi tải cài đặt
      </div>
    );
  }

  return (
    <Tabs defaultValue="general">
      <TabsList className="flex-wrap">
        <TabsTrigger value="general">Chung</TabsTrigger>
        <TabsTrigger value="shifts">Ca làm</TabsTrigger>
        <TabsTrigger value="penalties">Phạt</TabsTrigger>
        <TabsTrigger value="notifications">Thông báo</TabsTrigger>
        <TabsTrigger value="account">Tài khoản</TabsTrigger>
      </TabsList>

      <TabsContent value="general" className="mt-4 max-w-2xl">
        <GeneralSettings settings={settings} onChange={setSettings} />
        <Button onClick={handleSave} disabled={saving} className="mt-4">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Lưu
        </Button>
      </TabsContent>

      <TabsContent value="shifts" className="mt-4 max-w-2xl">
        <ShiftSettings settings={settings} onChange={setSettings} />
        <Button onClick={handleSave} disabled={saving} className="mt-4">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Lưu
        </Button>
      </TabsContent>

      <TabsContent value="penalties" className="mt-4 max-w-2xl">
        <PenaltySettings settings={settings} onChange={setSettings} />
        <Button onClick={handleSave} disabled={saving} className="mt-4">
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          Lưu
        </Button>
      </TabsContent>

      <TabsContent value="notifications" className="mt-4 max-w-2xl">
        <NotificationSettings settings={settings} onSaveNotifConfig={handleSaveNotifConfig} />
      </TabsContent>

      <TabsContent value="account" className="mt-4 max-w-2xl">
        <AccountSettings email={email} role={role} aiConfig={settings.ai} />
      </TabsContent>
    </Tabs>
  );
}
