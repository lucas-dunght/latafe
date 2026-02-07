"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot, CheckCircle, Eye, EyeOff, Key, Loader2, Lock, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AIConfig {
  hasKey: boolean;
  keyPreview: string;
  source: "db" | "env" | "none";
}

export function AccountSettings({
  email,
  role,
  aiConfig,
}: {
  email: string;
  role: string;
  aiConfig?: AIConfig;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  // AI key state
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [ai, setAi] = useState<AIConfig>(aiConfig || { hasKey: false, keyPreview: "", source: "none" });

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Mật khẩu phải ít nhất 6 ký tự");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passwordChange: {
            currentPassword,
            newPassword,
          },
        }),
      });
      if (res.ok) {
        toast.success("Đã đổi mật khẩu");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        const data = await res.json();
        toast.error(data.error || "Lỗi đổi mật khẩu");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setSaving(false);
  };

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) {
      toast.error("Vui lòng nhập API Key");
      return;
    }
    setSavingKey(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiConfig: { apiKey: apiKey.trim() } }),
      });
      if (res.ok) {
        toast.success("Đã lưu API Key — AI đã được kích hoạt");
        setAi({ hasKey: true, keyPreview: `sk-ant-...${apiKey.trim().slice(-6)}`, source: "db" });
        setApiKey("");
        setShowKey(false);
      } else {
        toast.error("Lỗi lưu API Key");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setSavingKey(false);
  };

  const handleRemoveApiKey = async () => {
    setSavingKey(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiConfig: { apiKey: "" } }),
      });
      if (res.ok) {
        toast.success("Đã xóa API Key");
        setAi({ hasKey: false, keyPreview: "", source: "none" });
        setApiKey("");
      } else {
        toast.error("Lỗi xóa API Key");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setSavingKey(false);
  };

  return (
    <div className="space-y-4">
      {/* AI API Key */}
      {role === "BOSS" && (
        <Card className="border-evergreen-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-2xl",
                  ai.hasKey
                    ? "bg-evergreen-100 text-evergreen-700"
                    : "bg-warm-100 text-warm-500"
                )}>
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <CardTitle className="text-sm">AI Trợ lý</CardTitle>
                  <CardDescription className="text-xs">
                    Kết nối Anthropic API để kích hoạt tính năng AI
                  </CardDescription>
                </div>
              </div>
              <div className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium",
                ai.hasKey
                  ? "bg-evergreen-100 text-evergreen-700"
                  : "bg-warm-100 text-warm-500"
              )}>
                {ai.hasKey ? (
                  <>
                    <CheckCircle className="h-3.5 w-3.5" />
                    Đã kích hoạt
                  </>
                ) : (
                  <>
                    <XCircle className="h-3.5 w-3.5" />
                    Chưa kích hoạt
                  </>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {ai.hasKey && (
              <div className="flex items-center justify-between rounded-2xl bg-warm-50 border border-warm-200 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-warm-500" />
                  <span className="text-sm font-mono text-warm-600">{ai.keyPreview}</span>
                  {ai.source === "env" && (
                    <span className="rounded-md bg-warm-200 px-1.5 py-0.5 text-[10px] font-medium text-warm-600">ENV</span>
                  )}
                </div>
                {ai.source === "db" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveApiKey}
                    disabled={savingKey}
                    className="h-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Xóa
                  </Button>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label className="text-xs text-warm-600">
                {ai.hasKey ? "Thay đổi API Key" : "Anthropic API Key"}
              </Label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    type={showKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-ant-api03-..."
                    className="pr-10 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-400 hover:text-warm-600"
                  >
                    {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button
                  onClick={handleSaveApiKey}
                  disabled={savingKey || !apiKey.trim()}
                  className="shrink-0"
                >
                  {savingKey ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Key className="mr-2 h-4 w-4" />
                  )}
                  Lưu
                </Button>
              </div>
              <p className="text-[11px] text-warm-400 leading-relaxed">
                Lấy API Key tại{" "}
                <span className="font-medium text-warm-500">console.anthropic.com</span>
                . Key được mã hóa và lưu trong database.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Change password */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Đổi mật khẩu</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div className="space-y-1">
              <Label className="text-xs">Mật khẩu hiện tại</Label>
              <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Mật khẩu mới</Label>
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Xác nhận mật khẩu mới</Label>
              <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </div>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Lock className="mr-2 h-4 w-4" />}
              Đổi mật khẩu
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Account info */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Thông tin tài khoản</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-warm-500">Email:</span>
            <span className="font-medium">{email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-warm-500">Vai trò:</span>
            <span className="font-medium">{role === "BOSS" ? "Boss" : "Nhân viên"}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
