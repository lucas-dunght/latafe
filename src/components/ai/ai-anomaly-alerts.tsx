"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Brain,
  AlertTriangle,
  RefreshCw,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { AIBadge } from "./ai-badge";
import { AIThinking } from "./ai-thinking";

type AlertSeverity = "critical" | "warning" | "positive";

interface AnomalyAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  recommendation: string;
}

interface AIAnomalyAlertsProps {
  maxItems?: number;
}

const SEVERITY_CONFIG: Record<
  AlertSeverity,
  { border: string; icon: React.ElementType; iconColor: string }
> = {
  critical: {
    border: "border-l-red-500",
    icon: AlertCircle,
    iconColor: "text-red-500",
  },
  warning: {
    border: "border-l-gold-400",
    icon: AlertTriangle,
    iconColor: "text-gold-500",
  },
  positive: {
    border: "border-l-evergreen-500",
    icon: TrendingUp,
    iconColor: "text-evergreen-500",
  },
};

export function AIAnomalyAlerts({ maxItems = 3 }: AIAnomalyAlertsProps) {
  const [alerts, setAlerts] = useState<AnomalyAlert[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAlerts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/anomaly-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      const items: AnomalyAlert[] = data.alerts || data || [];
      setAlerts(items.slice(0, maxItems));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Lỗi không xác định";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [maxItems]);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-evergreen-600" />
          <span className="text-sm font-semibold text-warm-800">
            AI Phát hiện bất thường
          </span>
          <AIBadge />
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={fetchAlerts}
          disabled={isLoading}
          className="text-warm-500 hover:text-warm-700"
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
          />
        </Button>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="rounded-xl border border-warm-200 bg-white p-4">
          <AIThinking />
        </div>
      )}

      {/* Error */}
      {error && !isLoading && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-center">
          <p className="text-xs text-red-600">{error}</p>
          <Button
            variant="outline"
            size="xs"
            onClick={fetchAlerts}
            className="mt-2"
          >
            Thử lại
          </Button>
        </div>
      )}

      {/* Alert cards */}
      {!isLoading && !error && alerts.length === 0 && (
        <div className="rounded-xl border border-warm-200 bg-white p-4 text-center">
          <TrendingUp className="mx-auto mb-2 h-6 w-6 text-evergreen-400" />
          <p className="text-sm text-warm-500">
            Không phát hiện bất thường nào
          </p>
        </div>
      )}

      {!isLoading &&
        !error &&
        alerts.map((alert) => {
          const config = SEVERITY_CONFIG[alert.severity];
          const IconComponent = config.icon;

          return (
            <div
              key={alert.id}
              className={cn(
                "rounded-lg border border-warm-200 border-l-4 bg-white p-3 shadow-card transition-all duration-200 hover:shadow-card-hover",
                config.border
              )}
            >
              <div className="flex items-start gap-2.5">
                <IconComponent
                  className={cn("mt-0.5 h-4 w-4 shrink-0", config.iconColor)}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-warm-900">
                    {alert.title}
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-warm-500">
                    {alert.description}
                  </p>
                  {alert.recommendation && (
                    <div className="mt-2 rounded-md bg-warm-50 px-2.5 py-1.5 text-xs text-warm-600">
                      <span className="font-medium">Gợi ý:</span>{" "}
                      {alert.recommendation}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

      {/* Scan button */}
      {!isLoading && !error && alerts.length > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={fetchAlerts}
          className="w-full text-xs"
        >
          <RefreshCw className="mr-1.5 h-3 w-3" />
          Scan lại
        </Button>
      )}
    </div>
  );
}
