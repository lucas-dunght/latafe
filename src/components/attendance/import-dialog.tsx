"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/shared/file-upload";
import { ImportPreview } from "./import-preview";
import { Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface ParsedRecord {
  employeeCode: string;
  employeeName: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
}

interface ImportResult {
  records: ParsedRecord[];
  format: string;
  warnings: string[];
  unmapped: { rowIndex: number; reason: string; raw: Record<string, unknown> }[];
  headers: string[];
  columnMapping: Record<string, number | null>;
  previewRows: Record<string, unknown>[];
  totalRecords: number;
}

interface ReconcileResult {
  saved: number;
  summary: { total: number; onTime: number; late: number; absent: number };
  discrepancies: { type: string; message: string }[];
}

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: string;
  onSuccess: () => void;
}

export function ImportDialog({
  open,
  onOpenChange,
  month,
  onSuccess,
}: ImportDialogProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [uploading, setUploading] = useState(false);
  const [reconciling, setReconciling] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [reconcileResult, setReconcileResult] =
    useState<ReconcileResult | null>(null);

  const handleFileSelect = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(
        `/api/attendance/import?month=${month}`,
        { method: "POST", body: formData }
      );
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Lỗi import");
        return;
      }

      setImportResult(data);
      setStep(2);
    } catch {
      toast.error("Lỗi kết nối");
    } finally {
      setUploading(false);
    }
  };

  const handleReconcile = async () => {
    if (!importResult) return;
    setReconciling(true);
    try {
      const res = await fetch("/api/attendance/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month,
          records: importResult.records,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Lỗi đối chiếu");
        return;
      }

      setReconcileResult(data);
      setStep(3);
      toast.success(`Đã lưu ${data.saved} bản ghi`);
    } catch {
      toast.error("Lỗi kết nối");
    } finally {
      setReconciling(false);
    }
  };

  const handleClose = () => {
    setStep(1);
    setImportResult(null);
    setReconcileResult(null);
    onOpenChange(false);
    if (reconcileResult) onSuccess();
  };

  const FORMAT_LABELS: Record<string, string> = {
    A: "Format A (1 dòng = 1 lần chấm)",
    B: "Format B (1 dòng = vào + ra)",
    C: "Format C (1 dòng = nhiều cặp vào/ra)",
    UNKNOWN: "Không nhận dạng được",
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === 1 && "Import dữ liệu chấm công"}
            {step === 2 && "Preview & Đối chiếu"}
            {step === 3 && "Kết quả đối chiếu"}
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Upload */}
        {step === 1 && (
          <div className="space-y-4">
            <FileUpload onFileSelect={handleFileSelect} disabled={uploading} />
            {uploading && (
              <div className="flex items-center justify-center gap-2 text-sm text-warm-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang đọc file...
              </div>
            )}
          </div>
        )}

        {/* Step 2: Preview */}
        {step === 2 && importResult && (
          <div className="space-y-4">
            <div className="rounded-lg bg-warm-50 p-3 text-sm">
              <p>
                Format:{" "}
                <span className="font-medium text-evergreen-700">
                  {FORMAT_LABELS[importResult.format]}
                </span>
              </p>
              <p>
                Tổng: <strong>{importResult.totalRecords}</strong> bản ghi
              </p>
            </div>

            <ImportPreview
              records={importResult.records}
              warnings={importResult.warnings}
              unmapped={importResult.unmapped}
            />

            <div className="flex justify-between">
              <Button
                variant="outline"
                onClick={() => {
                  setStep(1);
                  setImportResult(null);
                }}
              >
                Quay lại
              </Button>
              <Button onClick={handleReconcile} disabled={reconciling}>
                {reconciling ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang đối chiếu...
                  </>
                ) : (
                  "Đối chiếu & Lưu"
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Step 3: Results */}
        {step === 3 && reconcileResult && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg bg-evergreen-50 p-4">
              <CheckCircle2 className="h-6 w-6 text-evergreen-600" />
              <div>
                <p className="font-medium text-evergreen-800">
                  Đối chiếu hoàn tất
                </p>
                <p className="text-sm text-evergreen-700">
                  Đã lưu {reconcileResult.saved} bản ghi
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg bg-evergreen-50 p-3">
                <p className="text-lg font-bold text-evergreen-700">
                  {reconcileResult.summary.onTime}
                </p>
                <p className="text-xs text-evergreen-600">Đúng giờ</p>
              </div>
              <div className="rounded-lg bg-gold-50 p-3">
                <p className="text-lg font-bold text-gold-700">
                  {reconcileResult.summary.late}
                </p>
                <p className="text-xs text-gold-600">Đi muộn</p>
              </div>
              <div className="rounded-lg bg-red-50 p-3">
                <p className="text-lg font-bold text-red-700">
                  {reconcileResult.summary.absent}
                </p>
                <p className="text-xs text-red-600">Vắng mặt</p>
              </div>
            </div>

            {reconcileResult.discrepancies.length > 0 && (
              <div className="rounded-lg border border-gold-200 p-3">
                <p className="mb-2 text-sm font-medium text-gold-700">
                  Bất thường ({reconcileResult.discrepancies.length})
                </p>
                <ul className="space-y-1 max-h-40 overflow-y-auto">
                  {reconcileResult.discrepancies.map((d, i) => (
                    <li key={i} className="text-xs text-gold-600">
                      {d.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={handleClose}>Đóng</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
