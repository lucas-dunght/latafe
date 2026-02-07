"use client";

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatWeekRange } from "@/lib/week-utils";
import { addWeeks } from "date-fns";

interface WeekNavigationProps {
  weekStart: Date;
  onWeekChange: (newWeekStart: Date) => void;
}

export function WeekNavigation({
  weekStart,
  onWeekChange,
}: WeekNavigationProps) {
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="outline"
        size="icon"
        onClick={() => onWeekChange(addWeeks(weekStart, -1))}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="text-sm font-medium min-w-[180px] text-center">
        {formatWeekRange(weekStart)}
      </span>
      <Button
        variant="outline"
        size="icon"
        onClick={() => onWeekChange(addWeeks(weekStart, 1))}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}
