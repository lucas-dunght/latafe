import * as XLSX from "xlsx";

export interface ParsedSheet {
  name: string;
  headers: string[];
  rows: Record<string, unknown>[];
}

export interface ColumnMapping {
  employeeCode: number | null;
  employeeName: number | null;
  date: number | null;
  time: number | null; // Format A only
  clockIn: number | null; // Format B/C
  clockOut: number | null; // Format B/C
  clockIn2: number | null; // Format C only
  clockOut2: number | null; // Format C only
}

// Fuzzy match patterns for column detection
const PATTERNS: Record<string, RegExp[]> = {
  employeeCode: [
    /^m[aã]\s*n(v|hân\s*viên)/i,
    /^mnv$/i,
    /^id$/i,
    /^employee.*id/i,
    /^code$/i,
    /^m[aã]$/i,
  ],
  employeeName: [
    /h[oọ]\s*t[eê]n/i,
    /t[eê]n\s*n(v|hân)/i,
    /nh[aâ]n\s*vi[eê]n/i,
    /^t[eê]n$/i,
    /^name$/i,
    /^employee.*name/i,
  ],
  date: [/^ng[aà]y/i, /ng[aà]y\s*ch[aấ]m/i, /^date$/i],
  time: [/^gi[oờ]$/i, /th[oờ]i\s*gian/i, /^time$/i],
  clockIn: [
    /gi[oờ]\s*v[aà]o/i,
    /^v[aà]o$/i,
    /check\s*in/i,
    /^in$/i,
    /v[aà]o\s*1/i,
  ],
  clockOut: [
    /gi[oờ]\s*ra/i,
    /^ra$/i,
    /check\s*out/i,
    /^out$/i,
    /ra\s*1/i,
  ],
  clockIn2: [/v[aà]o\s*2/i, /check\s*in\s*2/i],
  clockOut2: [/ra\s*2/i, /check\s*out\s*2/i],
};

/**
 * Parse an Excel file buffer into structured sheets
 */
export function parseExcelFile(buffer: Buffer): ParsedSheet[] {
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true });
  const sheets: ParsedSheet[] = [];

  for (const name of workbook.SheetNames) {
    const worksheet = workbook.Sheets[name];
    const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      worksheet,
      { defval: null }
    );

    if (jsonData.length === 0) continue;

    const headers = Object.keys(jsonData[0]);
    sheets.push({ name, headers, rows: jsonData });
  }

  return sheets;
}

/**
 * Auto-detect column mapping from headers using fuzzy matching
 */
export function detectColumns(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {
    employeeCode: null,
    employeeName: null,
    date: null,
    time: null,
    clockIn: null,
    clockOut: null,
    clockIn2: null,
    clockOut2: null,
  };

  for (let i = 0; i < headers.length; i++) {
    const h = headers[i].trim();
    for (const [field, patterns] of Object.entries(PATTERNS)) {
      if (patterns.some((p) => p.test(h))) {
        mapping[field as keyof ColumnMapping] = i;
        break;
      }
    }
  }

  return mapping;
}

/**
 * Detect format: A (single time), B (in/out), C (multiple in/out pairs)
 */
export function detectFormat(
  mapping: ColumnMapping
): "A" | "B" | "C" | "UNKNOWN" {
  if (mapping.clockIn2 !== null && mapping.clockOut2 !== null) return "C";
  if (mapping.clockIn !== null && mapping.clockOut !== null) return "B";
  if (mapping.time !== null) return "A";
  return "UNKNOWN";
}

/**
 * Normalize Excel time values to "HH:mm" format
 * Handles: decimal fractions (0.2917 → "07:00"), strings, Date objects
 */
export function normalizeTime(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;

  // Date object
  if (value instanceof Date) {
    const h = value.getHours().toString().padStart(2, "0");
    const m = value.getMinutes().toString().padStart(2, "0");
    return `${h}:${m}`;
  }

  // Number (Excel time fraction: 0.2917 = 7:00)
  if (typeof value === "number") {
    const totalMinutes = Math.round(value * 24 * 60);
    const hours = Math.floor(totalMinutes / 60) % 24;
    const minutes = totalMinutes % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
  }

  // String
  const str = String(value).trim();

  // "7:00:00" or "07:00:00"
  const matchFull = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (matchFull) {
    const h = parseInt(matchFull[1]);
    const m = parseInt(matchFull[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
    }
    return null;
  }

  // "7h00" or "7H30"
  const matchH = str.match(/^(\d{1,2})[hH](\d{2})$/);
  if (matchH) {
    const h = parseInt(matchH[1]);
    const m = parseInt(matchH[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
    }
    return null;
  }

  return null;
}

/**
 * Normalize Excel date values to Date object
 */
export function normalizeDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === "") return null;

  if (value instanceof Date) {
    return value;
  }

  // Excel serial number
  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) {
      return new Date(date.y, date.m - 1, date.d);
    }
    return null;
  }

  const str = String(value).trim();

  // dd/mm/yyyy
  const matchDMY = str.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (matchDMY) {
    const d = parseInt(matchDMY[1]);
    const m = parseInt(matchDMY[2]) - 1;
    const y = parseInt(matchDMY[3]);
    return new Date(y, m, d);
  }

  // yyyy-mm-dd
  const matchISO = str.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})$/);
  if (matchISO) {
    const y = parseInt(matchISO[1]);
    const m = parseInt(matchISO[2]) - 1;
    const d = parseInt(matchISO[3]);
    return new Date(y, m, d);
  }

  return null;
}
