"use client";

import { useEffect, useRef, useCallback, type ReactNode } from "react";
import { useDashboardStore } from "@/lib/store";
import {
  getHealthScore,
  getProviders,
  getModels,
  getStorageMetrics,
  getLatencyMetrics,
  getErrorMetrics,
  getTokenMetrics,
  getEvents,
  getLogs,
  getAlerts,
  getPlugins,
  getConfig,
} from "@/lib/api";

const WS_RECONNECT_DELAY = 3000;
const HTTP_FALLBACK_INTERVAL = 30000;

/**
 * Build a reliable WebSocket URL from the HTTP API base URL.
 */
function getWsUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";
  // Remove trailing /api and construct WS URL
  const httpBase = base.replace(/\/api\/?$/, "");
  const url = new URL("/ws", httpBase);
  return url.toString().replace(/^http/, "ws");
}

/**
 * WebSocket provider — wraps the app so all pages get real-time updates.
 */
export function WebSocketProvider({ children }: { children: ReactNode }) {
  useWebSocketInternal();
  return <>{children}</>;
}

/**
 * Internal WebSocket hook.
 *
 * ⚠️ CRITICAL: Uses `useDashboardStore.getState()` inside callbacks
 * instead of `const store = useDashboardStore()` to avoid subscribing
 * to the entire store. Subscribing would cause a reconnect loop because
 * every store update triggers a re-render, which recreates callbacks,
 * which re-runs the effect, which closes and reopens the WebSocket.
 */
function useWebSocketInternal() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const httpFallbackTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const heartbeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const mountedRef = useRef(true);

  // Stable action references — these don't change identity
  const setWsConnected = useDashboardStore((s) => s.setWsConnected);
  const setWsError = useDashboardStore((s) => s.setWsError);
  const setHealthScore = useDashboardStore((s) => s.setHealthScore);
  const setProviders = useDashboardStore((s) => s.setProviders);
  const setModels = useDashboardStore((s) => s.setModels);
  const setStorage = useDashboardStore((s) => s.setStorage);
  const setLatency = useDashboardStore((s) => s.setLatency);
  const setErrors = useDashboardStore((s) => s.setErrors);
  const setTokens = useDashboardStore((s) => s.setTokens);
  const setEvents = useDashboardStore((s) => s.setEvents);
  const setLogs = useDashboardStore((s) => s.setLogs);
  const setLastUpdated = useDashboardStore((s) => s.setLastUpdated);
  const setLoading = useDashboardStore((s) => s.setLoading);

  // Watch refreshSignal — when a page calls triggerRefresh(), re-fetch immediately
  const refreshSignal = useDashboardStore((s) => s.refreshSignal);

  // ---------------------------------------------------------------------------
  // Main HTTP fallback — fetches ALL dashboard data the store manages
  // ---------------------------------------------------------------------------
  const runHttpFallback = useCallback(async () => {
    if (!mountedRef.current) return;
    setLoading(true);

    const range = useDashboardStore.getState().selectedTimeRange;

    try {
      const [
        healthData,
        providersData,
        modelsData,
        storageData,
        latencyData,
        errorsData,
        tokensData,
        eventsData,
        logsData,
        alertsData,
        pluginsData,
        configData,
      ] = await Promise.allSettled([
        getHealthScore(),
        getProviders(range),
        getModels(range),
        getStorageMetrics(range),
        getLatencyMetrics(range),
        getErrorMetrics(range),
        getTokenMetrics(range),
        getEvents(200),
        getLogs("all", 200),
        getAlerts(),
        getPlugins(),
        getConfig(),
      ]);

      // Health
      if (healthData.status === "fulfilled") {
        setHealthScore({
          overall: healthData.value.overall,
          providers: healthData.value.providers,
          models: healthData.value.models,
          storage: healthData.value.storage,
          errors: healthData.value.errors,
          latency: healthData.value.latency,
        });
      }

      // Providers
      if (providersData.status === "fulfilled") {
        setProviders(
          providersData.value.map((p) => ({
            ...p,
            lastChecked: new Date(p.lastChecked),
          }))
        );
      }

      // Models
      if (modelsData.status === "fulfilled") {
        setModels(
          modelsData.value.map((m) => ({
            ...m,
            successRate:
              m.requestCount > 0
                ? ((m.requestCount - m.errorCount) / m.requestCount) * 100
                : 100,
          }))
        );
      }

      // Storage
      if (storageData.status === "fulfilled") {
        const sd = storageData.value;
        setStorage({
          totalSize: sd.totalSize,
          usedSize: sd.usedSize,
          availableSize: sd.totalSize - sd.usedSize,
          utilizationPercent:
            sd.totalSize > 0 ? (sd.usedSize / sd.totalSize) * 100 : 0,
          dbSize: sd.dbSize ?? 0,
          cacheSize: sd.cacheSize ?? 0,
          fileCount: sd.fileCount ?? 0,
          sessionCount: sd.sessionCount || 0,
          eventCount: sd.eventCount || 0,
          errorCount: 0,
          growthRate: 0,
        });
      }

      // Latency
      if (latencyData.status === "fulfilled") {
        const ld = latencyData.value;
        setLatency({
          avgLatency: ld.avgLatency,
          p50: ld.p50,
          p95: ld.p95,
          p99: ld.p99,
          slowestRequests: ld.slowestRequests.map((r) => ({
            timestamp: new Date(r.timestamp),
            duration: r.duration,
            provider: r.provider,
            model: r.model,
          })),
          history: ld.history
            ? {
                timestamps: ld.history.timestamps,
                avg: ld.history.avg,
                p50: ld.history.p50,
                p95: ld.history.p95,
                p99: ld.history.p99,
                requestCount: ld.history.requestCount,
              }
            : undefined,
        });
      }

      // Errors
      if (errorsData.status === "fulfilled") {
        const ed = errorsData.value;
        setErrors({
          totalErrors: ed.totalErrors,
          errorRate: ed.errorRate,
          topErrors: ed.topErrors.map((e) => ({
            message: e.message,
            count: e.count,
            lastOccurred: new Date(e.lastOccurred),
          })),
          recentErrors: ed.recentErrors.map((e) => ({
            message: e.message,
            timestamp: new Date(e.timestamp),
            severity: "medium" as const,
          })),
          history: ed.history
            ? {
                timestamps: ed.history.timestamps,
                errorCount: ed.history.errorCount,
                errorRate: ed.history.errorRate,
              }
            : undefined,
        });
      }

      // Tokens
      if (tokensData.status === "fulfilled") {
        const td = tokensData.value;
        setTokens({
          totalTokens: td.totalTokens,
          inputTokens: td.inputTokens,
          outputTokens: td.outputTokens,
          totalCost: td.totalCost,
          avgCostPerRequest: td.avgCostPerRequest,
          topModels: td.topModels.map((m) => ({
            name: m.model,
            tokens: m.tokens,
            cost: m.cost,
            percentage: m.percentage,
          })),
        });
      }

      // Events
      if (eventsData.status === "fulfilled") {
        setEvents(eventsData.value);
      }

      // Logs
      if (logsData.status === "fulfilled") {
        setLogs(logsData.value);
      }

      setLastUpdated(new Date());
    } catch {
      // individual Promise.allSettled branches handle their own errors
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [
    setHealthScore,
    setProviders,
    setModels,
    setStorage,
    setLatency,
    setErrors,
    setTokens,
    setEvents,
    setLogs,
    setLastUpdated,
    setLoading,
  ]);

  // ---------------------------------------------------------------------------
  // WebSocket connection
  // ---------------------------------------------------------------------------

  const stopHttpFallback = () => {
    if (httpFallbackTimer.current) {
      clearInterval(httpFallbackTimer.current);
      httpFallbackTimer.current = null;
    }
  };

  const startHttpFallback = () => {
    stopHttpFallback();
    // Fire immediately for initial data
    runHttpFallback();
    // Then repeat on interval
    httpFallbackTimer.current = setInterval(() => {
      runHttpFallback();
    }, HTTP_FALLBACK_INTERVAL);
  };

  const scheduleReconnect = () => {
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    reconnectTimer.current = setTimeout(() => {
      if (mountedRef.current) connect();
    }, WS_RECONNECT_DELAY);
  };

  const connect = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    const url = getWsUrl();
    let ws: WebSocket;

    try {
      ws = new WebSocket(url);
    } catch (err) {
      console.warn("[ws] Failed to create WebSocket:", err);
      setWsConnected(false);
      setWsError(String(err));
      startHttpFallback();
      scheduleReconnect();
      return;
    }

    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) { ws.close(); return; }
      console.info("[ws] Connected to", url);
      setWsConnected(true);
      setWsError(null);
      stopHttpFallback();

      if (heartbeatTimer.current) clearInterval(heartbeatTimer.current);
      heartbeatTimer.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping" }));
        }
      }, 25000);
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      try {
        const msg = JSON.parse(event.data);
        switch (msg.type) {
          case "health":
            setHealthScore(msg.data);
            setLastUpdated(new Date());
            break;
          case "providers":
            if (Array.isArray(msg.data)) {
              setProviders(
                msg.data.map((p: Record<string, unknown>) => ({
                  id: p.id as string,
                  name: p.name as string,
                  status: p.status as "healthy" | "degraded" | "down",
                  responseTime: p.responseTime as number,
                  uptime: p.uptime as number,
                  lastChecked: new Date(p.lastChecked as string),
                  errorRate: p.errorRate as number,
                }))
              );
              setLastUpdated(new Date());
            }
            break;
          case "models":
            if (Array.isArray(msg.data)) {
              setModels(
                msg.data.map((m: Record<string, unknown>) => ({
                  id: m.id as string,
                  name: m.name as string,
                  provider: m.provider as string,
                  requestCount: m.requestCount as number,
                  avgLatency: m.avgLatency as number,
                  successRate:
                    (m.requestCount as number) > 0
                      ? (((m.requestCount as number) - (m.errorCount as number)) /
                          (m.requestCount as number)) * 100
                      : 100,
                  tokenUsage: m.tokenUsage as number,
                  cost: m.cost as number,
                }))
              );
              setLastUpdated(new Date());
            }
            break;
          case "tokens":
            if (msg.data?.totalTokens !== undefined) {
              const t = msg.data as Record<string, unknown>;
              setTokens({
                totalTokens: (t.totalTokens as number) || 0,
                inputTokens: (t.inputTokens as number) || 0,
                outputTokens: (t.outputTokens as number) || 0,
                totalCost: (t.totalCost as number) || 0,
                avgCostPerRequest: (t.avgCostPerRequest as number) || 0,
                topModels: ((t.topModels as Array<Record<string, unknown>>) || []).map((m) => ({
                  name: (m.name as string) ?? (m.model as string) ?? "unknown",
                  tokens: (m.tokens as number) || 0,
                  cost: (m.cost as number) || 0,
                  percentage: (m.percentage as number) || 0,
                })),
              });
              setLastUpdated(new Date());
            }
            break;
          case "storage":
            if (msg.data) {
              const s = msg.data as Record<string, unknown>;
              setStorage({
                totalSize: (s.totalSize as number) || 0,
                usedSize: (s.usedSize as number) || 0,
                availableSize: ((s.totalSize as number) || 0) - ((s.usedSize as number) || 0),
                utilizationPercent:
                  (s.totalSize as number) > 0
                    ? (((s.usedSize as number) || 0) / (s.totalSize as number)) * 100
                    : 0,
                dbSize: (s.dbSize as number) ?? 0,
                cacheSize: (s.cacheSize as number) ?? 0,
                fileCount: (s.fileCount as number) ?? 0,
                sessionCount: (s.sessionCount as number) || 0,
                eventCount: (s.eventCount as number) || 0,
                errorCount: (s.errorCount as number) || 0,
                growthRate: (s.growthRate as number) || 0,
              });
              setLastUpdated(new Date());
            }
            break;
          case "latency":
            if (msg.data) {
              const l = msg.data as Record<string, unknown>;
              const lh = l.history as Record<string, unknown> | undefined;
              setLatency({
                avgLatency: (l.avgLatency as number) || 0,
                p50: (l.p50 as number) || 0,
                p95: (l.p95 as number) || 0,
                p99: (l.p99 as number) || 0,
                slowestRequests: ((l.slowestRequests as Array<Record<string, unknown>>) || []).map(
                  (r) => ({
                    timestamp: new Date(r.timestamp as string),
                    duration: r.duration as number,
                    provider: r.provider as string,
                    model: r.model as string,
                  })
                ),
                history: lh
                  ? {
                      timestamps: (lh.timestamps as string[]) || [],
                      avg: (lh.avg as number[]) || [],
                      p50: (lh.p50 as number[]) || [],
                      p95: (lh.p95 as number[]) || [],
                      p99: (lh.p99 as number[]) || [],
                      requestCount: (lh.requestCount as number[]) || [],
                    }
                  : undefined,
              });
              setLastUpdated(new Date());
            }
            break;
          case "errors":
            if (msg.data) {
              const e = msg.data as Record<string, unknown>;
              const eh = e.history as Record<string, unknown> | undefined;
              setErrors({
                totalErrors: (e.totalErrors as number) || 0,
                errorRate: (e.errorRate as number) || 0,
                topErrors: ((e.topErrors as Array<Record<string, unknown>>) || []).map(
                  (t) => ({
                    message: t.message as string,
                    count: t.count as number,
                    lastOccurred: new Date(t.lastOccurred as string),
                  })
                ),
                recentErrors: ((e.recentErrors as Array<Record<string, unknown>>) || []).map(
                  (r) => ({
                    message: r.message as string,
                    timestamp: new Date(r.timestamp as string),
                    severity: r.severity as "low" | "medium" | "high" | "critical",
                  })
                ),
                history: eh
                  ? {
                      timestamps: (eh.timestamps as string[]) || [],
                      errorCount: (eh.errorCount as number[]) || [],
                      errorRate: (eh.errorRate as number[]) || [],
                    }
                  : undefined,
              });
              setLastUpdated(new Date());
            }
            break;
          case "events":
            if (Array.isArray(msg.data)) {
              setEvents(
                msg.data.map((ev: Record<string, unknown>) => ({
                  id: ev.id as string,
                  timestamp: ev.timestamp as string,
                  type: ev.type as string,
                  source: ev.source as string,
                  message: ev.message as string,
                  metadata: ev.metadata as Record<string, unknown> | undefined,
                }))
              );
              setLastUpdated(new Date());
            }
            break;
          case "logs":
            if (Array.isArray(msg.data)) {
              setLogs(
                msg.data.map((l: Record<string, unknown>) => ({
                  id: l.id as string,
                  timestamp: l.timestamp as string,
                  level: l.level as "info" | "warning" | "error" | "debug",
                  message: l.message as string,
                  source: l.source as string,
                  metadata: l.metadata as Record<string, unknown> | undefined,
                }))
              );
              setLastUpdated(new Date());
            }
            break;
        }
      } catch {
        /* ignore malformed messages */
      }
    };

    ws.onerror = () => {
      setWsError("WebSocket error");
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      if (heartbeatTimer.current) {
        clearInterval(heartbeatTimer.current);
        heartbeatTimer.current = null;
      }
      setWsConnected(false);
      wsRef.current = null;
      if (mountedRef.current) {
        startHttpFallback();
        scheduleReconnect();
      }
    };
  };

  // ---- Lifecycle: initial connection, teardown ----
  useEffect(() => {
    mountedRef.current = true;
    // Start HTTP fallback immediately so the dashboard has data
    startHttpFallback();
    // Also try WebSocket
    connect();

    return () => {
      mountedRef.current = false;
      if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
      if (reconnectTimer.current) { clearTimeout(reconnectTimer.current); reconnectTimer.current = null; }
      stopHttpFallback();
      if (heartbeatTimer.current) { clearInterval(heartbeatTimer.current); heartbeatTimer.current = null; }
    };
  // eslint-disable-next-line
  // ^ Empty deps is intentional: connect() and runHttpFallback are stable refs
  }, []);

  // ---- Watch refreshSignal — pages call triggerRefresh() to re-fetch ----
  useEffect(() => {
    if (refreshSignal > 0) {
      runHttpFallback();
    }
  }, [refreshSignal, runHttpFallback]);
}
