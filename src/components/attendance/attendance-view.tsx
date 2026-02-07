"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { AttendanceFilters } from "./attendance-filters";
import { AttendanceSummary } from "./attendance-summary";
import { AttendanceTable } from "./attendance-table";
import { ImportDialog } from "./import-dialog";
import { FolderUp } from "lucide-react";

interface Employee {
  id: string;
  name: string;
  employeeCode: string;
}

interface SummaryData {
  totalRecords: number;
  onTime: number;
  late: number;
  absent: number;
  byEmployee: {
    employeeId: string;
    employeeCode: string;
    name: string;
    totalShifts: number;
    totalHours: number;
    lateCount: number;
    absentCount: number;
    earlyBirdCount: number;
  }[];
}

export function AttendanceView({ isBoss }: { isBoss: boolean }) {
  const now = new Date();
  const defaultMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [month, setMonth] = useState(defaultMonth);
  const [employeeId, setEmployeeId] = useState("all");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [importOpen, setImportOpen] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [records, setRecords] = useState<any[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    pageSize: 20,
    totalPages: 0,
  });
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchEmployees = useCallback(async () => {
    if (!isBoss) return;
    try {
      const res = await fetch("/api/employees?limit=999");
      const data = await res.json();
      setEmployees(data.data || []);
    } catch {
      // ignore
    }
  }, [isBoss]);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ month, page: String(page) });
      if (employeeId !== "all") params.set("employeeId", employeeId);
      if (status !== "all") params.set("status", status);

      const res = await fetch(`/api/attendance?${params}`);
      const data = await res.json();
      setRecords(data.records || []);
      setPagination(
        data.pagination || { total: 0, page: 1, pageSize: 20, totalPages: 0 }
      );
    } catch {
      // ignore
    }
    setLoading(false);
  }, [month, employeeId, status, page]);

  const fetchSummary = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/attendance/summary?month=${month}`
      );
      const data = await res.json();
      setSummary(data);
    } catch {
      // ignore
    }
  }, [month]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  useEffect(() => {
    fetchRecords();
    fetchSummary();
  }, [fetchRecords, fetchSummary]);

  const handleMonthChange = (m: string) => {
    setMonth(m);
    setPage(1);
  };

  const handleEmployeeChange = (id: string) => {
    setEmployeeId(id);
    setPage(1);
  };

  const handleStatusChange = (s: string) => {
    setStatus(s);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Filters + Import button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <AttendanceFilters
          month={month}
          onMonthChange={handleMonthChange}
          employeeId={employeeId}
          onEmployeeChange={handleEmployeeChange}
          status={status}
          onStatusChange={handleStatusChange}
          employees={employees}
          showEmployeeFilter={isBoss}
        />

        {isBoss && (
          <Button onClick={() => setImportOpen(true)}>
            <FolderUp className="mr-2 h-4 w-4" />
            Import Excel
          </Button>
        )}
      </div>

      {/* Summary */}
      <AttendanceSummary
        summary={summary}
        byEmployee={isBoss ? summary?.byEmployee : undefined}
        loading={loading}
      />

      {/* Table */}
      <AttendanceTable
        records={records}
        pagination={pagination}
        onPageChange={setPage}
        showEmployee={isBoss}
      />

      {/* Import Dialog */}
      {isBoss && (
        <ImportDialog
          open={importOpen}
          onOpenChange={setImportOpen}
          month={month}
          onSuccess={() => {
            fetchRecords();
            fetchSummary();
          }}
        />
      )}
    </div>
  );
}
