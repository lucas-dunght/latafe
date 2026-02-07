"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PenaltyTable } from "./penalty-table";
import { PenaltyFundCard } from "./penalty-fund-card";
import { ExemplaryLeaderboard } from "./exemplary-leaderboard";
import { PenaltyOverrideDialog } from "./penalty-override-dialog";
import { Calculator, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface PenaltyRecord {
  id: string;
  employeeId: string;
  lateCount: number;
  lateMinutes: number;
  penaltyAmount: number;
  notificationType: string;
  employee: { id: string; name: string; employeeCode: string };
  attendance: {
    id: string;
    date: string;
    clockIn: string;
    assignedShift: string;
    lateMinutes: number;
  } | null;
}

interface PenaltySummary {
  totalLate: number;
  totalReminders: number;
  totalPenalized: number;
  totalAmount: number;
  byEmployee: {
    employeeId: string;
    name: string;
    lateCount: number;
    totalPenalty: number;
    status: string;
  }[];
}

export function PenaltiesView({ isBoss }: { isBoss: boolean }) {
  const now = new Date();
  const defaultMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  ).toISOString();

  const [month, setMonth] = useState(defaultMonth);
  const [penalties, setPenalties] = useState<PenaltyRecord[]>([]);
  const [summary, setSummary] = useState<PenaltySummary | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [loading, setLoading] = useState(false);

  // Override dialog
  const [editPenalty, setEditPenalty] = useState<PenaltyRecord | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const fetchPenalties = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/penalties?month=${month}`);
      const data = await res.json();
      setPenalties(data.penalties || []);
      setSummary(data.summary || null);
    } catch {
      // ignore
    }
    setLoading(false);
  }, [month]);

  useEffect(() => {
    fetchPenalties();
  }, [fetchPenalties]);

  const handleCalculate = async () => {
    setCalculating(true);
    try {
      const res = await fetch("/api/penalties/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(
          `Đã tính: ${data.penalties} vi phạm, ${data.exemplaryPoints} điểm gương mẫu`
        );
        fetchPenalties();
      } else {
        toast.error(data.error || "Lỗi tính phạt");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setCalculating(false);
  };

  const handleEdit = (penalty: PenaltyRecord) => {
    setEditPenalty(penalty);
    setEditOpen(true);
  };

  // Generate month options
  const months: { value: string; label: string }[] = [];
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      value: d.toISOString(),
      label: `Tháng ${d.getMonth() + 1}/${d.getFullYear()}`,
    });
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Select value={month} onValueChange={setMonth}>
          <SelectTrigger className="w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {months.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {isBoss && (
          <Button onClick={handleCalculate} disabled={calculating}>
            {calculating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Calculator className="mr-2 h-4 w-4" />
            )}
            Tính phạt tháng
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="violations">
        <TabsList>
          <TabsTrigger value="violations">Vi phạm</TabsTrigger>
          {isBoss && <TabsTrigger value="fund">Quỹ phạt</TabsTrigger>}
          <TabsTrigger value="exemplary">Gương mẫu</TabsTrigger>
        </TabsList>

        <TabsContent value="violations" className="mt-4">
          {loading ? (
            <div className="text-center py-12 text-warm-500">
              Đang tải...
            </div>
          ) : (
            <PenaltyTable
              penalties={penalties}
              summary={summary}
              onEdit={handleEdit}
              isBoss={isBoss}
            />
          )}
        </TabsContent>

        {isBoss && (
          <TabsContent value="fund" className="mt-4">
            <PenaltyFundCard month={month} />
          </TabsContent>
        )}

        <TabsContent value="exemplary" className="mt-4">
          <ExemplaryLeaderboard month={month} />
        </TabsContent>
      </Tabs>

      {/* Override dialog */}
      <PenaltyOverrideDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        penalty={editPenalty}
        onSuccess={fetchPenalties}
      />
    </div>
  );
}
