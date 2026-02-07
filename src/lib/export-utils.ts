import * as XLSX from "xlsx";

interface ExportColumn {
  header: string;
  key: string;
  width?: number;
}

/**
 * Create an Excel workbook with formatted sheets
 */
export function createWorkbook(): XLSX.WorkBook {
  return XLSX.utils.book_new();
}

/**
 * Add a sheet with data to workbook
 */
export function addSheet(
  wb: XLSX.WorkBook,
  sheetName: string,
  columns: ExportColumn[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  rows: Record<string, any>[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  totalRow?: Record<string, any>
) {
  const headers = columns.map((c) => c.header);
  const data = rows.map((row) => columns.map((c) => row[c.key] ?? ""));

  const sheetData = [headers, ...data];
  if (totalRow) {
    sheetData.push(columns.map((c) => totalRow[c.key] ?? ""));
  }

  const ws = XLSX.utils.aoa_to_sheet(sheetData);

  // Set column widths
  ws["!cols"] = columns.map((c) => ({ wch: c.width || 14 }));

  XLSX.utils.book_append_sheet(wb, ws, sheetName);
}

/**
 * Convert workbook to Buffer for API response
 */
export function workbookToBuffer(wb: XLSX.WorkBook): Buffer {
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return Buffer.from(buf);
}

/**
 * Export attendance report
 */
export function buildAttendanceReport(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  summary: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  details: any[]
): Buffer {
  const wb = createWorkbook();

  // Sheet 1: Summary
  addSheet(
    wb,
    "Tổng hợp",
    [
      { header: "Mã NV", key: "employeeCode", width: 10 },
      { header: "Tên", key: "name", width: 20 },
      { header: "Tổng buổi", key: "totalShifts", width: 10 },
      { header: "Tổng giờ", key: "totalHours", width: 10 },
      { header: "Đi muộn", key: "lateCount", width: 10 },
      { header: "Vắng", key: "absentCount", width: 8 },
      { header: "Gương mẫu", key: "earlyBirdCount", width: 10 },
    ],
    summary
  );

  // Sheet 2: Details
  addSheet(
    wb,
    "Chi tiết",
    [
      { header: "Mã NV", key: "employeeCode", width: 10 },
      { header: "Tên", key: "name", width: 20 },
      { header: "Ngày", key: "date", width: 12 },
      { header: "Ca", key: "shift", width: 8 },
      { header: "Vào", key: "clockIn", width: 8 },
      { header: "Ra", key: "clockOut", width: 8 },
      { header: "Giờ TT", key: "actualHours", width: 8 },
      { header: "Trạng thái", key: "status", width: 12 },
    ],
    details
  );

  return workbookToBuffer(wb);
}

/**
 * Export payroll report
 */
export function buildPayrollReport(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  payrolls: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  totals: any
): Buffer {
  const wb = createWorkbook();

  addSheet(
    wb,
    "Bảng lương tổng hợp",
    [
      { header: "Mã NV", key: "employeeCode", width: 10 },
      { header: "Tên", key: "name", width: 20 },
      { header: "Loại", key: "type", width: 8 },
      { header: "Tổng giờ", key: "totalHours", width: 10 },
      { header: "Lương CB", key: "normalPay", width: 14 },
      { header: "Lương lễ", key: "holidayPay", width: 12 },
      { header: "Ăn ca", key: "mealAllowance", width: 12 },
      { header: "Phạt muộn", key: "latePenalty", width: 12 },
      { header: "Phạt khác", key: "otherPenalty", width: 12 },
      { header: "Thưởng", key: "totalBonus", width: 12 },
      { header: "Tạm ứng", key: "advancePaid", width: 12 },
      { header: "Thực lĩnh", key: "netPay", width: 14 },
    ],
    payrolls,
    totals
  );

  return workbookToBuffer(wb);
}

/**
 * Export penalty report
 */
export function buildPenaltyReport(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  penalties: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  summary: any[],
  fundTotal: number,
  topContributor: string
): Buffer {
  const wb = createWorkbook();

  addSheet(
    wb,
    "Vi phạm đi muộn",
    [
      { header: "Mã NV", key: "employeeCode", width: 10 },
      { header: "Tên", key: "name", width: 20 },
      { header: "Ngày", key: "date", width: 12 },
      { header: "Ca", key: "shift", width: 8 },
      { header: "Muộn (phút)", key: "lateMinutes", width: 12 },
      { header: "Lần thứ", key: "lateCount", width: 10 },
      { header: "Phạt", key: "penaltyAmount", width: 12 },
    ],
    penalties
  );

  addSheet(
    wb,
    "Tổng hợp theo NV",
    [
      { header: "Tên", key: "name", width: 20 },
      { header: "Tổng lần", key: "lateCount", width: 10 },
      { header: "Tổng phạt", key: "totalPenalty", width: 14 },
      { header: "Trạng thái", key: "status", width: 14 },
    ],
    summary
  );

  // Fund sheet
  const fundWs = XLSX.utils.aoa_to_sheet([
    ["Quỹ phạt tháng"],
    ["Tổng quỹ", fundTotal],
    ["Top contributor", topContributor],
  ]);
  XLSX.utils.book_append_sheet(wb, fundWs, "Quỹ phạt");

  return workbookToBuffer(wb);
}

/**
 * Export weekly schedule
 */
export function buildScheduleReport(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  scheduleData: any[][]
): Buffer {
  const wb = createWorkbook();
  const ws = XLSX.utils.aoa_to_sheet(scheduleData);
  ws["!cols"] = [
    { wch: 10 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, "Lịch tuần");
  return workbookToBuffer(wb);
}
