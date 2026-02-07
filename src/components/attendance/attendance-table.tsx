"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  clockIn: string;
  clockOut: string;
  assignedShift: string;
  shiftStart: string;
  shiftEnd: string;
  actualHours: number;
  isLate: boolean;
  lateMinutes: number;
  isEarlyBird: boolean;
  status: string;
  employee: {
    id: string;
    name: string;
    employeeCode: string;
    type: string;
  };
}

interface Pagination {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface AttendanceTableProps {
  records: AttendanceRecord[];
  pagination: Pagination;
  onPageChange: (page: number) => void;
  showEmployee?: boolean;
}

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Sáng",
  AFTERNOON: "Chiều",
  EVENING: "Tối",
};

function StatusBadge({ status, isEarlyBird }: { status: string; isEarlyBird: boolean }) {
  if (isEarlyBird) {
    return (
      <Badge variant="outline" className="bg-evergreen-50 text-evergreen-700 border-evergreen-200 inline-flex items-center gap-1">
        <Star className="h-3 w-3 fill-gold-400 text-gold-400" /> Gương mẫu
      </Badge>
    );
  }
  switch (status) {
    case "NORMAL":
      return (
        <Badge variant="outline" className="bg-evergreen-50 text-evergreen-700 border-evergreen-200">
          Đúng giờ
        </Badge>
      );
    case "LATE":
      return (
        <Badge variant="outline" className="bg-gold-50 text-gold-700 border-gold-200">
          Đi muộn
        </Badge>
      );
    case "ABSENT":
      return (
        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
          Vắng
        </Badge>
      );
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

export function AttendanceTable({
  records,
  pagination,
  onPageChange,
  showEmployee = true,
}: AttendanceTableProps) {
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-2xl border border-warm-200 bg-white shadow-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">#</TableHead>
              {showEmployee && (
                <>
                  <TableHead>Mã NV</TableHead>
                  <TableHead>Tên</TableHead>
                </>
              )}
              <TableHead>Ngày</TableHead>
              <TableHead>Ca</TableHead>
              <TableHead>Chấm vào</TableHead>
              <TableHead>Chấm ra</TableHead>
              <TableHead className="text-right">Giờ TT</TableHead>
              <TableHead>TT</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={showEmployee ? 9 : 7}
                  className="text-center py-8 text-warm-500"
                >
                  Chưa có dữ liệu chấm công
                </TableCell>
              </TableRow>
            ) : (
              records.map((r, idx) => {
                const date = new Date(r.date);
                const dateStr = `${date.getDate().toString().padStart(2, "0")}/${(date.getMonth() + 1).toString().padStart(2, "0")}`;
                const rowNum =
                  (pagination.page - 1) * pagination.pageSize + idx + 1;

                return (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs text-warm-400">
                      {rowNum}
                    </TableCell>
                    {showEmployee && (
                      <>
                        <TableCell className="font-mono text-xs text-warm-400">
                          {r.employee.employeeCode}
                        </TableCell>
                        <TableCell className="font-medium">
                          {r.employee.name}
                        </TableCell>
                      </>
                    )}
                    <TableCell>{dateStr}</TableCell>
                    <TableCell>{SHIFT_LABELS[r.assignedShift]}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {r.status === "ABSENT" ? "—" : r.clockIn}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {r.status === "ABSENT" ? "—" : r.clockOut}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {r.actualHours.toFixed(1)}h
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={r.status}
                        isEarlyBird={r.isEarlyBird}
                      />
                      {r.isLate && r.lateMinutes > 0 && (
                        <span className="ml-1 text-[10px] text-gold-600">
                          +{r.lateMinutes}p
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-warm-500">
          <span>
            Hiển thị{" "}
            {(pagination.page - 1) * pagination.pageSize + 1}-
            {Math.min(
              pagination.page * pagination.pageSize,
              pagination.total
            )}{" "}
            của {pagination.total}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2">
              {pagination.page}/{pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
