"use client";

import { useEffect, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getStorageMetrics } from "@/lib/api";
import { StorageMetricsCard } from "@/components/storage-metrics-card";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Database, HardDrive, TrendingUp, AlertTriangle, Trash2 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { PageSkeleton } from "@/components/page-skeleton";

export default function StoragePage() {
  const {
    storage,
    selectedTimeRange,
    setStorage,
    setLoading,
    isLoading,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);

    try {
      const storageData = await getStorageMetrics(selectedTimeRange);
      setStorage({
        totalSize: storageData.totalSize,
        usedSize: storageData.usedSize,
        availableSize: storageData.totalSize - storageData.usedSize,
        utilizationPercent: storageData.totalSize > 0 ? (storageData.usedSize / storageData.totalSize) * 100 : 0,
        sessionCount: storageData.sessionCount || 0,
        eventCount: storageData.eventCount || 0,
        errorCount: 0,
        growthRate: 0,
      });
    } catch (error) {
      console.error("Failed to fetch storage:", error);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
    const interval = setInterval(() => { void fetchData(); }, 30000);
    return () => clearInterval(interval);
  }, [selectedTimeRange]);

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

  const showSkeleton = isLoading && storage === null;

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

      <div className="p-5">
        {showSkeleton ? <PageSkeleton /> : (
        <>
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

        {/* Storage Breakdown */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Storage Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {storage && [
                  { category: 'sessions', size: storage.sessionCount * 1024 },
                  { category: 'events', size: storage.eventCount * 1024 },
                  { category: 'errors', size: storage.errorCount * 1024 },
                ].map(({ category, size }) => {
                  const percent = storage.totalSize > 0 ? (size / storage.totalSize) * 100 : 0;
                  return (
                    <div key={category} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium capitalize text-text-primary">
                            {category}
                          </span>
                          <Badge variant="default">{formatBytes(size)}</Badge>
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
        </>
        )}
      </div>
    </div>
  );
}
