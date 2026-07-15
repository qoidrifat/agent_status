"use client";

import { useMemo, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Clock, Zap, TrendingDown, Activity, BarChart3 } from "lucide-react";

export default function LatencyPage() {
  const {
    latency,
    providers,
    selectedTimeRange,
    setLatency,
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

  const getLatencyStatus = (ms: number) => {
    if (ms < 100) return { variant: "success" as const, label: "Excellent" };
    if (ms < 300) return { variant: "info" as const, label: "Good" };
    if (ms < 1000) return { variant: "warning" as const, label: "Moderate" };
    return { variant: "danger" as const, label: "Slow" };
  };

  const p50Status = getLatencyStatus(latency?.p50 || 0);
  const p95Status = getLatencyStatus(latency?.p95 || 0);
  const p99Status = getLatencyStatus(latency?.p99 || 0);

  // Derive latency distribution from percentiles (P50, P95, P99)
  // Each percentile bucket contributes its range to the right bucket.
  const distribution = useMemo(() => {
    if (!latency) return null;
    const { p50, p95, p99 } = latency;

    const bucket = (ms: number) => {
      if (ms < 100) return 'fast' as const;
      if (ms < 300) return 'good' as const;
      if (ms < 1000) return 'moderate' as const;
      return 'slow' as const;
    };

    const dist = { fast: 0, good: 0, moderate: 0, slow: 0 };
    dist[bucket(p50)] += 50;   // P0–P50
    dist[bucket(p95)] += 45;   // P50–P95
    dist[bucket(p99)] += 4;    // P95–P99
    dist.slow += 1;             // P99–P100 (long-tail outliers)

    return dist;
  }, [latency]);

  // Fastest providers by response time
  const fastestProviders = useMemo(() => {
    return [...providers]
      .sort((a, b) => a.responseTime - b.responseTime)
      .slice(0, 5);
  }, [providers]);

  return (
    <div className="h-full">
      <TopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <div className="p-5">
                {/* Page Header */}
        <div className="mb-5">
          <h1 className="text-h1 mb-2">Latency Monitoring</h1>
          <p className="text-body text-text-secondary">
            Track API response times and performance metrics
          </p>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Average Latency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {latency?.avgLatency.toFixed(0) || 0}ms
                </div>
                <Clock aria-hidden="true" className="h-8 w-8 text-accent-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                P50 (Median)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {latency?.p50.toFixed(0) || 0}ms
                </div>
                <Badge variant={p50Status.variant} dot>
                  {p50Status.label}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                P95
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {latency?.p95.toFixed(0) || 0}ms
                </div>
                <Badge variant={p95Status.variant} dot>
                  {p95Status.label}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                P99
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {latency?.p99.toFixed(0) || 0}ms
                </div>
                <Badge variant={p99Status.variant} dot>
                  {p99Status.label}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Latency Distribution — derived from P50/P95/P99 */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Latency Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              {distribution ? (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-text-primary">
                        Fast (&lt;100ms)
                      </span>
                      <span className="text-sm text-text-muted">
                        {distribution.fast}%
                      </span>
                    </div>
                    <Progress value={distribution.fast} className="h-2" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-text-primary">
                        Good (100–300ms)
                      </span>
                      <span className="text-sm text-text-muted">
                        {distribution.good}%
                      </span>
                    </div>
                    <Progress value={distribution.good} className="h-2" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-text-primary">
                        Moderate (300–1000ms)
                      </span>
                      <span className="text-sm text-text-muted">
                        {distribution.moderate}%
                      </span>
                    </div>
                    <Progress value={distribution.moderate} className="h-2" />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-text-primary">
                        Slow (&gt;1000ms)
                      </span>
                      <span className="text-sm text-text-muted">
                        {distribution.slow}%
                      </span>
                    </div>
                    <Progress value={distribution.slow} className="h-2" />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <BarChart3 aria-hidden="true" className="mb-2 h-8 w-8 text-text-muted" />
                  <p className="text-sm text-text-muted">
                    No latency data available yet
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Performance Insights */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Fastest Providers</CardTitle>
            </CardHeader>
            <CardContent>
              {fastestProviders.length > 0 ? (
                <div className="space-y-4">
                  {fastestProviders.map((provider, idx) => (
                    <div key={provider.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Zap aria-hidden="true" className="h-4 w-4 text-success" />
                        <span className="text-sm font-medium text-text-primary">
                          {provider.name}
                        </span>
                      </div>
                      <Badge variant="success">{provider.responseTime.toFixed(0)}ms</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Activity aria-hidden="true" className="mb-2 h-8 w-8 text-text-muted" />
                  <p className="text-sm text-text-muted">No provider data available</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Slowest Requests</CardTitle>
            </CardHeader>
            <CardContent>
              {latency?.slowestRequests && latency.slowestRequests.length > 0 ? (
                <div className="space-y-4">
                  {latency.slowestRequests.slice(0, 5).map((request, idx) => (
                    <div key={`${request.model}-${idx}`} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <TrendingDown aria-hidden="true" className="h-4 w-4 text-danger" />
                        <span className="text-sm font-medium text-text-primary">
                          {request.model}
                        </span>
                      </div>
                      <Badge variant="danger">{request.duration.toFixed(0)}ms</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Activity aria-hidden="true" className="mb-2 h-8 w-8 text-text-muted" />
                  <p className="text-sm text-text-muted">No slow requests detected</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
              </div>
    </div>
  );
}
