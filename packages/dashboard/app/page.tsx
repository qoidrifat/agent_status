"use client";

import { useEffect, useState, useCallback } from "react";
import { useDashboardStore } from "@/lib/store";
import { getHealthScore, getProviders, getModels, getStorageMetrics, getTokenMetrics, getErrorMetrics } from "@/lib/api";
import { TopBar } from "@/components/layout/top-bar";

export default function DashboardPage() {
  const {
    providers,
    models,
    storage,
    tokens,
    errors,
    healthScore,
    selectedTimeRange,
    setProviders,
    setModels,
    setStorage,
    setTokens,
    setErrors,
    setHealthScore,
    setLoading,
    setLastUpdated,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);
  // Null until mounted so SSR and first client render agree — the clock is
  // locale/time dependent and would otherwise cause a hydration mismatch.
  const [currentTime, setCurrentTime] = useState<Date | null>(null);

  const fetchData = useCallback(async () => {
    setIsRefreshing(true);
    setLoading(true);
    try {
      const [healthData, providersData, modelsData, storageData, tokensData, errorsData] =
        await Promise.all([
          getHealthScore(),
          getProviders(selectedTimeRange),
          getModels(selectedTimeRange),
          getStorageMetrics(selectedTimeRange),
          getTokenMetrics(selectedTimeRange),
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
        sessionCount: storageData.fileCount || 0, eventCount: storageData.cacheSize || 0,
        errorCount: 0, growthRate: 0,
      });
      setTokens({
        totalTokens: tokensData.totalTokens, inputTokens: tokensData.inputTokens,
        outputTokens: tokensData.outputTokens, totalCost: tokensData.totalCost,
        avgCostPerRequest: tokensData.avgCostPerRequest,
        topModels: tokensData.topModels.map((m) => ({ name: m.model, tokens: m.tokens, cost: m.cost, percentage: m.percentage })),
      });
      setErrors({
        totalErrors: errorsData.totalErrors, errorRate: errorsData.errorRate,
        topErrors: errorsData.topErrors.map((e) => ({ message: e.message, count: e.count, lastOccurred: new Date(e.lastOccurred) })),
        recentErrors: errorsData.recentErrors.map((e) => ({ message: e.message, timestamp: new Date(e.timestamp), severity: "medium" as const })),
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

  useEffect(() => {
    setCurrentTime(new Date());
    const tick = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  const totalRequests = models.reduce((s, m) => s + m.requestCount, 0);
  const avgLatency = models.length > 0 ? models.reduce((s, m) => s + m.avgLatency, 0) / models.length : 0;
  const totalTokens = tokens?.totalTokens ?? 0;
  const totalCost = tokens?.totalCost ?? 0;
  const alertCount = errors?.totalErrors ?? 0;
  const healthOverall = healthScore?.overall ?? 0;
  const healthyCount = providers.filter((p) => p.status === "healthy").length;
  const degradedCount = providers.filter((p) => p.status === "degraded").length;
  const downCount = providers.filter((p) => p.status === "down").length;
  const hasProviders = providers.length > 0;
  const hasModels = models.length > 0;
  // Top 10 models by request count (list scrolls within the card).
  const topModels = [...models].sort((a, b) => b.requestCount - a.requestCount).slice(0, 10);
  return (
    <div className="h-full flex flex-col">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

      <div className="flex-1 overflow-hidden p-5 space-y-3">
        {/* ===== KPI ROW ===== */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 animate-fade-in">
          {/* Health Score */}
          <div className="glass rounded-xl p-3.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(52,211,153,0.12)" }}>
                <svg className="w-3.5 h-3.5 text-[#34d399]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </div>
              <span className="text-[11.5px] font-medium text-text-secondary">Health Score</span>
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
          <div className="glass rounded-xl p-3.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(96,165,250,0.12)" }}>
                <svg className="w-3.5 h-3.5 text-[#60a5fa]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              </div>
              <span className="text-[11.5px] font-medium text-text-secondary">Total Requests</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-text-primary">{totalRequests}</div>
            <div className="flex items-center gap-1 mt-1.5 text-[11px]">
              <span className="text-info">~{Math.round(totalRequests / 7)}/day</span>
              <span className="text-text-muted">avg</span>
            </div>
          </div>

          {/* Avg Latency */}
          <div className="glass rounded-xl p-3.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(167,139,250,0.12)" }}>
                <svg className="w-3.5 h-3.5 text-[#a78bfa]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <span className="text-[11.5px] font-medium text-text-secondary">Avg Latency</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-[#a78bfa]">
              {avgLatency.toFixed(0)}<span className="text-sm font-medium text-text-muted ml-0.5">ms</span>
            </div>
            <div className="text-[11.5px] text-text-muted mt-1.5">{models.length > 0 ? `Across ${models.length} models` : 'No data yet'}</div>
          </div>

          {/* Total Tokens */}
          <div className="glass rounded-xl p-3.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(0,230,200,0.12)" }}>
                <svg className="w-3.5 h-3.5 text-[#5EEAD4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </div>
              <span className="text-[11.5px] font-medium text-text-secondary">Total Tokens</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-text-primary">
              {totalTokens >= 1_000_000 ? `${(totalTokens / 1_000_000).toFixed(1)}M` : totalTokens >= 1_000 ? `${(totalTokens / 1_000).toFixed(1)}K` : totalTokens}
            </div>
            <div className="text-[11.5px] text-text-muted mt-1.5">{tokens ? `$${tokens.totalCost.toFixed(2)} total cost` : 'No data yet'}</div>
          </div>

          {/* Total Cost */}
          <div className="glass rounded-xl p-3.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(251,191,36,0.12)" }}>
                <svg className="w-3.5 h-3.5 text-[#fbbf24]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>
              </div>
              <span className="text-[11.5px] font-medium text-text-secondary">Total Cost</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-[#fbbf24]">${totalCost.toFixed(2)}</div>
            <div className="text-[11.5px] text-text-muted mt-1.5">{tokens ? `$${tokens.avgCostPerRequest.toFixed(4)}/req avg` : 'No data yet'}</div>
          </div>

          {/* Active Alerts */}
          <div className="glass rounded-xl p-3.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(248,113,113,0.12)" }}>
                <svg className="w-3.5 h-3.5 text-[#f87171]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              </div>
              <span className="text-[11.5px] font-medium text-text-secondary">Active Alerts</span>
            </div>
            <div className="text-2xl font-bold tracking-tight leading-tight text-[#f87171]">{alertCount}</div>
            <div className="flex items-center gap-1 mt-1.5 text-[11px]">
              <span className={alertCount > 0 ? "text-[#f87171]" : "text-text-muted"}>{alertCount > 0 ? '⚠ Needs attention' : '✓ No alerts'}</span>
            </div>
          </div>
        </div>

        {/* ===== GRID-2: Provider Status + Model Performance ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-3">
          {/* Provider Status */}
          <div className="glass rounded-xl flex flex-col">
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(0,230,200,0.12)", color: "var(--accent)" }}>
                  <svg className="w-3.5 h-3.5 text-[#5EEAD4]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Provider Status</span>
              </div>
              <a href="/providers" className="flex items-center gap-1 text-[11.5px] text-text-muted hover:text-accent-primary transition-colors no-underline">
                View all <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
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
                      <svg className="w-5 h-5 text-accent-primary/80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                    </div>
                  </div>
                  <h3 className="text-xs font-semibold text-text-primary mb-1">No providers configured</h3>
                  <p className="text-[10px] text-text-muted text-center mb-2">Add your first API provider to start monitoring</p>
                </div>
              )}
            </div>
          </div>

          {/* Model Performance */}
          <div className="glass rounded-xl flex flex-col">
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(167,139,250,0.12)" }}>
                  <svg className="w-3.5 h-3.5 text-[#a78bfa]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Model Performance</span>
              </div>
              <a href="/models" className="flex items-center gap-1 text-[11.5px] text-text-muted hover:text-accent-primary transition-colors no-underline">
                View all <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              </a>
            </div>
            <div className="px-5 pt-3 pb-0 space-y-2 shrink-0">
              {/* 4 perf metrics */}
              <div className="grid grid-cols-4 gap-2">
                <div className="rounded-lg p-2.5 border border-[rgba(255,255,255,0.07)] bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10.5px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-[#5EEAD4]" />
                    Total Models
                  </div>
                  <div className="text-lg font-bold text-text-primary">{models.length}</div>
                  <div className="text-[10.5px] text-text-muted mt-1">No data</div>
                </div>
                <div className="rounded-lg p-2.5 border border-[rgba(255,255,255,0.07)] bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10.5px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-[#38BDF8]" />
                    Total Requests
                  </div>
                  <div className="text-lg font-bold text-info">{totalRequests}</div>
                  <div className="text-[10.5px] text-text-muted mt-1">No data</div>
                </div>
                <div className="rounded-lg p-2.5 border border-[rgba(255,255,255,0.07)] bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10.5px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-[#A78BFA]" />
                    Avg Latency
                  </div>
                  <div className="text-lg font-bold text-[#a78bfa]">{avgLatency.toFixed(0)}<span className="text-xs font-medium text-text-muted">ms</span></div>
                  <div className="text-[10.5px] text-text-muted mt-1">No data</div>
                </div>
                <div className="rounded-lg p-2.5 border border-[rgba(255,255,255,0.07)] bg-white/[0.02]">
                  <div className="flex items-center gap-1.5 mb-1.5 text-[10.5px] text-text-muted">
                    <span className="w-1 h-1 rounded-full bg-[#FBBF24]" />
                    Error Rate
                  </div>
                  <div className="text-lg font-bold text-[#fbbf24]">0<span className="text-xs font-medium text-text-muted">%</span></div>
                  <div className="text-[10.5px] text-text-muted mt-1">No data</div>
                </div>
              </div>
            </div>
            <div className="px-5 pt-3 pb-4 flex-1 flex flex-col">
              <div className="text-[10.5px] font-semibold text-text-secondary mb-2 shrink-0">Top Models</div>
              {hasModels ? (
                <div className="space-y-1.5 flex-1 min-h-0 max-h-[200px] overflow-y-auto pr-1">
                  {topModels.map((m) => (
                    <div key={m.id} className="flex items-center gap-2 py-1 border-b border-[rgba(255,255,255,0.06)] last:border-0">
                      <span className="w-1 h-1 rounded-full bg-[#a78bfa] shrink-0" />
                      <span className="flex-1 text-[10.5px] text-text-primary truncate">{m.name}</span>
                      <span className="text-[10px] text-text-muted">{m.requestCount}</span>
                      <span className="text-[10px] text-text-muted min-w-[36px] text-right">{m.avgLatency.toFixed(0)}ms</span>
                      <div className="w-12 h-1 rounded-full bg-[rgba(255,255,255,0.05)] overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-[#a78bfa] to-[#a78bfa]/60" style={{ width: `${Math.min((m.requestCount / Math.max(...topModels.map(x => x.requestCount), 1)) * 100, 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center flex-1">
                  <svg className="w-8 h-8 text-accent-primary/20 mb-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                  <p className="text-[10.5px] text-text-muted text-center">No model performance data</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ===== GRID-3: Request Activity + Latency Distribution + System Resources ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Request Activity */}
          <div className="glass rounded-xl flex flex-col">
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(96,165,250,0.12)" }}>
                  <svg className="w-3.5 h-3.5 text-[#60a5fa]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Request Activity</span>
              </div>
              <span className="text-[11px] text-text-muted">Last 24 hours</span>
            </div>
            <div className="flex-1 px-5 pt-3 pb-4 flex flex-col">
              <div className="flex gap-4 mb-3 text-[11.5px] text-text-secondary shrink-0">
                <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 rounded bg-[#5EEAD4]" />Requests</span>
                <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 rounded bg-[#f87171]" />Errors</span>
              </div>
              <div className="flex-1 relative min-h-0 border-l border-b border-[rgba(255,255,255,0.07)] ml-[28px]">
                <div className="absolute left-[-28px] top-0 bottom-0 flex flex-col justify-between text-[10px] text-text-muted">
                  <span>100</span><span>80</span><span>60</span><span>40</span><span>20</span><span>0</span>
                </div>
                <div className="absolute inset-0">
                  <div className="absolute left-0 right-0 top-0 border-t border-[rgba(255,255,255,0.03)]" />
                  <div className="absolute left-0 right-0 top-[20%] border-t border-[rgba(255,255,255,0.03)]" />
                  <div className="absolute left-0 right-0 top-[40%] border-t border-[rgba(255,255,255,0.03)]" />
                  <div className="absolute left-0 right-0 top-[60%] border-t border-[rgba(255,255,255,0.03)]" />
                  <div className="absolute left-0 right-0 top-[80%] border-t border-[rgba(255,255,255,0.03)]" />
                </div>
              </div>
              <div className="flex justify-between mt-2 ml-[28px] text-[10px] text-text-muted shrink-0">
                <span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>24:00</span>
              </div>
            </div>
          </div>

          {/* Latency Distribution */}
          <div className="glass rounded-xl flex flex-col">
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(167,139,250,0.12)" }}>
                  <svg className="w-3.5 h-3.5 text-[#a78bfa]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">Latency Distribution</span>
              </div>
              <span className="text-[11px] text-text-muted">{models.length > 0 ? `${models.length} models` : 'No data'}</span>
            </div>
            <div className="flex-1 px-5 pt-3 pb-4 flex items-center gap-5">
              {/* Donut */}
              <div className="relative w-[120px] h-[120px] shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="10" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeDasharray="314" strokeDashoffset="0" />
                  <circle cx="60" cy="60" r="50" fill="none" stroke="#5EEAD4" strokeWidth="10" strokeDasharray="157" strokeDashoffset="0" opacity="0.4" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold text-text-primary">{avgLatency.toFixed(0)} <span className="text-xs font-medium">ms</span></span>
                  <span className="text-[10px] text-text-muted">Average</span>
                </div>
              </div>
              {/* Percentiles */}
              <div className="flex-1 space-y-2">
                {([
                  { name: "P50", color: "#5EEAD4", val: avgLatency * 0.8 },
                  { name: "P90", color: "#38BDF8", val: avgLatency * 1.5 },
                  { name: "P95", color: "#A78BFA", val: avgLatency * 1.8 },
                  { name: "P99", color: "#F472B6", val: avgLatency * 2.5 },
                ] as const).map((p) => (
                  <div key={p.name} className="flex items-center gap-2.5 py-1.5 border-b border-[rgba(255,255,255,0.06)] last:border-0 text-xs">
                    <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ background: p.color }} />
                    <span className="flex-1 text-text-secondary">{p.name}</span>
                    <span className="font-semibold text-text-muted">{models.length > 0 ? `${p.val.toFixed(0)} ms` : '0 ms'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* System Resources */}
          <div className="glass rounded-xl flex flex-col">
            <div className="card-header flex items-center justify-between px-5 pt-4 pb-0 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(52,211,153,0.12)" }}>
                  <svg className="w-3.5 h-3.5 text-[#34d399]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/></svg>
                </div>
                <span className="text-sm font-semibold text-text-primary">System Resources</span>
              </div>
              <a href="/settings" className="flex items-center gap-1 text-[11.5px] text-text-muted hover:text-accent-primary transition-colors no-underline">
                View all <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
              </a>
            </div>
            <div className="flex-1 px-5 pt-3 pb-4 flex flex-col justify-center space-y-0.5">
              {(() => {
                const storagePct = storage ? Math.round(storage.utilizationPercent) : 0;
                const dbSize = storage ? Math.round(storage.totalSize / (1024 * 1024)) : 0;
                return [
                  { label: "Database Storage", color: "teal", fill: storagePct, icon: "disk", detail: `${dbSize}MB total` },
                  { label: "Session Cache", color: "blue", fill: Math.min(storage ? Math.round((storage.sessionCount / 5000) * 100) : 0, 100), icon: "memory", detail: `${storage?.sessionCount ?? 0} sessions` },
                  { label: "Event Buffer", color: "purple", fill: Math.min(storage ? Math.round((storage.eventCount / 2000) * 100) : 0, 100), icon: "cpu", detail: `${storage?.eventCount ?? 0} events` },
                  { label: "Alert Threshold", color: "green", fill: storagePct > 80 ? 85 : 42, icon: "network", detail: `${storagePct > 80 ? 'Warning' : 'Normal'}` },
                ].map((r) => (
                  <div key={r.label} className="flex items-center gap-2.5 py-2 border-b border-[rgba(255,255,255,0.06)] last:border-0">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center border border-[rgba(255,255,255,0.07)] bg-white/[0.03] text-text-muted">
                      {r.icon === "cpu" && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/></svg>}
                      {r.icon === "memory" && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>}
                      {r.icon === "disk" && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>}
                      {r.icon === "network" && <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12.55a11 11 0 0114.08 0"/><path d="M1.42 9a16 16 0 0121.16 0"/><path d="M8.53 16.11a6 6 0 016.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>}
                    </div>
                    <span className="flex-1 text-xs text-text-secondary">{r.label}</span>
                    <span className="text-[10px] text-text-muted mr-1">{r.detail}</span>
                    <div className="w-16 h-1.5 rounded-full bg-[rgba(255,255,255,0.05)] overflow-hidden">
                      <div className={`h-full rounded-full ${r.color === "teal" ? "bg-gradient-to-r from-[#5EEAD4] to-[#5EEAD4]/60" : r.color === "blue" ? "bg-gradient-to-r from-[#38BDF8] to-[#38BDF8]/60" : r.color === "purple" ? "bg-gradient-to-r from-[#A78BFA] to-[#A78BFA]/60" : "bg-gradient-to-r from-[#34d399] to-[#34d399]/60"}`} style={{ width: `${r.fill}%` }} />
                    </div>
                    <span className="font-semibold text-xs text-text-muted min-w-[28px] text-right">{r.fill}%</span>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* ===== STATUS BAR ===== */}
      <footer className="glass-statusbar shrink-0 px-5 py-2">
        <div className="flex items-center gap-5 text-[11.5px] text-text-muted">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-success shadow-[0_0_6px_rgba(52,211,153,0.4)]" />
            All systems operational
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-3 h-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Local time: {currentTime ? currentTime.toLocaleTimeString() : "--:--:--"}
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-3 h-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            Uptime: 0d 0h 0m
          </span>
          <span className="flex items-center gap-1.5">
            <svg className="w-3 h-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
            Version: 1.0.0
          </span>
        </div>
      </footer>
    </div>
  );
}
