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
import {
  PayrollTable,
  type PayrollRow,
  type PayrollSummary,
} from "./payroll-table";
import { PayrollDetail } from "./payroll-detail";
import { PayrollExportButton } from "./payroll-export-button";
import { HolidayManager } from "./holiday-manager";
import { Calculator, Loader2, Brain } from "lucide-react";
import { toast } from "sonner";
import { AIPayrollReview } from "@/components/ai/ai-payroll-review";

export function PayrollView({ isBoss }: { isBoss: boolean }) {
  const now = new Date();
  const defaultMonth = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  ).toISOString();

  const [month, setMonth] = useState(defaultMonth);
  const [payrolls, setPayrolls] = useState<PayrollRow[]>([]);
  const [summary, setSummary] = useState<PayrollSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);

  // Detail sheet
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [aiReviewOpen, setAiReviewOpen] = useState(false);

  const fetchPayrolls = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/payroll?month=${month}`);
      const data = await res.json();
      setPayrolls(data.payrolls || []);
      setSummary(data.summary || null);
    } catch {
      // ignore
    }
    setLoading(false);
  }, [month]);

  useEffect(() => {
    fetchPayrolls();
  }, [fetchPayrolls]);

  const handleCalculate = async () => {
    setCalculating(true);
    try {
      const res = await fetch("/api/payroll/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(`Đã tính lương cho ${data.count} nhân viên`);
        fetchPayrolls();
      } else {
        toast.error(data.error || "Lỗi tính lương");
      }
    } catch {
      toast.error("Lỗi kết nối");
    }
    setCalculating(false);
  };

  const handleView = (payroll: PayrollRow) => {
    setDetailId(payroll.id);
    setDetailOpen(true);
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
      {isBoss ? (
        <Tabs defaultValue="payroll">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <TabsList>
              <TabsTrigger value="payroll">Bảng lương</TabsTrigger>
              <TabsTrigger value="holidays">Ngày lễ</TabsTrigger>
            </TabsList>

            <div className="flex items-center gap-2">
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

              <Button onClick={handleCalculate} disabled={calculating}>
                {calculating ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Calculator className="mr-2 h-4 w-4" />
                )}
                Tính lương
              </Button>

              <PayrollExportButton month={month} />

              <Button
                variant="outline"
                onClick={() => setAiReviewOpen(true)}
                className="border-evergreen-200 text-evergreen-700 hover:bg-evergreen-50"
              >
                <Brain className="mr-2 h-4 w-4" />
                AI Review
              </Button>
            </div>
          </div>

          <TabsContent value="payroll" className="mt-4">
            {loading ? (
              <div className="text-center py-12 text-warm-500">
                Đang tải...
              </div>
            ) : (
              <PayrollTable
                payrolls={payrolls}
                summary={summary}
                onView={handleView}
                isBoss={isBoss}
              />
            )}
          </TabsContent>

          <TabsContent value="holidays" className="mt-4">
            <HolidayManager />
          </TabsContent>
        </Tabs>
      ) : (
        /* NV view - no tabs, just their own payroll */
        <>
          <div className="flex items-center gap-2">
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
          </div>

          {loading ? (
            <div className="text-center py-12 text-warm-500">
              Đang tải...
            </div>
          ) : (
            <PayrollTable
              payrolls={payrolls}
              summary={summary}
              onView={handleView}
              isBoss={isBoss}
            />
          )}
        </>
      )}

      {/* Detail sheet */}
      <PayrollDetail
        open={detailOpen}
        onOpenChange={setDetailOpen}
        payrollId={detailId}
        isBoss={isBoss}
        onUpdated={fetchPayrolls}
      />

      {/* AI Payroll Review */}
      <AIPayrollReview
        month={month}
        open={aiReviewOpen}
        onOpenChange={setAiReviewOpen}
      />
    </div>
  );
}
