export const APP_NAME = "Latafe";
export const APP_DESCRIPTION = "Latafe — Quản trị Nhân sự";

export const EMPLOYEE_TYPE_LABELS: Record<string, string> = {
  PART_TIME: "Part-time",
  FULL_TIME: "Full-time",
  MANAGER: "Quản lý",
};

export const EMPLOYEE_STATUS_LABELS: Record<string, string> = {
  PROBATION: "Thử việc",
  OFFICIAL: "Chính thức",
  INACTIVE: "Nghỉ việc",
};

export const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Sáng (07:00 - 12:00)",
  AFTERNOON: "Chiều (12:00 - 17:00)",
  EVENING: "Tối (17:00 - 22:00)",
};

export const DAY_LABELS: Record<string, string> = {
  MON: "Thứ 2",
  TUE: "Thứ 3",
  WED: "Thứ 4",
  THU: "Thứ 5",
  FRI: "Thứ 6",
  SAT: "Thứ 7",
  SUN: "Chủ nhật",
};

export const NAV_ITEMS = [
  { href: "/", label: "Tổng quan", icon: "LayoutDashboard" },
  { href: "/employees", label: "Nhân viên", icon: "Users" },
  { href: "/registration", label: "Đăng ký lịch", icon: "CalendarPlus" },
  { href: "/schedule", label: "Xếp lịch", icon: "CalendarDays" },
  { href: "/attendance", label: "Chấm công", icon: "Clock" },
  { href: "/penalties", label: "Vi phạm", icon: "AlertTriangle" },
  { href: "/payroll", label: "Lương", icon: "Wallet" },
  { href: "/reports", label: "Báo cáo", icon: "BarChart3" },
  { href: "/notifications", label: "Thông báo", icon: "Bell" },
  { href: "/ai", label: "AI Trợ lý", icon: "Brain" },
];

export const SETTINGS_NAV = {
  href: "/settings",
  label: "Cài đặt",
  icon: "Settings",
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount);
}

export function formatCurrencyFull(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);
}
