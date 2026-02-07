"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Info } from "lucide-react";
import { GradientProgress } from "@/components/visuals/gradient-progress";
import { ComparisonBar } from "@/components/visuals/comparison-bar";

interface Conflict {
  type: string;
  message: string;
}

interface Warning {
  type: string;
  message: string;
}

interface Stats {
  totalAssignments: number;
  fulfillmentRate: number;
  employeeShiftCounts: { employeeId: string; name: string; count: number }[];
}

interface ConflictWarningsProps {
  conflicts: Conflict[];
  warnings: Warning[];
  stats?: Stats;
}

export function ConflictWarnings({
  conflicts,
  warnings,
  stats,
}: ConflictWarningsProps) {
  if (conflicts.length === 0 && warnings.length === 0 && !stats) return null;

  return (
    <div className="space-y-4">
      {/* Conflicts */}
      {conflicts.length > 0 && (
        <Card className="border-red-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Cảnh báo ({conflicts.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {conflicts.map((c, i) => (
                <li key={i} className="text-sm text-red-600">
                  {c.message}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Warnings */}
      {warnings.length > 0 && (
        <Card className="border-gold-200">
          <CardContent className="pt-4">
            <ul className="space-y-1">
              {warnings.map((w, i) => (
                <li
                  key={i}
                  className="text-sm text-gold-700 flex items-center gap-2"
                >
                  <Info className="h-3 w-3 shrink-0" />
                  {w.message}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      {stats && stats.employeeShiftCounts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-warm-700">
              Phân bổ ca ({stats.totalAssignments} ca)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Fulfillment rate visual */}
            <div>
              <p className="text-xs text-warm-500 mb-2">Tỉ lệ đáp ứng</p>
              <GradientProgress value={stats.fulfillmentRate} max={100} showLabel height="md" />
            </div>

            {/* Shift distribution bar */}
            <div>
              <p className="text-xs text-warm-500 mb-2">Phân bổ theo NV</p>
              <ComparisonBar
                segments={stats.employeeShiftCounts.map((e, i) => ({
                  label: e.name,
                  value: e.count,
                  color: ["#3D6B4F", "#6BA06B", "#D97706", "#B8935A", "#8DBF8D", "#4A7C5B"][i % 6],
                }))}
                height="md"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {stats.employeeShiftCounts.map((e) => (
                <span
                  key={e.employeeId}
                  className="text-xs bg-warm-100 rounded px-2 py-1"
                >
                  {e.name}: <strong>{e.count}</strong> ca
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
