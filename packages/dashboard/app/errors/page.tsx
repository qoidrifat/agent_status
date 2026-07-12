"use client";

import { useEffect, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getErrorMetrics } from "@/lib/api";
import { ErrorMetricsCard } from "@/components/error-metrics-card";
import { TopBar } from "@/components/layout/top-bar";
import { PageSkeleton } from "@/components/page-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);

    try {
      const errorsData = await getErrorMetrics(selectedTimeRange);
      setErrors({
        totalErrors: errorsData.totalErrors,
        errorRate: errorsData.errorRate,
        topErrors: errorsData.topErrors.map(e => ({
          message: e.message,
          count: e.count,
          lastOccurred: new Date(e.lastOccurred),
        })),
        recentErrors: errorsData.recentErrors.map(e => ({
          message: e.message,
          timestamp: new Date(e.timestamp),
          severity: 'high' as const,
        })),
      });
    } catch (error) {
      console.error("Failed to fetch errors:", error);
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

  const showSkeleton = isLoading && errors === null;

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

      <div className="p-5">
        {showSkeleton ? <PageSkeleton /> : (<>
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
                  95%
                </div>
                <CheckCircle aria-hidden="true" className="h-8 w-8 text-success" />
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

        {/* Error Trends */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Error Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center py-8">
                <div className="text-center">
                  <TrendingDown aria-hidden="true" className="mx-auto mb-2 h-12 w-12 text-success" />
                  <p className="text-2xl font-bold text-success">
                    -15%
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
                    24h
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
            topErrors={errors.topErrors}
            recentErrors={errors.recentErrors}
          />
        )}
        </>)}
      </div>
    </div>
  );
}
