"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useDashboardStore } from "@/lib/store";
import {
  getHealthScore,
  getProviders,
  getModels,
  getStorageMetrics,
  getLatencyMetrics,
  getErrorMetrics,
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
  const setEvents = useDashboardStore((s) => s.setEvents);
  const setLogs = useDashboardStore((s) => s.setLogs);
  const setLastUpdated = useDashboardStore((s) => s.setLastUpdated);

  const startHttpFallback = () => {
    stopHttpFallback();
    httpFallbackTimer.current = setInterval(() => {
      if (!mountedRef.current) return;
      const range = useDashboardStore.getState().selectedTimeRange;
      Promise.all([
        getHealthScore(),
        getProviders(range),
        getModels(range),
        getStorageMetrics(range),
        getLatencyMetrics(range),
        getErrorMetrics(range),
      ])
        .then(([healthData, providersData, modelsData, storageData, latencyData, errorsData]) => {
          setHealthScore({
            overall: healthData.overall,
            providers: healthData.providers,
            models: healthData.models,
            storage: healthData.storage,
            errors: healthData.errors,
            latency: healthData.latency,
          });
          setProviders(
            providersData.map((p) => ({ ...p, lastChecked: new Date(p.lastChecked) }))
          );
          setModels(
            modelsData.map((m) => ({
              ...m,
              successRate:
                m.requestCount > 0
                  ? ((m.requestCount - m.errorCount) / m.requestCount) * 100
                  : 100,
            }))
          );
          setStorage({
            totalSize: storageData.totalSize,
            usedSize: storageData.usedSize,
            availableSize: storageData.totalSize - storageData.usedSize,
            utilizationPercent:
              storageData.totalSize > 0
                ? (storageData.usedSize / storageData.totalSize) * 100
                : 0,
            sessionCount: storageData.sessionCount || 0,
            eventCount: storageData.eventCount || 0,
            errorCount: 0,
            growthRate: 0,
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
            totalErrors: errorsData.totalErrors,
            errorRate: errorsData.errorRate,
            topErrors: errorsData.topErrors.map((e: Record<string, unknown>) => ({
              message: e.message as string,
              count: e.count as number,
              lastOccurred: new Date(e.lastOccurred as string),
            })),
            recentErrors: errorsData.recentErrors.map((e: Record<string, unknown>) => ({
              message: e.message as string,
              timestamp: new Date(e.timestamp as string),
              severity: e.severity as "low" | "medium" | "high" | "critical",
            })),
            history: errorsData.history
              ? {
                  timestamps: errorsData.history.timestamps,
                  errorCount: errorsData.history.errorCount,
                  errorRate: errorsData.history.errorRate,
                }
              : undefined,
          });
          setLastUpdated(new Date());
        })
        .catch(() => {});
    }, HTTP_FALLBACK_INTERVAL);
  };

  const stopHttpFallback = () => {
    if (httpFallbackTimer.current) {
      clearInterval(httpFallbackTimer.current);
      httpFallbackTimer.current = null;
    }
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
              // Backend sends topModels[].model; the store/UI shape uses .name.
              // Normalize here so the WS path matches the HTTP mapping (otherwise
              // every model.name is undefined → duplicate React keys).
              useDashboardStore.getState().setTokens({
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

  useEffect(() => {
    mountedRef.current = true;
    connect();

    return () => {
      mountedRef.current = false;
      if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
      if (reconnectTimer.current) { clearTimeout(reconnectTimer.current); reconnectTimer.current = null; }
      stopHttpFallback();
      if (heartbeatTimer.current) { clearInterval(heartbeatTimer.current); heartbeatTimer.current = null; }
    };
  // eslint-disable-next-line
  // ^ Empty deps is intentional: connect() is stable and only runs once
  }, []);
}
