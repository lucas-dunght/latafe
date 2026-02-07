"use client";

import { Search } from "lucide-react";
import { UserNav } from "./user-nav";
import { MobileNav } from "./mobile-nav";
import { NotificationBell } from "@/components/notifications/notification-bell";

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-warm-200 bg-white px-4 lg:px-8">
      <div className="flex items-center gap-4">
        <MobileNav />
        {/* Search bar — Donezo style */}
        <div className="hidden md:flex items-center gap-2 rounded-2xl bg-warm-100 px-4 py-2 w-[280px]">
          <Search className="h-4 w-4 text-warm-500" />
          <input
            type="text"
            placeholder="Tìm kiếm..."
            className="bg-transparent text-sm text-warm-800 placeholder:text-warm-500 outline-none w-full"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <NotificationBell />
        <div className="w-px h-6 bg-warm-200" />
        <UserNav />
      </div>
    </header>
  );
}
