"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { TypeBadge, StatusBadge } from "./employee-badge";
import { EmployeeForm } from "./employee-form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Loading } from "@/components/shared/loading";
import { formatCurrency } from "@/lib/constants";
import {
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

interface Employee {
  id: string;
  employeeCode: string;
  name: string;
  phone: string;
  email: string | null;
  type: string;
  status: string;
  salaryRate: number;
  salaryRatio: number;
  mealAllowance: boolean;
  joinDate: string;
  zaloId: string | null;
}

export function EmployeeTable() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const limit = 10;

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search) params.set("search", search);
    if (typeFilter !== "ALL") params.set("type", typeFilter);

    const res = await fetch(`/api/employees?${params}`);
    const data = await res.json();
    setEmployees(data.data || []);
    setTotal(data.total || 0);
    setLoading(false);
  }, [page, search, typeFilter]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/employees/${deleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Đã xóa nhân viên");
      setDeleteId(null);
      fetchEmployees();
    } catch {
      toast.error("Không thể xóa nhân viên");
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <PageHeader title="Quản lý nhân viên" description="Quản lý thông tin nhân viên của bạn.">
        <Button
          onClick={() => {
            setEditEmployee(null);
            setFormOpen(true);
          }}
          className="rounded-2xl px-5 h-10"
        >
          <Plus className="mr-2 h-4 w-4" />
          Thêm nhân viên
        </Button>
      </PageHeader>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-400" />
          <Input
            placeholder="Tìm theo tên, mã NV, SĐT..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-10 h-10 rounded-2xl bg-white border border-warm-300 focus:border-evergreen-400 focus:ring-2 focus:ring-evergreen-400/20 transition-all duration-200 focus:shadow-sm"
          />
        </div>
        <Select
          value={typeFilter}
          onValueChange={(v) => {
            setTypeFilter(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-[180px] h-10 rounded-2xl bg-white border border-warm-300">
            <SelectValue placeholder="Loại NV" />
          </SelectTrigger>
          <SelectContent className="rounded-2xl">
            <SelectItem value="ALL">Tất cả</SelectItem>
            <SelectItem value="PART_TIME">Part-time</SelectItem>
            <SelectItem value="FULL_TIME">Full-time</SelectItem>
            <SelectItem value="MANAGER">Quản lý</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-warm-200 bg-white shadow-card overflow-hidden">
        {loading ? (
          <Loading />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Mã NV</TableHead>
                <TableHead>Tên</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Lương/giờ</TableHead>
                <TableHead className="hidden md:table-cell">SĐT</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center py-12 text-warm-400"
                  >
                    Không tìm thấy nhân viên nào
                  </TableCell>
                </TableRow>
              ) : (
                employees.map((emp, index) => (
                  <TableRow key={emp.id}>
                    <TableCell className="text-warm-400 font-mono text-xs">
                      {(page - 1) * limit + index + 1}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center rounded-lg bg-warm-100 px-2 py-0.5 font-mono text-xs font-semibold text-warm-700">
                        {emp.employeeCode}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="text-xs font-bold bg-evergreen-100 text-evergreen-800">
                            {emp.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(-2)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-semibold text-warm-900">
                          {emp.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <TypeBadge type={emp.type} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={emp.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="font-mono font-bold text-warm-800">
                        {formatCurrency(emp.salaryRate)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-warm-500 font-mono text-xs">
                      {emp.phone}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl hover:bg-warm-100"
                          >
                            <MoreHorizontal className="h-4 w-4 text-warm-400" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          className="rounded-2xl border-warm-200 shadow-elevated"
                        >
                          <DropdownMenuItem
                            onClick={() => {
                              setEditEmployee(emp);
                              setFormOpen(true);
                            }}
                            className="rounded-xl"
                          >
                            <Pencil className="mr-2 h-4 w-4" />
                            Sửa
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeleteId(emp.id)}
                            className="text-red-600 rounded-xl"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Xóa
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-warm-100 bg-warm-50/50 px-5 py-3">
            <p className="text-sm text-warm-500">
              <span className="font-mono font-medium text-warm-700">
                {(page - 1) * limit + 1}-{Math.min(page * limit, total)}
              </span>
              {" "}/ {total} nhân viên
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
                className="h-8 w-8 rounded-xl border-warm-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm font-medium text-warm-600 px-3">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
                className="h-8 w-8 rounded-xl border-warm-200"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Form Sheet */}
      <EmployeeForm
        open={formOpen}
        onOpenChange={setFormOpen}
        employee={editEmployee}
        onSuccess={fetchEmployees}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
        title="Xóa nhân viên"
        description="Bạn có chắc muốn xóa nhân viên này? Hành động này không thể hoàn tác."
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
