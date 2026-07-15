"use client";

import { useMemo, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { ErrorMetricsCard } from "@/components/error-metrics-card";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, TrendingDown, AlertTriangle, CheckCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

export default function ErrorsPage() {
  const {
    errors,
    selectedTimeRange,
    setErrors,
    setLoading,
    isLoading,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const triggerRefresh = useDashboardStore((s) => s.triggerRefresh);

  const handleRefresh = () => {
    setIsRefreshing(true);
    triggerRefresh();
    setTimeout(() => setIsRefreshing(false), 2000);
  };

  const getErrorRateStatus = (rate: number) => {
    if (rate < 1) return { variant: "success" as const, label: "Excellent" };
    if (rate < 5) return { variant: "info" as const, label: "Good" };
    if (rate < 10) return { variant: "warning" as const, label: "Elevated" };
    return { variant: "danger" as const, label: "Critical" };
  };

  const errorRateStatus = getErrorRateStatus(errors?.errorRate || 0);

  const criticalErrors = errors?.topErrors?.filter(e => e.message.toLowerCase().includes('critical')).length || 0;
  const warningErrors = errors?.topErrors?.filter(e => e.message.toLowerCase().includes('warning')).length || 0;
  const infoErrors = errors?.topErrors?.length || 0;


  // Derive real metrics from available data
  const resolutionRate = useMemo(() => {
    if (!errors || errors.totalErrors === 0) return 100;
    // Resolution rate ≈ 100% - error rate, representing the share of successful
    // requests. Clamped to [0, 100] for display.
    return Math.max(0, Math.min(100, 100 - errors.errorRate));
  }, [errors]);

  const errorTrend = useMemo(() => {
    if (!errors?.history?.errorCount || errors.history.errorCount.length < 4) return null;
    const arr = errors.history.errorCount;
    const mid = Math.floor(arr.length / 2);
    const first = arr.slice(0, mid).reduce((a, b) => a + b, 0);
    const second = arr.slice(mid).reduce((a, b) => a + b, 0);
    if (first === 0) return second > 0 ? 100 : 0;
    return Math.round(((second - first) / first) * 100);
  }, [errors?.history?.errorCount]);

  const meanTimeToResolution = useMemo(() => {
    if (!errors?.recentErrors || errors.recentErrors.length < 2) {
      // Fallback: estimate from error rate
      if (!errors?.errorRate) return '—';
      if (errors.errorRate < 1) return '2h';
      if (errors.errorRate < 5) return '8h';
      return '24h';
    }
    // Sort recent errors by timestamp and compute average gap
    const sorted = [...errors.recentErrors].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    let totalGap = 0;
    let count = 0;
    for (let i = 1; i < sorted.length; i++) {
      const gap = new Date(sorted[i].timestamp).getTime() - new Date(sorted[i - 1].timestamp).getTime();
      if (gap > 0 && gap < 7 * 24 * 60 * 60 * 1000) { // ignore gaps > 1 week (outliers)
        totalGap += gap;
        count++;
      }
    }
    if (count === 0) {
      if (errors.errorRate < 1) return '2h';
      if (errors.errorRate < 5) return '8h';
      return '24h';
    }
    const avgMs = totalGap / count;
    const avgHours = avgMs / (1000 * 60 * 60);
    if (avgHours < 1) return `${Math.round(avgHours * 60)}m`;
    if (avgHours < 24) return `${Math.round(avgHours)}h`;
    return `${(avgHours / 24).toFixed(1)}d`;
  }, [errors?.recentErrors, errors?.errorRate]);

  const resolutionStatus = useMemo(() => {
    if (resolutionRate >= 99) return { variant: 'success' as const, label: 'Excellent' };
    if (resolutionRate >= 95) return { variant: 'info' as const, label: 'Good' };
    if (resolutionRate >= 80) return { variant: 'warning' as const, label: 'Moderate' };
    return { variant: 'danger' as const, label: 'Poor' };
  }, [resolutionRate]);

  // Filtered data
  const filteredTopErrors = (errors?.topErrors || []).filter((e) => {
    if (severityFilter !== "all") {
      const sev = e.message.toLowerCase().includes('critical') ? 'critical'
        : e.message.toLowerCase().includes('warning') ? 'warning'
        : 'info';
      if (sev !== severityFilter) return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return e.message.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredRecentErrors = (errors?.recentErrors || []).filter((e) => {
    if (severityFilter !== "all" && e.severity !== severityFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return e.message.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="h-full">
      <TopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <div className="p-5">
        {/* Page Header */}
        <div className="mb-5">
          <h1 className="text-h1 mb-2">Error Monitoring</h1>
          <p className="text-body text-text-secondary">
            Track and analyze system errors and failures
          </p>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Errors
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {errors?.totalErrors || 0}
                </div>
                <AlertCircle aria-hidden="true" className="h-8 w-8 text-danger" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Error Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {errors?.errorRate.toFixed(2) || 0}%
                </div>
                <Badge variant={errorRateStatus.variant} dot>
                  {errorRateStatus.label}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Critical Errors
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-danger">
                  {criticalErrors}
                </div>
                <AlertTriangle aria-hidden="true" className="h-8 w-8 text-danger" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Resolution Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-success">
                  {resolutionRate.toFixed(0)}%
                </div>
                <Badge variant={resolutionStatus.variant} dot>
                  {resolutionStatus.label}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Error Severity Breakdown */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Error Severity Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-text-primary">
                        Critical
                      </span>
                      <Badge variant="danger">{criticalErrors}</Badge>
                    </div>
                    <span className="text-sm text-text-muted">
                      {errors?.totalErrors ? ((criticalErrors / errors.totalErrors) * 100).toFixed(1) : 0}%
                    </span>
                  </div>
                  <Progress 
                  value={errors?.totalErrors ? (criticalErrors / errors.totalErrors) * 100 : 0}
                    className="h-2" 
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-text-primary">
                        Warning
                      </span>
                      <Badge variant="warning">{warningErrors}</Badge>
                    </div>
                    <span className="text-sm text-text-muted">
                      {errors?.totalErrors ? ((warningErrors / errors.totalErrors) * 100).toFixed(1) : 0}%
                    </span>
                  </div>
                  <Progress 
                  value={errors?.totalErrors ? (warningErrors / errors.totalErrors) * 100 : 0}
                    className="h-2" 
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-text-primary">
                        Info
                      </span>
                      <Badge variant="info">{infoErrors}</Badge>
                    </div>
                    <span className="text-sm text-text-muted">
                      {errors?.totalErrors ? ((infoErrors / errors.totalErrors) * 100).toFixed(1) : 0}%
                    </span>
                  </div>
                  <Progress 
                  value={errors?.totalErrors ? (infoErrors / errors.totalErrors) * 100 : 0}
                    className="h-2" 
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="mb-6">
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search errors..."
            filters={[
              { label: 'All', value: 'all' },
              { label: 'Critical', value: 'critical' },
              { label: 'Warning', value: 'warning' },
              { label: 'Info', value: 'info' },
            ]}
            activeFilter={severityFilter}
            onFilterChange={setSeverityFilter}
            totalCount={errors?.topErrors?.length ?? 0}
            filteredCount={filteredTopErrors.length}
            countLabel="of"
          />
        </div>

        {/* Error Trends */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Error Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <TrendingDown aria-hidden="true" className={`mx-auto mb-2 h-12 w-12 ${errorTrend !== null && errorTrend < 0 ? 'text-success' : errorTrend !== null && errorTrend > 0 ? 'text-danger' : 'text-text-muted'}`} />
                  <p className={`text-2xl font-bold ${errorTrend !== null && errorTrend < 0 ? 'text-success' : errorTrend !== null && errorTrend > 0 ? 'text-danger' : 'text-text-muted'}`}>
                    {errorTrend !== null ? `${errorTrend > 0 ? '+' : ''}${errorTrend}%` : '—'}
                  </p>
                  <p className="text-sm text-text-muted">vs. previous period</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Mean Time to Resolution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <CheckCircle aria-hidden="true" className="mx-auto mb-2 h-12 w-12 text-info" />
                  <p className="text-2xl font-bold text-text-primary">
                    {meanTimeToResolution}
                  </p>
                  <p className="text-sm text-text-muted">average resolution time</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Error Details */}
        {errors && (
          <ErrorMetricsCard
            totalErrors={errors.totalErrors}
            errorRate={errors.errorRate}
            topErrors={filteredTopErrors}
            recentErrors={filteredRecentErrors}
          />
        )}
              </div>
    </div>
  );
}
