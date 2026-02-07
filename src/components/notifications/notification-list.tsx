"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { NotificationItem } from "./notification-item";
import { NotificationPreferences } from "./notification-preferences";
import {
  Bell,
  BellOff,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Loader2,
  Mail,
  MailWarning,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  status: string;
  channel: string;
  createdAt: string;
  employee: { name: string; employeeCode: string };
}

const TABS = [
  { key: "all", label: "Tất cả", icon: Inbox },
  { key: "unread", label: "Chưa đọc", icon: Mail },
  { key: "sent", label: "Đã gửi", icon: Send },
  { key: "failed", label: "Lỗi", icon: MailWarning },
];

export function NotificationList() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);
  const [tab, setTab] = useState("all");

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      let url = `/api/notifications?page=${page}&pageSize=10`;
      if (tab === "sent") url += "&status=SENT";
      else if (tab === "failed") url += "&status=FAILED";

      const res = await fetch(url);
      const data = await res.json();
      setNotifications(data.notifications || []);
      setTotal(data.pagination?.total || 0);
      setTotalPages(data.pagination?.totalPages || 1);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // ignore
    }
    setLoading(false);
  }, [page, tab]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkAllRead = async () => {
    const ids = notifications.map((n) => n.id);
    if (ids.length === 0) return;
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-evergreen-700 via-evergreen-600 to-evergreen-800 p-4 text-white shadow-lg transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01]">
          <Bell className="absolute -bottom-2 -right-2 h-16 w-16 text-white/10 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
          <p className="text-xs font-medium text-white/70">Tổng thông báo</p>
          <p className="text-2xl font-bold mt-1">{total}</p>
        </div>
        <div className="group relative overflow-hidden rounded-2xl bg-white border border-warm-200 p-4 shadow-card transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01]">
          <Mail className="absolute -bottom-2 -right-2 h-16 w-16 text-blue-100 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
          <p className="text-xs font-medium text-warm-500">Chưa đọc</p>
          <p className="text-2xl font-bold text-warm-900 mt-1">{unreadCount}</p>
        </div>
        <div className="group relative overflow-hidden rounded-2xl bg-white border border-warm-200 p-4 shadow-card transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01]">
          <Send className="absolute -bottom-2 -right-2 h-16 w-16 text-evergreen-100 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
          <p className="text-xs font-medium text-warm-500">Đã gửi</p>
          <p className="text-2xl font-bold text-warm-900 mt-1">
            {notifications.filter((n) => n.status === "SENT").length}
          </p>
        </div>
        <div className="group relative overflow-hidden rounded-2xl bg-white border border-warm-200 p-4 shadow-card transition-all duration-300 hover:shadow-card-hover hover:scale-[1.01]">
          <MailWarning className="absolute -bottom-2 -right-2 h-16 w-16 text-red-100 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6" />
          <p className="text-xs font-medium text-warm-500">Lỗi</p>
          <p className="text-2xl font-bold text-warm-900 mt-1">
            {notifications.filter((n) => n.status === "FAILED").length}
          </p>
        </div>
      </div>

      {/* Tabs + actions */}
      <div className="rounded-2xl border border-warm-200 bg-white shadow-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-warm-100 px-5 py-3">
          <div className="flex items-center gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const isActive = tab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => { setTab(t.key); setPage(1); }}
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-evergreen-50 text-evergreen-700 shadow-sm"
                      : "text-warm-500 hover:bg-warm-50 hover:text-warm-700"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t.label}</span>
                  {t.key === "unread" && unreadCount > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-evergreen-600 px-1.5 text-[10px] font-bold text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              className="gap-1.5 rounded-xl text-xs"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Đánh dấu đã đọc
            </Button>
          )}
        </div>

        {/* Content */}
        <div className="min-h-[300px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-evergreen-400" />
              <p className="mt-3 text-sm text-warm-400">Đang tải...</p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4">
              <div className="relative mb-5">
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-warm-100 to-warm-50">
                  <BellOff className="h-9 w-9 text-warm-300" />
                </div>
                <div className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-warm-200 ring-4 ring-white">
                  <span className="text-[11px] font-bold text-warm-500">0</span>
                </div>
              </div>
              <p className="text-base font-semibold text-warm-700">Không có thông báo</p>
              <p className="mt-1 text-sm text-warm-400 max-w-xs text-center">
                Các thông báo mới sẽ hiển thị tại đây khi có hoạt động
              </p>
            </div>
          ) : (
            <div className="divide-y divide-warm-100">
              {notifications.map((n) => (
                <div key={n.id} className="px-5 py-3 transition-colors hover:bg-warm-50/50">
                  <NotificationItem notification={n} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-warm-100 px-5 py-3">
            <span className="text-xs text-warm-400">
              Trang {page}/{totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-xl"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-xl"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Preferences */}
      <NotificationPreferences />
    </div>
  );
}
