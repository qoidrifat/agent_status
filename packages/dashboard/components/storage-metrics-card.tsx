"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Database, HardDrive, Archive, TrendingUp, AlertTriangle } from "lucide-react";

interface StorageMetricsCardProps {
  totalSize: number;
  usedSize: number;
  availableSize: number;
  utilizationPercent: number;
  sessionCount: number;
  eventCount: number;
  errorCount: number;
  growthRate: number;
}

export function StorageMetricsCard({
  totalSize,
  usedSize,
  availableSize,
  utilizationPercent,
  sessionCount,
  eventCount,
  errorCount,
  growthRate,
}: StorageMetricsCardProps) {
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getUtilizationStatus = () => {
    if (utilizationPercent >= 90) return { variant: "danger" as const, label: "Critical" };
    if (utilizationPercent >= 75) return { variant: "warning" as const, label: "High" };
    if (utilizationPercent >= 50) return { variant: "info" as const, label: "Moderate" };
    return { variant: "success" as const, label: "Healthy" };
  };

  const status = getUtilizationStatus();

  return (
    <Card className="card-elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
              <Database aria-hidden="true" className="h-5 w-5 text-info" />
            </div>
            <span>Storage Metrics</span>
          </CardTitle>
          <Badge variant={status.variant} dot>
            {status.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Storage Overview */}
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-sm text-text-muted">Storage Usage</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-text-primary">
                  {formatBytes(usedSize)}
                </span>
                <span className="text-sm text-text-muted">
                  / {formatBytes(totalSize)}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-text-muted">Utilization</div>
              <div className={cn(
                "mt-1 text-3xl font-bold",
                utilizationPercent >= 90 ? "text-danger" :
                utilizationPercent >= 75 ? "text-warning" :
                utilizationPercent >= 50 ? "text-info" : "text-success"
              )}>
                {utilizationPercent.toFixed(1)}%
              </div>
            </div>
          </div>
          <Progress value={utilizationPercent} className="h-3" />
          <div className="flex items-center justify-between text-xs text-text-muted">
            <span>Available: {formatBytes(availableSize)}</span>
            <div className="flex items-center gap-1.5">
              <TrendingUp aria-hidden="true" className="h-3 w-3" />
              <span>Growth: {growthRate > 0 ? '+' : ''}{growthRate.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* Storage Breakdown */}
        <div className="space-y-3">
          <div className="text-sm font-medium text-text-secondary">
            Storage Breakdown
          </div>
          
          <div className="space-y-2">
            {/* Sessions */}
            <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-primary/10">
                  <Archive aria-hidden="true" className="h-4 w-4 text-accent-primary" />
                </div>
                <div>
                  <div className="text-sm font-medium text-text-primary">Sessions</div>
                  <div className="text-xs text-text-muted">Active monitoring sessions</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-text-primary">
                  {formatNumber(sessionCount)}
                </div>
              </div>
            </div>

            {/* Events */}
            <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/10">
                  <HardDrive aria-hidden="true" className="h-4 w-4 text-info" />
                </div>
                <div>
                  <div className="text-sm font-medium text-text-primary">Events</div>
                  <div className="text-xs text-text-muted">Logged events and activities</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-text-primary">
                  {formatNumber(eventCount)}
                </div>
              </div>
            </div>

            {/* Errors */}
            <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-danger/10">
                  <AlertTriangle aria-hidden="true" className="h-4 w-4 text-danger" />
                </div>
                <div>
                  <div className="text-sm font-medium text-text-primary">Errors</div>
                  <div className="text-xs text-text-muted">Error logs and traces</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-text-primary">
                  {formatNumber(errorCount)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Warning Alert */}
        {utilizationPercent >= 75 && (
          <div className="rounded-lg border border-warning/30 bg-warning-bg/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle aria-hidden="true" className="h-5 w-5 flex-shrink-0 text-warning" />
              <div className="flex-1">
                <div className="text-sm font-medium text-warning">
                  {utilizationPercent >= 90 ? "Critical Storage Usage" : "High Storage Usage"}
                </div>
                <div className="mt-1 text-xs text-warning/80">
                  {utilizationPercent >= 90 
                    ? "Storage is critically low. Consider cleaning up old data or increasing storage capacity."
                    : "Storage usage is high. Monitor closely and consider cleanup if it continues to grow."}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}