"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Employee {
  id: string;
  name: string;
  employeeCode: string;
}

interface AttendanceFiltersProps {
  month: string;
  onMonthChange: (month: string) => void;
  employeeId: string;
  onEmployeeChange: (id: string) => void;
  status: string;
  onStatusChange: (status: string) => void;
  employees: Employee[];
  showEmployeeFilter?: boolean;
}

export function AttendanceFilters({
  month,
  onMonthChange,
  employeeId,
  onEmployeeChange,
  status,
  onStatusChange,
  employees,
  showEmployeeFilter = true,
}: AttendanceFiltersProps) {
  // Generate month options (current + last 11 months)
  const months: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      value: d.toISOString(),
      label: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`,
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select value={month} onValueChange={onMonthChange}>
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Chọn tháng" />
        </SelectTrigger>
        <SelectContent>
          {months.map((m) => (
            <SelectItem key={m.value} value={m.value}>
              {m.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {showEmployeeFilter && (
        <Select value={employeeId} onValueChange={onEmployeeChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Tất cả NV" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả NV</SelectItem>
            {employees.map((e) => (
              <SelectItem key={e.id} value={e.id}>
                {e.employeeCode} - {e.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select value={status} onValueChange={onStatusChange}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Trạng thái" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tất cả</SelectItem>
          <SelectItem value="NORMAL">Đúng giờ</SelectItem>
          <SelectItem value="LATE">Đi muộn</SelectItem>
          <SelectItem value="ABSENT">Vắng mặt</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
