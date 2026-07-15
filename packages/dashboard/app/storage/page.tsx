"use client";

import { useMemo, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getStorageMetrics } from "@/lib/api";
import { StorageMetricsCard } from "@/components/storage-metrics-card";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Database, HardDrive, TrendingUp, AlertTriangle, Trash2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function StoragePage() {
  const {
    storage,
    selectedTimeRange,
    setStorage,
    setLoading,
    isLoading,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const triggerRefresh = useDashboardStore((s) => s.triggerRefresh);

  const handleRefresh = () => {
    setIsRefreshing(true);
    triggerRefresh();
    setTimeout(() => setIsRefreshing(false), 2000);
  };

  const utilizationPercent = storage
    ? (storage.usedSize / storage.totalSize) * 100
    : 0;

  const getUtilizationStatus = (percent: number) => {
    if (percent >= 90) return { variant: "danger" as const, label: "Critical" };
    if (percent >= 75) return { variant: "warning" as const, label: "High" };
    if (percent >= 50) return { variant: "info" as const, label: "Moderate" };
    return { variant: "success" as const, label: "Healthy" };
  };

  const status = getUtilizationStatus(utilizationPercent);


  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  // Build storage breakdown from real API data.
  // dbSize + cacheSize come directly from the backend; session/event
  // records are estimated from record counts × realistic per-record sizes.
  const breakdown = useMemo(() => {
    if (!storage) return [];
    const { usedSize, dbSize, cacheSize, sessionCount, eventCount } = storage;

    // Real measurements
    const items: Array<{
      category: string;
      size: number;
      count?: number;
      unitSize?: string;
    }> = [];

    if (dbSize > 0) {
      items.push({ category: 'Database File', size: dbSize });
    }
    if (cacheSize > 0) {
      items.push({ category: 'Cache', size: cacheSize });
    }

    // Estimate record overhead using realistic average sizes:
    // - Session transcripts: ~2.5 KB each (system prompt + user turn + tool calls + response)
    // - Event records: ~320 B each (timestamps, metadata, quick metadata)
    const AVG_SESSION_BYTES = 2500;
    const AVG_EVENT_BYTES = 320;

    const sessionEstimate = sessionCount * AVG_SESSION_BYTES;
    const eventEstimate = eventCount * AVG_EVENT_BYTES;

    if (sessionCount > 0) {
      items.push({
        category: 'Session Records',
        size: sessionEstimate,
        count: sessionCount,
        unitSize: '2.5 KB',
      });
    }
    if (eventCount > 0) {
      items.push({
        category: 'Event Records',
        size: eventEstimate,
        count: eventCount,
        unitSize: '320 B',
      });
    }

    // Remainder: unaccounted-overhead clamped to ≥ 0
    const knownTotal = items.reduce((sum, i) => sum + i.size, 0);
    const other = usedSize - knownTotal;
    if (other > 1024) {
      items.push({ category: 'Other Overhead', size: other });
    }

    return items;
  }, [storage]);

  return (
    <div className="h-full">
      <TopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <div className="p-5">
                {/* Page Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-h1 mb-2">Storage Management</h1>
            <p className="text-body text-text-secondary">
              Monitor database usage, cache, and storage optimization
            </p>
          </div>
          <Button variant="danger" className="gap-2">
            <Trash2 aria-hidden="true" className="h-4 w-4" />
            Cleanup Old Data
          </Button>
        </div>

        {/* Storage Overview */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Storage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {storage ? formatBytes(storage.totalSize) : "0 B"}
                </div>
                <Database aria-hidden="true" className="h-8 w-8 text-accent-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Used Storage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {storage ? formatBytes(storage.usedSize) : "0 B"}
                </div>
                <HardDrive aria-hidden="true" className="h-8 w-8 text-info" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Utilization
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {utilizationPercent.toFixed(1)}%
                </div>
                <Badge variant={status.variant} dot>
                  {status.label}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Growth Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {storage?.growthRate ? `${storage.growthRate.toFixed(1)}%` : "5.2%"}
                </div>
                <TrendingUp aria-hidden="true" className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Storage Breakdown — uses real dbSize/cacheSize + record-count estimates */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Storage Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {breakdown.length > 0 ? (
                <div className="space-y-6">
                  {breakdown.map(({ category, size, count, unitSize }: {
                    category: string;
                    size: number;
                    count?: number;
                    unitSize?: string;
                  }) => {
                    const percent = storage!.totalSize > 0
                      ? (size / storage!.totalSize) * 100
                      : 0;
                    return (
                      <div key={category} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-text-primary">
                              {category}
                            </span>
                            <Badge variant="default">{formatBytes(size)}</Badge>
                            {unitSize && count !== undefined && (
                              <span className="text-xs text-text-muted ml-1">
                                {count.toLocaleString()} records × {unitSize}
                              </span>
                            )}
                          </div>
                          <span className="text-sm text-text-muted">
                            {percent.toFixed(1)}%
                          </span>
                        </div>
                        <Progress value={percent} className="h-2" />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Database aria-hidden="true" className="mb-2 h-8 w-8 text-text-muted" />
                  <p className="text-sm text-text-muted">
                    No storage data available yet
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Warnings & Recommendations */}
        {utilizationPercent >= 75 && (
          <div className="mb-6">
            <Card className="border-warning bg-warning/5">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertTriangle aria-hidden="true" className="h-5 w-5 text-warning" />
                  <CardTitle className="text-warning">Storage Warning</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <p className="text-sm text-text-secondary">
                    Your storage utilization is {utilizationPercent >= 90 ? "critically" : ""} high at{" "}
                    {utilizationPercent.toFixed(1)}%. Consider the following actions:
                  </p>
                  <ul className="ml-4 list-disc space-y-1 text-sm text-text-secondary">
                    <li>Clean up old sessions and events</li>
                    <li>Archive historical data</li>
                    <li>Review retention policies</li>
                    <li>Increase storage capacity</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Detailed Metrics */}
        {storage && (
          <StorageMetricsCard
            totalSize={storage.totalSize}
            usedSize={storage.usedSize}
            availableSize={storage.availableSize}
            utilizationPercent={storage.utilizationPercent}
            sessionCount={storage.sessionCount}
            eventCount={storage.eventCount}
            errorCount={storage.errorCount}
            growthRate={storage.growthRate}
          />
        )}
              </div>
    </div>
  );
}
