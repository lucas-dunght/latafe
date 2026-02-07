"use client";

import { Badge } from "@/components/ui/badge";
import { Clock, Lock, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  getRegistrationDeadline,
  isRegistrationOpen,
  isDeadlinePassed,
} from "@/lib/week-utils";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { useEffect, useState } from "react";

interface RegistrationStatusProps {
  weekStart: Date;
  isLocked: boolean;
  isSubmitted: boolean;
}

export function RegistrationStatus({
  weekStart,
  isLocked,
  isSubmitted,
}: RegistrationStatusProps) {
  const deadline = getRegistrationDeadline(weekStart);
  const open = isRegistrationOpen(weekStart);
  const expired = isDeadlinePassed(weekStart);
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    function updateCountdown() {
      const now = new Date();
      const diff = deadline.getTime() - now.getTime();
      if (diff <= 0) {
        setTimeLeft("Hết hạn");
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor(
        (diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const parts = [];
      if (days > 0) parts.push(`${days} ngày`);
      if (hours > 0) parts.push(`${hours} giờ`);
      if (mins > 0) parts.push(`${mins} phút`);
      setTimeLeft(parts.join(" ") || "< 1 phút");
    }
    updateCountdown();
    const timer = setInterval(updateCountdown, 60000);
    return () => clearInterval(timer);
  }, [deadline]);

  const deadlineStr = format(deadline, "HH:mm EEEE, dd/MM/yyyy", {
    locale: vi,
  });

  if (isLocked) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-warm-50 border border-warm-200 p-3">
        <Lock className="h-4 w-4 text-warm-500" />
        <span className="text-sm text-warm-600">
          Đăng ký đã khóa
        </span>
      </div>
    );
  }

  if (expired) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 p-3">
        <AlertCircle className="h-4 w-4 text-red-500" />
        <span className="text-sm text-red-600">
          Hết hạn đăng ký (deadline: {deadlineStr})
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg bg-evergreen-50 border border-evergreen-200 p-3">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-evergreen-600" />
        <span className="text-sm text-evergreen-700">
          Hạn đăng ký: {deadlineStr}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="bg-evergreen-100 text-evergreen-700 border-evergreen-300">
          Còn {timeLeft}
        </Badge>
        {isSubmitted && (
          <Badge variant="outline" className="bg-evergreen-100 text-evergreen-800 border-evergreen-300">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Đã gửi
          </Badge>
        )}
      </div>
    </div>
  );
}
