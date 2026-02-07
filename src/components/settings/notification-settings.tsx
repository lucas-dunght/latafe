"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function NotificationSettings({ settings, onSaveNotifConfig }: { settings: any; onSaveNotifConfig: (config: any) => Promise<void> }) {
  const notif = settings.notifications || {};
  const [zaloOaId, setZaloOaId] = useState(notif.zalo?.oaId || "");
  const [zaloSecretKey, setZaloSecretKey] = useState("");
  const [zaloRefreshToken, setZaloRefreshToken] = useState("");
  const [emailProvider, setEmailProvider] = useState(notif.email?.provider || "resend");
  const [resendApiKey, setResendApiKey] = useState("");
  const [emailFrom, setEmailFrom] = useState(notif.email?.fromEmail || "");
  const [emailFromName, setEmailFromName] = useState(notif.email?.fromName || "Latafe");
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState("587");
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [smtpSecure, setSmtpSecure] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveNotifConfig({
        zaloOaId,
        zaloSecretKey: zaloSecretKey || "••••••••",
        zaloRefreshToken: zaloRefreshToken || "••••••••",
        emailProvider,
        resendApiKey: resendApiKey || "••••••••",
        emailFrom,
        emailFromName,
        smtpHost,
        smtpPort,
        smtpUser,
        smtpPass: smtpPass || "••••••••",
        smtpSecure: String(smtpSecure),
      });
      toast.success("Đã lưu cấu hình thông báo");
    } catch {
      toast.error("Lỗi lưu");
    }
    setSaving(false);
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/notifications/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "REGISTRATION_OPEN",
          employeeIds: [],
          data: { weekRange: "Test", deadline: "Test" },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Test: Gửi ${data.sent}/${data.total}`);
      } else {
        toast.error(data.error || "Lỗi test");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setTesting(false);
  };

  return (
    <div className="space-y-4">
      {/* Zalo OA */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Zalo OA</CardTitle>
            <Badge variant="outline" className={notif.zalo?.connected ? "bg-evergreen-50 text-evergreen-700" : "bg-red-50 text-red-700"}>
              {notif.zalo?.connected ? "Đã kết nối" : "Chưa kết nối"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs">OA ID</Label>
            <Input value={zaloOaId} onChange={(e) => setZaloOaId(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Secret Key</Label>
            <Input type="password" value={zaloSecretKey} onChange={(e) => setZaloSecretKey(e.target.value)} placeholder="••••••••" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Refresh Token</Label>
            <Input type="password" value={zaloRefreshToken} onChange={(e) => setZaloRefreshToken(e.target.value)} placeholder="••••••••" />
          </div>
        </CardContent>
      </Card>

      {/* Email */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Email</CardTitle>
            <Badge variant="outline" className={notif.email?.connected ? "bg-evergreen-50 text-evergreen-700" : "bg-red-50 text-red-700"}>
              {notif.email?.connected ? "Đã kết nối" : "Chưa kết nối"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label className="text-xs">Provider</Label>
            <RadioGroup value={emailProvider} onValueChange={setEmailProvider} className="flex gap-4 mt-1">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="resend" id="resend" />
                <Label htmlFor="resend" className="text-sm">Resend</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="smtp" id="smtp" />
                <Label htmlFor="smtp" className="text-sm">SMTP</Label>
              </div>
            </RadioGroup>
          </div>

          {emailProvider === "resend" ? (
            <div className="space-y-1">
              <Label className="text-xs">API Key</Label>
              <Input type="password" value={resendApiKey} onChange={(e) => setResendApiKey(e.target.value)} placeholder="re_..." />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Host</Label>
                  <Input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} placeholder="smtp.gmail.com" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Port</Label>
                  <Input value={smtpPort} onChange={(e) => setSmtpPort(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">User</Label>
                  <Input value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Password</Label>
                  <Input type="password" value={smtpPass} onChange={(e) => setSmtpPass(e.target.value)} placeholder="••••••••" />
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Switch checked={smtpSecure} onCheckedChange={setSmtpSecure} />
                <Label className="text-xs">SSL/TLS</Label>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">From Email</Label>
              <Input value={emailFrom} onChange={(e) => setEmailFrom(e.target.value)} placeholder="hr@example.com" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">From Name</Label>
              <Input value={emailFromName} onChange={(e) => setEmailFromName(e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-2">
        <Button onClick={handleSave} disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Lưu cấu hình
        </Button>
        <Button variant="outline" onClick={handleTest} disabled={testing}>
          {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
          Gửi test
        </Button>
      </div>
    </div>
  );
}
