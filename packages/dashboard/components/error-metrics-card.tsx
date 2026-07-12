"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { AlertCircle, TrendingDown, Clock, XCircle, AlertTriangle } from "lucide-react";

interface ErrorMetricsCardProps {
  totalErrors: number;
  errorRate: number;
  topErrors: Array<{
    message: string;
    count: number;
    lastOccurred: Date;
  }>;
  recentErrors: Array<{
    message: string;
    timestamp: Date;
    severity: "low" | "medium" | "high" | "critical";
  }>;
}

export function ErrorMetricsCard({
  totalErrors,
  errorRate,
  topErrors,
  recentErrors,
}: ErrorMetricsCardProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getErrorRateStatus = () => {
    if (errorRate >= 5) return { variant: "danger" as const, label: "Critical" };
    if (errorRate >= 2) return { variant: "warning" as const, label: "High" };
    if (errorRate >= 1) return { variant: "info" as const, label: "Moderate" };
    return { variant: "success" as const, label: "Low" };
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return <Badge variant="danger" dot>Critical</Badge>;
      case "high":
        return <Badge variant="warning" dot>High</Badge>;
      case "medium":
        return <Badge variant="info" dot>Medium</Badge>;
      case "low":
        return <Badge variant="default" dot>Low</Badge>;
      default:
        return <Badge variant="default">Unknown</Badge>;
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case "critical":
        return <XCircle aria-hidden="true" className="h-4 w-4 text-danger" />;
      case "high":
        return <AlertTriangle aria-hidden="true" className="h-4 w-4 text-warning" />;
      case "medium":
        return <AlertCircle aria-hidden="true" className="h-4 w-4 text-info" />;
      default:
        return <AlertCircle aria-hidden="true" className="h-4 w-4 text-text-muted" />;
    }
  };

  const formatTimeAgo = (date: Date) => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const status = getErrorRateStatus();

  return (
    <Card className="card-elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger/10">
              <AlertCircle aria-hidden="true" className="h-5 w-5 text-danger" />
            </div>
            <span>Error Metrics</span>
          </CardTitle>
          <Badge variant={status.variant} dot>
            {status.label} Error Rate
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Error Overview */}
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-border-subtle bg-slate-card p-4">
            <div className="mb-2 flex items-center gap-2 text-xs text-text-muted">
              <AlertCircle aria-hidden="true" className="h-3 w-3" />
              Total Errors
            </div>
            <div className="text-3xl font-bold text-danger">
              {formatNumber(totalErrors)}
            </div>
          </div>
          <div className="rounded-lg border border-border-subtle bg-slate-card p-4">
            <div className="mb-2 flex items-center gap-2 text-xs text-text-muted">
              <TrendingDown aria-hidden="true" className="h-3 w-3" />
              Error Rate
            </div>
            <div className={cn(
              "text-3xl font-bold",
              errorRate >= 5 ? "text-danger" :
              errorRate >= 2 ? "text-warning" :
              errorRate >= 1 ? "text-info" : "text-success"
            )}>
              {errorRate.toFixed(2)}%
            </div>
          </div>
        </div>

        {/* Top Errors */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-text-secondary">
              Most Frequent Errors
            </div>
            <span className="text-xs text-text-muted">
              {topErrors.length} unique errors
            </span>
          </div>
          
          <div className="space-y-2">
            {topErrors.slice(0, 5).map((error, index) => (
              <div
                key={`${error.message}-${index}`}
                className="group rounded-lg border border-border-subtle bg-slate-card p-3 transition-all duration-250 interactive-card hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "flex h-5 w-5 items-center justify-center rounded text-xs font-bold",
                        index === 0 && "bg-danger/20 text-danger",
                        index === 1 && "bg-warning/20 text-warning",
                        index === 2 && "bg-info/20 text-info",
                        index > 2 && "bg-slate-dark text-text-muted"
                      )}>
                        {index + 1}
                      </div>
                      <span className="text-sm font-medium text-text-primary line-clamp-1">
                        {error.message}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-text-muted">
                      <div className="flex items-center gap-1">
                        <AlertCircle aria-hidden="true" className="h-3 w-3" />
                        <span>{error.count} occurrences</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock aria-hidden="true" className="h-3 w-3" />
                        <span>{formatTimeAgo(error.lastOccurred)}</span>
                      </div>
                    </div>
                  </div>
                  <Badge variant="danger" className="flex-shrink-0">
                    {error.count}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Errors */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-sm font-medium text-text-secondary">
              Recent Errors
            </div>
            <span className="text-xs text-text-muted">
              Last 24 hours
            </span>
          </div>
          
          <div className="space-y-2">
            {recentErrors.slice(0, 5).map((error, index) => (
              <div
                key={`${error.timestamp}-${error.message}-${index}`}
                className="flex items-start gap-3 rounded-lg border border-border-subtle bg-slate-card p-3 transition-all duration-250 interactive-card"
              >
                {getSeverityIcon(error.severity)}
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-text-primary line-clamp-1">
                      {error.message}
                    </span>
                    {getSeverityBadge(error.severity)}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-text-muted">
                    <Clock aria-hidden="true" className="h-3 w-3" />
                    <span>{formatTimeAgo(error.timestamp)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Empty State */}
        {totalErrors === 0 && (
          <div className="empty-state py-12">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10">
              <AlertCircle aria-hidden="true" className="h-6 w-6 text-success" />
            </div>
            <div className="empty-state-title">No errors detected</div>
            <div className="empty-state-description">
              System is running smoothly with no reported errors
            </div>
          </div>
        )}

        {/* High Error Rate Warning */}
        {errorRate >= 2 && (
          <div className={cn(
            "rounded-lg border p-4",
            errorRate >= 5 
              ? "border-danger/30 bg-danger-bg/10"
              : "border-warning/30 bg-warning-bg/10"
          )}>
            <div className="flex items-start gap-3">
              <AlertTriangle aria-hidden="true" className={cn(
                "h-5 w-5 flex-shrink-0",
                errorRate >= 5 ? "text-danger" : "text-warning"
              )} />
              <div className="flex-1">
                <div className={cn(
                  "text-sm font-medium",
                  errorRate >= 5 ? "text-danger" : "text-warning"
                )}>
                  {errorRate >= 5 ? "Critical Error Rate" : "High Error Rate"}
                </div>
                <div className={cn(
                  "mt-1 text-xs",
                  errorRate >= 5 ? "text-danger/80" : "text-warning/80"
                )}>
                  {errorRate >= 5 
                    ? "Error rate is critically high. Immediate investigation recommended."
                    : "Error rate is elevated. Monitor closely and investigate if it continues to rise."}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}