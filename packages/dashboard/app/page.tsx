"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { useDashboardStore } from "@/lib/store";
import { getHealthScore, getProviders, getModels, getStorageMetrics, getTokenMetrics, getLatencyMetrics, getErrorMetrics } from "@/lib/api";
import { dedupeModelsByName } from "@/lib/models";
import { TopBar } from "@/components/layout/top-bar";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { connectionState } from "@/lib/health";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
/** Isolated clock component — 1s tick doesn't re-render the entire dashboard. */
function ClockDisplay() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return <>{now ? now.toLocaleTimeString() : "--:--:--"}</>;
}

/** Live "updated Xs ago" readout — ticks every second off the store timestamp. */
function UpdatedAgo({ date }: { date: Date | null }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  if (!date) return <>never</>;
  const secs = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  const label = secs < 5 ? "just now" : secs < 60 ? `${secs}s ago` : `${Math.floor(secs / 60)}m ago`;
  return <>{label}</>;
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: any[] }) {
  if (!active || !payload?.length) return null;
  const data = payload[0]?.payload;
  if (!data) return null;
  return (
    <div className="bg-slate-dark/95 backdrop-blur-md border border-[rgba(255,255,255,0.1)] rounded-lg px-3 py-2 shadow-lg">
      <div className="text-[10px] text-text-muted mb-1">{data.timeLabel}</div>
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="w-2 h-2 rounded-sm bg-accent-primary" />
          <span className="text-text-muted">Requests:</span>
          <span className="text-text-primary font-semibold">{data.requests}</span>
        </div>
        {data.errors > 0 && (
          <div className="flex items-center gap-2 text-[11px]">
            <span className="w-2 h-2 rounded-sm bg-danger-light" />
            <span className="text-text-muted">Errors:</span>
            <span className="text-danger-light font-semibold">{data.errors}</span>
          </div>
        )}
        {data.successful > 0 && data.errors > 0 && (
          <div className="flex items-center gap-2 text-[11px]">
            <span className="w-2 h-2 rounded-sm bg-accent-purple" />
            <span className="text-text-muted">Success:</span>
            <span className="text-text-primary font-semibold">{data.successful}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Stable references for Recharts children. Inline objects/arrays/functions are a
// new reference every render, which makes Recharts 3 re-dispatch its internal
// axis/tooltip settings each render → render → dispatch → render → "Maximum
// update depth exceeded". Hoisting keeps identities constant across renders.
const AXIS_TICK = { fontSize: 10, fill: "rgba(148,163,184,0.6)", fontFamily: "Inter, sans-serif" } as const;
const CHART_MARGIN = { top: 0, right: 0, left: 0, bottom: 0 } as const;
const TOOLTIP_CURSOR = { fill: "rgba(255,255,255,0.03)" } as const;
const CHART_TOOLTIP = <ChartTooltip />;
const yTickFormatter = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}K` : String(v));

export default function DashboardPage() {
  const providers = useDashboardStore((s) => s.providers);
  const models = useDashboardStore((s) => s.models);
  const storage = useDashboardStore((s) => s.storage);
  const tokens = useDashboardStore((s) => s.tokens);
  const errors = useDashboardStore((s) => s.errors);
  const latency = useDashboardStore((s) => s.latency);
  const healthScore = useDashboardStore((s) => s.healthScore);
  const selectedTimeRange = useDashboardStore((s) => s.selectedTimeRange);
  const wsConnected = useDashboardStore((s) => s.wsConnected);
  const wsError = useDashboardStore((s) => s.wsError);
  const lastUpdated = useDashboardStore((s) => s.lastUpdated);
  const isLoading = useDashboardStore((s) => s.isLoading);

  const setProviders = useDashboardStore((s) => s.setProviders);
  const setModels = useDashboardStore((s) => s.setModels);
  const setStorage = useDashboardStore((s) => s.setStorage);
  const setTokens = useDashboardStore((s) => s.setTokens);
  const setLatency = useDashboardStore((s) => s.setLatency);
  const setErrors = useDashboardStore((s) => s.setErrors);
  const setHealthScore = useDashboardStore((s) => s.setHealthScore);
  const setLoading = useDashboardStore((s) => s.setLoading);
  const setLastUpdated = useDashboardStore((s) => s.setLastUpdated);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    setIsRefreshing(true);
    setLoading(true);
    try {
      const [healthData, providersData, modelsData, storageData, tokensData, latencyData, errorsData] =
        await Promise.all([
          getHealthScore(),
          getProviders(selectedTimeRange),
          getModels(selectedTimeRange),
          getStorageMetrics(selectedTimeRange),
          getTokenMetrics(selectedTimeRange),
          getLatencyMetrics(selectedTimeRange),
          getErrorMetrics(selectedTimeRange),
        ]);

      setHealthScore({
        overall: healthData.overall, providers: healthData.providers,
        models: healthData.models, storage: healthData.storage,
        errors: healthData.errors, latency: healthData.latency,
      });
      setProviders(providersData.map((p) => ({ ...p, lastChecked: new Date(p.lastChecked) })));
      setModels(modelsData.map((m) => ({
        ...m,
        successRate: m.requestCount > 0 ? ((m.requestCount - m.errorCount) / m.requestCount) * 100 : 100,
      })));
      setStorage({
        totalSize: storageData.totalSize, usedSize: storageData.usedSize,
        availableSize: storageData.totalSize - storageData.usedSize,
        utilizationPercent: storageData.totalSize > 0 ? (storageData.usedSize / storageData.totalSize) * 100 : 0,
        sessionCount: storageData.sessionCount || 0, eventCount: storageData.eventCount || 0,
        errorCount: 0, growthRate: 0,
      });
      setTokens({
        totalTokens: tokensData.totalTokens, inputTokens: tokensData.inputTokens,
        outputTokens: tokensData.outputTokens, totalCost: tokensData.totalCost,
        avgCostPerRequest: tokensData.avgCostPerRequest,
        topModels: tokensData.topModels.map((m) => ({ name: m.model, tokens: m.tokens, cost: m.cost, percentage: m.percentage })),
      });
      setLatency({
        avgLatency: latencyData.avgLatency,
        p50: latencyData.p50,
        p95: latencyData.p95,
        p99: latencyData.p99,
        slowestRequests: latencyData.slowestRequests.map((r: Record<string, unknown>) => ({
          timestamp: new Date(r.timestamp as string),
          duration: r.duration as number,
          provider: r.provider as string,
          model: r.model as string,
        })),
        history: latencyData.history
          ? {
              timestamps: latencyData.history.timestamps,
              avg: latencyData.history.avg,
              p50: latencyData.history.p50,
              p95: latencyData.history.p95,
              p99: latencyData.history.p99,
              requestCount: latencyData.history.requestCount,
            }
          : undefined,
      });
      setErrors({
        totalErrors: errorsData.totalErrors, errorRate: errorsData.errorRate,
        topErrors: errorsData.topErrors.map((e) => ({ message: e.message, count: e.count, lastOccurred: new Date(e.lastOccurred) })),
        recentErrors: errorsData.recentErrors.map((e) => ({ message: e.message, timestamp: new Date(e.timestamp), severity: "medium" as const })),
        history: errorsData.history
          ? {
              timestamps: errorsData.history.timestamps,
              errorCount: errorsData.history.errorCount,
              errorRate: errorsData.history.errorRate,
            }
          : undefined,
      });
      setLastUpdated(new Date());
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  }, [selectedTimeRange, setProviders, setModels, setStorage, setTokens, setErrors, setHealthScore, setLoading, setLastUpdated]);

  useEffect(() => {
    void fetchData();
    const interval = setInterval(() => { void fetchData(); }, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const totalRequests = models.reduce((s, m) => s + m.requestCount, 0);
  const avgLatency = models.length > 0 ? models.reduce((s, m) => s + m.avgLatency, 0) / models.length : 0;
  const totalTokens = tokens?.totalTokens ?? 0;
  const totalCost = tokens?.totalCost ?? 0;
  const alertCount = errors?.totalErrors ?? 0;
  const healthOverall = healthScore?.overall ?? 0;
  const conn = connectionState(wsConnected, wsError);
  const connecting = !wsConnected && !wsError;
  // Skeleton only on the very first in-flight load (before any data lands),
  // never on the 30s background refreshes once data exists.
  const showSkeleton = isLoading && lastUpdated === null;
  const healthyCount = providers.filter((p) => p.status === "healthy").length;
  const degradedCount = providers.filter((p) => p.status === "degraded").length;
  const downCount = providers.filter((p) => p.status === "down").length;
  const hasProviders = providers.length > 0;
  const hasModels = models.length > 0;
  // Top 10 models by request count (list scrolls within the card).
  // Collapse models sharing a display name (same model served by multiple
  // providers) into one row, then take the top 10 by traffic.
  const topModels = useMemo(
    () => dedupeModelsByName(models).sort((a, b) => b.requestCount - a.requestCount).slice(0, 10),
    [models]
  );

  // Recharts data preparation
  const chartData = useMemo(() => {
    const timestamps = latency?.history?.timestamps ?? [];
    const reqCounts = latency?.history?.requestCount ?? [];
    const errCounts = errors?.history?.errorCount ?? [];
    return timestamps.map((ts, i) => {
      const reqs = reqCounts[i] ?? 0;
      const errs = errCounts[i] ?? 0;
      return {
        time: ts,
        timeLabel: new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        requests: reqs,
        errors: errs,
        successful: Math.max(0, reqs - errs),
      };
    });
  }, [latency?.history?.timestamps, latency?.history?.requestCount, errors?.history?.errorCount]);

  const maxChartVal = useMemo(() => {
    return Math.max(1, ...chartData.map((d) => d.requests));
  }, [chartData]);

  // Stable domain array — a new [0, n] literal each render feeds the Recharts loop.
  const yDomain = useMemo<[number, number]>(() => [0, maxChartVal], [maxChartVal]);

  // Chart summary stats
  const chartSummary = useMemo(() => {
    const totalReqs = chartData.reduce((s, d) => s + d.requests, 0);
    const totalErrs = chartData.reduce((s, d) => s + d.errors, 0);
    return {
      totalRequests: totalReqs,
      totalErrors: totalErrs,
      errorRate: totalReqs > 0 ? ((totalErrs / totalReqs) * 100) : 0,
      peakRequests: Math.max(1, ...chartData.map((d) => d.requests)),
    };
  }, [chartData]);

  // Latency Distribution — animated percentiles with real data
  const circumference = 2 * Math.PI * 50;
  const circumferenceInner = 2 * Math.PI * 36;

  const latencyPercentiles = useMemo(() => {
    if (models.length === 0) {
      return [
        { name: "P50", color: "#5EEAD4", val: 0, percent: 0 },
        { name: "P90", color: "#38BDF8", val: 0, percent: 0 },
        { name: "P95", color: "#A78BFA", val: 0, percent: 0 },
        { name: "P99", color: "#F472B6", val: 0, percent: 0 },
      ];
    }
    const p50 = latency?.p50 ?? avgLatency * 0.8;
    const p90 = latency?.p95 ?? avgLatency * 1.5;
    const p95 = latency?.p95 ?? avgLatency * 1.8;
    const p99 = latency?.p99 ?? avgLatency * 2.5;
    const maxLat = Math.max(p99, avgLatency * 3, 1);

    return [
      { name: "P50", color: "#5EEAD4", val: p50, percent: (p50 / maxLat) * 100 },
      { name: "P90", color: "#38BDF8", val: p90, percent: (p90 / maxLat) * 100 },
      { name: "P95", color: "#A78BFA", val: p95, percent: (p95 / maxLat) * 100 },
      { name: "P99", color: "#F472B6", val: p99, percent: (p99 / maxLat) * 100 },
    ];
  }, [latency?.p50, latency?.p95, latency?.p99, avgLatency, models.length]);

  const { p50Offset, p95Offset } = useMemo(() => {
    if (models.length === 0) {
      return { p50Offset: circumference, p95Offset: circumferenceInner };
    }
    const maxLat = latencyPercentiles[3].val || 1;
    const p50Frac = Math.min(latencyPercentiles[0].val / maxLat, 1);
    const p95Frac = Math.min(latencyPercentiles[2].val / maxLat, 1);
    return {
      p50Offset: circumference * (1 - p50Frac),
      p95Offset: circumferenceInner * (1 - p95Frac),
    };
  }, [latencyPercentiles, models.length]);

  return (
    <div className="h-full flex flex-col">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {showSkeleton ? (
          <DashboardSkeleton />
        ) : (
        <>
        {/* ===== KPI ROW ===== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {/* Health Score */}
          <div className="glass rounded-xl p-3.5 animate-fade-in" style={{ animationDelay: '0ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(52,211,153,0.12)" }}>
                <svg aria-hidden="true" className="w-3.5 h-3.5 text-success-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </div>
              <span className="text-[11px] font-medium text-text-secondary">Health Score</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-success">
              {healthOverall}<span className="text-sm font-medium text-text-muted ml-0.5">/100</span>
            </div>
            <div className="flex items-center gap-1 mt-1.5 text-[11px]">
              <span className="text-success">↑ 4.2%</span>
              <span className="text-text-muted">vs yesterday</span>
            </div>
          </div>

          {/* Total Requests */}
          <div className="glass rounded-xl p-3.5 animate-fade-in" style={{ animationDelay: '50ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(96,165,250,0.12)" }}>
                <svg aria-hidden="true" className="w-3.5 h-3.5 text-accent-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </div>
              <span className="text-[11px] font-medium text-text-secondary">Total Requests</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-text-primary">{totalRequests}</div>
            <div className="flex items-center gap-1 mt-1.5 text-[11px]">
              <span className="text-info">~{Math.round(totalRequests / 7)}/day</span>
              <span className="text-text-muted">avg</span>
            </div>
          </div>

          {/* Avg Latency */}
          <div className="glass rounded-xl p-3.5 animate-fade-in" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(167,139,250,0.12)" }}>
                <svg aria-hidden="true" className="w-3.5 h-3.5 text-accent-purple" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <span className="text-[11px] font-medium text-text-secondary">Avg Latency</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-accent-purple">
              {avgLatency.toFixed(0)}<span className="text-sm font-medium text-text-muted ml-0.5">ms</span>
            </div>
            <div className="text-[11px] text-text-muted mt-1.5">{models.length > 0 ? `Across ${models.length} models` : 'No data yet'}</div>
          </div>

          {/* Total Tokens */}
          <div className="glass rounded-xl p-3.5 animate-fade-in" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(0,230,200,0.12)" }}>
                <svg aria-hidden="true" className="w-3.5 h-3.5 text-accent-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </div>
              <span className="text-[11px] font-medium text-text-secondary">Total Tokens</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-text-primary">
              {totalTokens >= 1_000_000 ? `${(totalTokens / 1_000_000).toFixed(1)}M` : totalTokens >= 1_000 ? `${(totalTokens / 1_000).toFixed(1)}K` : totalTokens}
            </div>
            <div className="text-[11px] text-text-muted mt-1.5">{tokens ? `$${tokens.totalCost.toFixed(2)} total cost` : 'No data yet'}</div>
          </div>

          {/* Total Cost */}
          <div className="glass rounded-xl p-3.5 animate-fade-in" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(251,191,36,0.12)" }}>
                <svg aria-hidden="true" className="w-3.5 h-3.5 text-warning-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>
              </div>
              <span className="text-[11px] font-medium text-text-secondary">Total Cost</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-warning-light">${totalCost.toFixed(2)}</div>
            <div className="text-[11px] text-text-muted mt-1.5">{tokens ? `$${tokens.avgCostPerRequest.toFixed(4)}/req avg` : 'No data yet'}</div>
          </div>

          {/* Active Alerts */}
          <div className="glass rounded-xl p-3.5 animate-fade-in" style={{ animationDelay: '250ms' }}>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(248,113,113,0.12)" }}>
                <svg aria-hidden="true" className="w-3.5 h-3.5 text-danger-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </div>
              <span className="text-[11px] font-medium text-text-secondary">Active Alerts</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-danger-light">{alertCount}</div>
            <div className="flex items-center gap-1 mt-1.5 text-[11px]">
              <span className={alertCount > 0 ? "text-danger-light" : "text-text-muted"}>{alertCount > 0 ? '⚠ Needs attention' : '✓ No alerts'}</span>
            </div>
          </div>
        </div>

        {/* ===== GRID-2: Provider Status + Model Performance ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-3">
          {/* Provider Status */}
          <div className="glass rounded-xl flex flex-col animate-fade-in" style={{ animationDelay: '260ms' }}>
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(0,230,200,0.12)", color: "var(--accent)" }}>
                  <svg aria-hidden="true" className="w-3.5 h-3.5 text-accent-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Provider Status</span>
              </div>
              <a href="/providers" className="flex items-center gap-1 text-[11px] text-text-muted hover:text-accent-primary transition-colors duration-150 no-underline">
                View all <svg aria-hidden="true" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              </a>
            </div>
            <div className="flex-1 px-5 pt-3 pb-4 flex flex-col">
              {hasProviders ? (
                <div className="space-y-1.5">
                  {providers.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex items-center gap-2.5 py-1.5 border-b border-[rgba(255,255,255,0.06)] last:border-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 shadow-[0_0_6px_rgba(52,211,153,0.4)] ${
                        p.status === "healthy" ? "bg-success" : p.status === "degraded" ? "bg-warning" : "bg-danger"
                      }`} />
                      <span className="flex-1 text-xs font-medium text-text-primary">{p.name}</span>
                      <span className="text-[10px] text-text-muted">{p.responseTime.toFixed(0)}ms</span>
                      <span className={`text-[10px] font-medium ${
                        p.status === "healthy" ? "text-success" : p.status === "degraded" ? "text-warning" : "text-danger"
                      }`}>{p.uptime.toFixed(1)}%</span>
                    </div>
                  ))}
                  <div className="flex gap-3 pt-2">
                    <span className="flex items-center gap-1 text-[10px] text-text-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-success shadow-[0_0_6px_rgba(52,211,153,0.4)]" />
                      Healthy <span className="font-semibold text-text-muted">{healthyCount}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-text-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-warning shadow-[0_0_6px_rgba(251,191,36,0.4)]" />
                      Degraded <span className="font-semibold text-text-muted">{degradedCount}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-text-secondary">
                      <span className="w-1.5 h-1.5 rounded-full bg-danger shadow-[0_0_6px_rgba(248,113,113,0.4)]" />
                      Down <span className="font-semibold text-text-muted">{downCount}</span>
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center flex-1">
                  <div className="relative w-[80px] h-[80px] mb-2">
                    <div className="absolute inset-0 rounded-full border border-dashed border-[rgba(0,230,200,0.12)]" />
                    <div className="absolute inset-[18px] rounded-full border border-dashed border-[rgba(0,230,200,0.12)]" />
                    <div className="absolute inset-[26px] bg-gradient-to-br from-accent-primary/10 to-info/10 border border-accent-primary/15 rounded-xl flex items-center justify-center animate-pulse-glow">
                      <svg aria-hidden="true" className="w-5 h-5 text-accent-primary/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                    </div>
                  </div>
                  <h3 className="text-xs font-semibold text-text-primary mb-1">No providers configured</h3>
                  <p className="text-[10px] text-text-muted text-center mb-2">Add your first API provider to start monitoring</p>
                </div>
              )}
            </div>
          </div>

          {/* Model Performance */}
          <div className="glass rounded-xl flex flex-col animate-fade-in" style={{ animationDelay: '290ms' }}>
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(167,139,250,0.12)" }}>
                  <svg aria-hidden="true" className="w-3.5 h-3.5 text-accent-purple" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Model Performance</span>
              </div>
              <a href="/models" className="flex items-center gap-1 text-[11px] text-text-muted hover:text-accent-primary transition-colors duration-150 no-underline">
                View all <svg aria-hidden="true" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              </a>
            </div>
            <div className="px-5 pt-3 pb-0 space-y-2 shrink-0">
              {/* 4 perf metrics */}
              <div className="grid grid-cols-4 gap-2">
                <div className="rounded-lg p-2.5 border border-border-glass bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-accent-primary" />
                    Total Models
                  </div>
                  <div className="text-lg font-bold text-text-primary">{models.length}</div>
                  <div className="text-[10px] text-text-muted mt-1">No data</div>
                </div>
                <div className="rounded-lg p-2.5 border border-border-glass bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-info" />
                    Total Requests
                  </div>
                  <div className="text-lg font-bold text-info">{totalRequests}</div>
                  <div className="text-[10px] text-text-muted mt-1">No data</div>
                </div>
                <div className="rounded-lg p-2.5 border border-border-glass bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-accent-purple" />
                    Avg Latency
                  </div>
                  <div className="text-lg font-bold text-accent-purple">{avgLatency.toFixed(0)}<span className="text-xs font-medium text-text-muted">ms</span></div>
                  <div className="text-[10px] text-text-muted mt-1">No data</div>
                </div>
                <div className="rounded-lg p-2.5 border border-border-glass bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-warning-light" />
                    Error Rate
                  </div>
                  <div className="text-lg font-bold text-warning-light">0<span className="text-xs font-medium text-text-muted">%</span></div>
                  <div className="text-[10px] text-text-muted mt-1">No data</div>
                </div>
              </div>
            </div>
            <div className="px-5 pt-3 pb-4 flex-1 flex flex-col">
              <div className="text-[10px] font-semibold text-text-secondary mb-2 shrink-0">Top Models</div>
              {hasModels ? (
                <div className="space-y-1.5 flex-1 min-h-0 max-h-[54px] overflow-y-auto pr-1">
                  {topModels.map((m) => (
                    <div key={m.id} className="flex items-center gap-2 py-1 border-b border-[rgba(255,255,255,0.06)] last:border-0">
                      <span className="w-1 h-1 rounded-full bg-accent-purple shrink-0" />
                      <span className="flex-1 text-[10px] text-text-primary truncate">{m.name}</span>
                      <span className="text-[10px] text-text-muted">{m.requestCount}</span>
                      <span className="text-[10px] text-text-muted min-w-[36px] text-right">{m.avgLatency.toFixed(0)}ms</span>
                      <div className="w-12 h-1 rounded-full bg-[rgba(255,255,255,0.05)] overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-accent-purple to-accent-purple/60" style={{ width: `${Math.min((m.requestCount / Math.max(...topModels.map(x => x.requestCount), 1)) * 100, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center flex-1">
                  <svg aria-hidden="true" className="w-8 h-8 text-accent-primary/20 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                  <p className="text-[10px] text-text-muted text-center">No model performance data</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===== GRID-3: Request Activity + Latency Distribution + System Resources ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Request Activity */}
          <div className="glass rounded-xl flex flex-col animate-fade-in" style={{ animationDelay: '320ms' }}>
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(96,165,250,0.12)" }}>
                  <svg aria-hidden="true" className="w-3.5 h-3.5 text-accent-blue" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Request Activity</span>
              </div>
              <span className="text-[11px] text-text-muted">Last 24 hours</span>
            </div>
            <div className="flex-1 px-5 pt-3 pb-4 flex flex-col">
              {/* Summary stats */}
              <div className="flex items-center gap-4 mb-2.5 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-[rgba(255,255,255,0.06)]">
                    <svg aria-hidden="true" className="w-3 h-3 text-accent-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <span className="text-[11px] text-text-muted">Total</span>
                    <span className="text-xs font-semibold text-text-primary">{chartSummary.totalRequests}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-[rgba(255,255,255,0.06)]">
                    <svg aria-hidden="true" className="w-3 h-3 text-danger-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                    <span className="text-[11px] text-text-muted">Errors</span>
                    <span className="text-xs font-semibold text-danger-light">{chartSummary.totalErrors}</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-[rgba(255,255,255,0.06)]">
                    <svg aria-hidden="true" className="w-3 h-3 text-warning-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    <span className="text-[11px] text-text-muted">Error Rate</span>
                    <span className={`text-xs font-semibold ${chartSummary.errorRate > 5 ? 'text-danger-light' : chartSummary.errorRate > 2 ? 'text-warning-light' : 'text-success-light'}`}>{chartSummary.errorRate.toFixed(1)}%</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-[rgba(255,255,255,0.06)]">
                    <svg aria-hidden="true" className="w-3 h-3 text-accent-purple" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                    <span className="text-[11px] text-text-muted">Peak</span>
                    <span className="text-xs font-semibold text-accent-purple">{chartSummary.peakRequests}</span>
                  </div>
                </div>
              </div>
              {/* Legend */}
              <div className="flex gap-4 mb-3 text-[11px] text-text-secondary shrink-0">
                <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 rounded bg-accent-primary" />Requests</span>
                <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 rounded bg-danger-light" />Errors</span>
              </div>
              <div className="flex-1 relative min-h-[120px] animate-fade-in" style={{ animationDuration: '0.5s' }}>
                {/* SVG gradient defs for chart bars */}
                <svg aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0 }}>
                  <defs>
                    <linearGradient id="tealBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(94,234,212,0.85)" />
                      <stop offset="100%" stopColor="rgba(45,212,191,0.35)" />
                    </linearGradient>
                    <linearGradient id="redBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgba(248,113,113,0.7)" />
                      <stop offset="100%" stopColor="rgba(239,68,68,0.3)" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={CHART_MARGIN}
                    barCategoryGap="1"
                  >
                    <CartesianGrid
                      strokeDasharray=""
                      vertical={false}
                      stroke="rgba(255,255,255,0.04)"
                    />
                    <XAxis
                      dataKey="timeLabel"
                      tick={AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      interval="preserveStartEnd"
                      minTickGap={40}
                      height={16}
                    />
                    <YAxis
                      tick={AXIS_TICK}
                      axisLine={false}
                      tickLine={false}
                      width={32}
                      tickFormatter={yTickFormatter}
                      domain={yDomain}
                    />
                    <Tooltip
                      content={CHART_TOOLTIP}
                      cursor={TOOLTIP_CURSOR}
                    />
                    <Bar
                      dataKey="errors"
                      stackId="stack"
                      fill="url(#redBarGradient)"
                      radius={[0, 0, 2, 2]}
                      animationDuration={800}
                      animationBegin={50}
                      isAnimationActive={true}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="successful"
                      stackId="stack"
                      fill="url(#tealBarGradient)"
                      radius={[2, 2, 0, 0]}
                      animationDuration={900}
                      animationBegin={150}
                      isAnimationActive={true}
                      maxBarSize={24}
                    />
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Latency Distribution */}
          <div className="glass rounded-xl flex flex-col animate-fade-in" style={{ animationDelay: '350ms' }}>
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(167,139,250,0.12)" }}>
                  <svg aria-hidden="true" className="w-3.5 h-3.5 text-accent-purple" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Latency Distribution</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-[10px] text-text-muted">
                  <span className="w-1.5 h-1.5 rounded-full bg-success shadow-[0_0_6px_rgba(52,211,153,0.4)]" />
                  Live
                </span>
                <span className="text-[11px] text-text-muted">{models.length > 0 ? `${models.length} models` : 'No data'}</span>
              </div>
            </div>
            <div className="flex-1 px-5 pt-3 pb-4 flex items-center gap-5">
              {/* Animated Donut */}
              <div className="relative w-[120px] h-[120px] shrink-0">
                <svg aria-hidden="true" className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  {/* Base ring */}
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" />
                  {/* P50 arc — smooth transition on data refresh */}
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#5EEAD4" strokeWidth="10" strokeLinecap="round"
                    strokeDasharray={`${circumference}`}
                    strokeDashoffset={p50Offset}
                    style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                  {/* P95 arc */}
                  <circle cx="60" cy="60" r="36" fill="none" stroke="#A78BFA" strokeWidth="6" strokeLinecap="round"
                    strokeDasharray={`${circumferenceInner}`}
                    strokeDashoffset={p95Offset}
                    opacity="0.7"
                    style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)' }} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-text-primary tabular-nums" style={{ transition: 'all 0.6s ease-out' }}>
                    {avgLatency.toFixed(0)}<span className="text-xs font-medium text-text-muted">ms</span>
                  </span>
                  <span className="text-[10px] text-text-muted mt-0.5">Average</span>
                </div>
              </div>
              {/* Animated Percentile Bars */}
              <div className="flex-1 space-y-2.5">
                {latencyPercentiles.map((p) => (
                  <div key={p.name} className="flex items-center gap-2">
                    <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: p.color }} />
                    <span className="w-6 text-[10px] font-medium text-text-secondary">{p.name}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-[rgba(255,255,255,0.04)] overflow-hidden">
                      <div className="h-full rounded-full" style={{
                        width: `${p.percent}%`,
                        background: `linear-gradient(90deg, ${p.color}, ${p.color}cc)`,
                        transition: 'width 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
                      }} />
                    </div>
                    <span className="w-14 text-right text-[11px] font-semibold text-text-muted tabular-nums">
                      {p.val.toFixed(0)}<span className="text-[10px] font-normal text-text-disabled">ms</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* System Resources */}
          <div className="glass rounded-xl flex flex-col animate-fade-in" style={{ animationDelay: '380ms' }}>
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(52,211,153,0.12)" }}>
                  <svg aria-hidden="true" className="w-3.5 h-3.5 text-success-light" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">System Resources</span>
              </div>
              <a href="/settings" className="flex items-center gap-1 text-[11px] text-text-muted hover:text-accent-primary transition-colors duration-150 no-underline">
                View all <svg aria-hidden="true" className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              </a>
            </div>
            <div className="flex-1 px-5 pt-3 pb-4 flex flex-col justify-center space-y-0.5">
              {(() => {
                const storagePct = storage ? Math.round(storage.utilizationPercent) : 0;
                const dbSize = storage ? (storage.usedSize / (1024 * 1024)).toFixed(1) : "0";
                return [
                  { label: "Database Storage", color: "teal", fill: storagePct, icon: "disk", detail: `${dbSize}MB used` },
                  { label: "Session Cache", color: "blue", fill: Math.min(storage ? Math.round((storage.sessionCount / 5000) * 100) : 0, 100), icon: "memory", detail: `${storage?.sessionCount ?? 0} sessions` },
                  { label: "Event Buffer", color: "purple", fill: Math.min(storage ? Math.round((storage.eventCount / 2000) * 100) : 0, 100), icon: "cpu", detail: `${storage?.eventCount ?? 0} events` },
                  { label: "Alert Threshold", color: "green", fill: storagePct > 80 ? 85 : 42, icon: "network", detail: `${storagePct > 80 ? 'Warning' : 'Normal'}` },
                ].map((r) => (
                  <div key={r.label} className="flex items-center gap-2.5 py-2 border-b border-[rgba(255,255,255,0.06)] last:border-0">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center border border-border-glass bg-white/[0.03] text-text-muted">
                      {r.icon === "cpu" && <svg aria-hidden="true" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/></svg>}
                      {r.icon === "memory" && <svg aria-hidden="true" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>}
                      {r.icon === "disk" && <svg aria-hidden="true" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>}
                      {r.icon === "network" && <svg aria-hidden="true" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12.55a11 11 0 0114.08 0"/><path d="M1.42 9a16 16 0 0121.16 0"/><path d="M8.53 16.11a6 6 0 016.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>}
                    </div>
                    <span className="flex-1 text-xs text-text-secondary">{r.label}</span>
                    <span className="text-[10px] text-text-muted mr-1">{r.detail}</span>
                    <div className="w-16 h-1.5 rounded-full bg-[rgba(255,255,255,0.05)] overflow-hidden">
                      <div className={`h-full rounded-full ${r.color === "teal" ? "bg-gradient-to-r from-accent-primary to-accent-primary/60" : r.color === "blue" ? "bg-gradient-to-r from-info to-info/60" : r.color === "purple" ? "bg-gradient-to-r from-accent-purple to-accent-purple/60" : "bg-gradient-to-r from-success-light to-success-light/60"}`} style={{ width: `${r.fill}%` }} />
                    </div>
                    <span className="font-semibold text-xs text-text-muted min-w-[28px] text-right">{r.fill}%</span>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
        </>
        )}
      </div>

      {/* ===== STATUS BAR ===== */}
      <footer className="glass-statusbar shrink-0 px-5 py-2">
        <div className="flex items-center gap-5 text-[11px] text-text-muted">
          <span className={`flex items-center gap-1.5 ${conn.text}`} title={wsError ?? undefined}>
            <span className={`w-1.5 h-1.5 rounded-full ${conn.dot} ${connecting ? "animate-pulse" : ""}`} />
            {conn.label}
          </span>
          <span className="flex items-center gap-1.5">
            <svg aria-hidden="true" className="w-3 h-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <ClockDisplay />
          </span>
          <span className="flex items-center gap-1.5">
            <svg aria-hidden="true" className="w-3 h-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12a9 9 0 11-6.219-8.56"/><polyline points="21 3 21 9 15 9"/></svg>
            Updated <UpdatedAgo date={lastUpdated} />
          </span>
          <span className="flex items-center gap-1.5">
            <svg aria-hidden="true" className="w-3 h-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
            Version: 1.0.0
          </span>
        </div>
      </footer>
    </div>
  );
}
