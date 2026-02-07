"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { NotificationItem } from "./notification-item";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  status: string;
  createdAt: string;
  employee: { name: string; employeeCode: string };
}

export function NotificationBell() {
  const [unread, setUnread] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);

  const fetchCount = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/count");
      const data = await res.json();
      setUnread(data.unread || 0);
    } catch {
      // ignore
    }
  }, []);

  const fetchRecent = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?pageSize=5");
      const data = await res.json();
      setNotifications(data.notifications || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchCount();
    const interval = setInterval(fetchCount, 30000);
    return () => clearInterval(interval);
  }, [fetchCount]);

  useEffect(() => {
    if (open) {
      fetchRecent();
    }
  }, [open, fetchRecent]);

  const handleMarkRead = async () => {
    const ids = notifications.map((n) => n.id);
    if (ids.length === 0) return;
    try {
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      setUnread(0);
    } catch {
      // ignore
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button className="icon-hover-bounce relative flex h-10 w-10 items-center justify-center rounded-2xl border border-warm-200 hover:bg-warm-100 transition-all duration-200 active:scale-95">
          <Bell className="h-[18px] w-[18px] text-warm-600" />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-evergreen-600 text-[10px] font-bold text-white animate-pulse-gold">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[380px] p-0 rounded-2xl shadow-elevated border-warm-200" align="end">
        <div className="flex items-center justify-between border-b border-warm-200 px-4 py-3">
          <span className="overline">Thông báo</span>
          {unread > 0 && (
            <button
              className="text-xs font-medium text-evergreen-700 hover:underline"
              onClick={handleMarkRead}
            >
              Đánh dấu đã đọc
            </button>
          )}
        </div>
        <div className="max-h-[320px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <Bell className="mx-auto h-8 w-8 text-warm-400 mb-2" />
              <p className="text-sm text-warm-500">Không có thông báo</p>
            </div>
          ) : (
            notifications.map((n) => (
              <NotificationItem key={n.id} notification={n} compact />
            ))
          )}
        </div>
        <div className="border-t border-warm-200 px-4 py-2.5 text-center">
          <Link
            href="/notifications"
            className="text-xs font-semibold text-evergreen-700 hover:text-evergreen-800 hover:underline"
            onClick={() => setOpen(false)}
          >
            Xem tất cả &rarr;
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
