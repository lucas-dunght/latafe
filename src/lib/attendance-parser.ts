import {
  parseExcelFile,
  detectColumns,
  detectFormat,
  normalizeTime,
  normalizeDate,
  type ColumnMapping,
} from "./excel-utils";

export interface ParsedAttendance {
  employeeCode: string;
  employeeName: string;
  date: Date;
  clockIn: string | null;
  clockOut: string | null;
}

export interface UnmappedRow {
  rowIndex: number;
  reason: string;
  raw: Record<string, unknown>;
}

export interface ParseResult {
  records: ParsedAttendance[];
  unmapped: UnmappedRow[];
  format: "A" | "B" | "C" | "UNKNOWN";
  warnings: string[];
  headers: string[];
  columnMapping: ColumnMapping;
  previewRows: Record<string, unknown>[];
}

/**
 * Parse attendance Excel file from fingerprint scanner
 * Supports 3 formats: A (1 row = 1 punch), B (1 row = in+out), C (1 row = multiple pairs)
 */
export function parseAttendanceExcel(
  buffer: Buffer,
  overrideMapping?: Partial<ColumnMapping>
): ParseResult {
  const sheets = parseExcelFile(buffer);
  if (sheets.length === 0) {
    return {
      records: [],
      unmapped: [],
      format: "UNKNOWN",
      warnings: ["File Excel trống hoặc không đọc được"],
      headers: [],
      columnMapping: {
        employeeCode: null,
        employeeName: null,
        date: null,
        time: null,
        clockIn: null,
        clockOut: null,
        clockIn2: null,
        clockOut2: null,
      },
      previewRows: [],
    };
  }

  const sheet = sheets[0];
  const { headers, rows } = sheet;

  // Auto-detect column mapping
  let mapping = detectColumns(headers);
  if (overrideMapping) {
    mapping = { ...mapping, ...overrideMapping };
  }

  const format = detectFormat(mapping);
  const records: ParsedAttendance[] = [];
  const unmapped: UnmappedRow[] = [];
  const warnings: string[] = [];

  if (format === "UNKNOWN") {
    warnings.push(
      "Không nhận dạng được format. Vui lòng kiểm tra mapping cột."
    );
    return {
      records,
      unmapped,
      format,
      warnings,
      headers,
      columnMapping: mapping,
      previewRows: rows.slice(0, 5),
    };
  }

  const getVal = (row: Record<string, unknown>, colIdx: number | null) => {
    if (colIdx === null) return null;
    return row[headers[colIdx]];
  };

  if (format === "A") {
    // Format A: 1 row = 1 punch. Group by (employeeCode, date), then pair.
    const grouped = new Map<
      string,
      { code: string; name: string; date: Date; times: string[] }
    >();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const code = String(getVal(row, mapping.employeeCode) ?? "").trim();
      const name = String(getVal(row, mapping.employeeName) ?? "").trim();
      const dateVal = normalizeDate(getVal(row, mapping.date));
      const timeVal = normalizeTime(getVal(row, mapping.time));

      if (!code || !dateVal) {
        unmapped.push({
          rowIndex: i + 2,
          reason: !code ? "Thiếu mã NV" : "Ngày không hợp lệ",
          raw: row,
        });
        continue;
      }

      if (!timeVal) {
        unmapped.push({
          rowIndex: i + 2,
          reason: "Giờ không hợp lệ",
          raw: row,
        });
        continue;
      }

      const key = `${code}_${dateVal.toISOString().slice(0, 10)}`;
      if (!grouped.has(key)) {
        grouped.set(key, { code, name, date: dateVal, times: [] });
      }
      grouped.get(key)!.times.push(timeVal);
    }

    // Pair times: sort then pair as (in, out), (in, out), ...
    for (const [, entry] of grouped) {
      entry.times.sort();
      for (let i = 0; i < entry.times.length; i += 2) {
        const clockIn = entry.times[i];
        const clockOut = entry.times[i + 1] || null;

        if (!clockOut) {
          warnings.push(
            `${entry.code} ngày ${formatDate(entry.date)}: Thiếu giờ ra (chỉ có ${clockIn})`
          );
        }

        records.push({
          employeeCode: entry.code,
          employeeName: entry.name,
          date: entry.date,
          clockIn,
          clockOut,
        });
      }
    }
  } else if (format === "B") {
    // Format B: 1 row = in + out
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const code = String(getVal(row, mapping.employeeCode) ?? "").trim();
      const name = String(getVal(row, mapping.employeeName) ?? "").trim();
      const dateVal = normalizeDate(getVal(row, mapping.date));
      const clockIn = normalizeTime(getVal(row, mapping.clockIn));
      const clockOut = normalizeTime(getVal(row, mapping.clockOut));

      if (!code || !dateVal) {
        unmapped.push({
          rowIndex: i + 2,
          reason: !code ? "Thiếu mã NV" : "Ngày không hợp lệ",
          raw: row,
        });
        continue;
      }

      if (!clockIn) {
        unmapped.push({
          rowIndex: i + 2,
          reason: "Giờ vào không hợp lệ",
          raw: row,
        });
        continue;
      }

      if (!clockOut) {
        warnings.push(
          `Dòng ${i + 2}: ${code} ngày ${formatDate(dateVal)} thiếu giờ ra`
        );
      }

      records.push({
        employeeCode: code,
        employeeName: name,
        date: dateVal,
        clockIn,
        clockOut,
      });
    }
  } else if (format === "C") {
    // Format C: 1 row = multiple in/out pairs
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const code = String(getVal(row, mapping.employeeCode) ?? "").trim();
      const name = String(getVal(row, mapping.employeeName) ?? "").trim();
      const dateVal = normalizeDate(getVal(row, mapping.date));

      if (!code || !dateVal) {
        unmapped.push({
          rowIndex: i + 2,
          reason: !code ? "Thiếu mã NV" : "Ngày không hợp lệ",
          raw: row,
        });
        continue;
      }

      // Pair 1
      const clockIn1 = normalizeTime(getVal(row, mapping.clockIn));
      const clockOut1 = normalizeTime(getVal(row, mapping.clockOut));
      if (clockIn1) {
        records.push({
          employeeCode: code,
          employeeName: name,
          date: dateVal,
          clockIn: clockIn1,
          clockOut: clockOut1,
        });
      }

      // Pair 2
      const clockIn2 = normalizeTime(getVal(row, mapping.clockIn2));
      const clockOut2 = normalizeTime(getVal(row, mapping.clockOut2));
      if (clockIn2) {
        records.push({
          employeeCode: code,
          employeeName: name,
          date: dateVal,
          clockIn: clockIn2,
          clockOut: clockOut2,
        });
      }
    }
  }

  return {
    records,
    unmapped,
    format,
    warnings,
    headers,
    columnMapping: mapping,
    previewRows: rows.slice(0, 5),
  };
}

function formatDate(d: Date): string {
  return `${d.getDate().toString().padStart(2, "0")}/${(d.getMonth() + 1).toString().padStart(2, "0")}`;
}
