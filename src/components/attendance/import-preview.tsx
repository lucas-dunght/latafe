"use client";

import { AlertTriangle, Info } from "lucide-react";

interface ParsedRecord {
  employeeCode: string;
  employeeName: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
}

interface ImportPreviewProps {
  records: ParsedRecord[];
  warnings: string[];
  unmapped: { rowIndex: number; reason: string; raw: Record<string, unknown> }[];
}

export function ImportPreview({
  records,
  warnings,
  unmapped,
}: ImportPreviewProps) {
  // Count unique employees
  const uniqueEmployees = new Set(records.map((r) => r.employeeCode)).size;
  // Count unique dates
  const uniqueDates = new Set(records.map((r) => r.date.slice(0, 10))).size;

  const previewRecords = records.slice(0, 10);

  return (
    <div className="space-y-3">
      <div className="flex gap-4 text-xs text-warm-500">
        <span>{records.length} bản ghi</span>
        <span>{uniqueEmployees} nhân viên</span>
        <span>{uniqueDates} ngày</span>
      </div>

      {/* Preview table */}
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-warm-50 text-left text-xs text-warm-500">
              <th className="p-2">Mã NV</th>
              <th className="p-2">Tên</th>
              <th className="p-2">Ngày</th>
              <th className="p-2">Vào</th>
              <th className="p-2">Ra</th>
            </tr>
          </thead>
          <tbody>
            {previewRecords.map((r, i) => {
              const d = new Date(r.date);
              const dateStr = `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}/${d.getFullYear()}`;
              return (
                <tr key={i} className="border-b last:border-0">
                  <td className="p-2 font-mono text-xs text-warm-400">
                    {r.employeeCode}
                  </td>
                  <td className="p-2">{r.employeeName}</td>
                  <td className="p-2">{dateStr}</td>
                  <td className="p-2 font-mono text-xs">
                    {r.clockIn || "—"}
                  </td>
                  <td className="p-2 font-mono text-xs">
                    {r.clockOut || (
                      <span className="text-gold-500">Thiếu</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {records.length > 10 && (
          <div className="border-t bg-warm-50 px-2 py-1.5 text-xs text-warm-400 text-center">
            ... và {records.length - 10} bản ghi khác
          </div>
        )}
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="rounded-lg border border-gold-200 bg-gold-50 p-3">
          <div className="flex items-center gap-2 mb-2 text-sm font-medium text-gold-700">
            <AlertTriangle className="h-4 w-4" />
            {warnings.length} cảnh báo
          </div>
          <ul className="space-y-1 max-h-32 overflow-y-auto">
            {warnings.map((w, i) => (
              <li key={i} className="text-xs text-gold-600">
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Unmapped rows */}
      {unmapped.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3">
          <div className="flex items-center gap-2 mb-2 text-sm font-medium text-red-700">
            <Info className="h-4 w-4" />
            {unmapped.length} dòng không xử lý được
          </div>
          <ul className="space-y-1 max-h-32 overflow-y-auto">
            {unmapped.slice(0, 10).map((u, i) => (
              <li key={i} className="text-xs text-red-600">
                Dòng {u.rowIndex}: {u.reason}
              </li>
            ))}
            {unmapped.length > 10 && (
              <li className="text-xs text-red-400">
                ... và {unmapped.length - 10} dòng khác
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
