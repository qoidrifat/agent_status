/**
 * API Client for Agent-Status Dashboard
 * Handles all HTTP requests to the backend API
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function fetchApi  <T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({} as Record<string, unknown>));
      throw new ApiError(
        (errorData as { message?: string }).message || `HTTP ${response.status}`,
        response.status,
        errorData
      );
    }

    const data = await response.json() as T;
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(
      error instanceof Error ? error.message : "Network error",
      0
    );
  }
}

// Health & Overview
export async function getHealthScore() {
  return fetchApi<{
    overall: number;
    providers: number;
    models: number;
    storage: number;
    errors: number;
    latency: number;
    timestamp: string;
  }>("/health/score");
}

export async function getOverview() {
  return fetchApi<{
    providers: {
      total: number;
      healthy: number;
      degraded: number;
      down: number;
    };
    models: {
      total: number;
      active: number;
      totalRequests: number;
    };
    storage: {
      used: number;
      total: number;
      percentage: number;
    };
    tokens: {
      total: number;
      cost: number;
    };
    errors: {
      total: number;
      rate: number;
    };
  }>("/overview");
}

// Database Status
export interface DatabaseStatus {
  health: "healthy" | "degraded" | "down";
  provider: "sqlite" | "turso";
  connection: "connected" | "disconnected";
  query: "ok" | "error";
  lastSync: string;
  local: {
    connected: boolean;
    path: string;
    sizeBytes: number | null;
    latencyMs: number | null;
    error: string | null;
  };
  turso: {
    configured: boolean;
    connected: boolean;
    latencyMs: number | null;
    error: string | null;
  };
  checkedAt: string;
}

export async function getDatabaseStatus() {
  return fetchApi<DatabaseStatus>("/database/status");
}

// Providers
export async function getProviders(timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<Array<{
    id: string;
    name: string;
    type: string;
    status: "healthy" | "degraded" | "down";
    responseTime: number;
    uptime: number;
    lastChecked: string;
    errorRate: number;
    requestCount: number;
  }>>(`/providers${params}`);
}

export async function getProviderDetails(providerId: string, timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<{
    id: string;
    name: string;
    type: string;
    status: string;
    metrics: {
      responseTime: number[];
      uptime: number[];
      errorRate: number[];
      requestCount: number[];
      timestamps: string[];
    };
    models: Array<{
      id: string;
      name: string;
      requestCount: number;
      avgLatency: number;
    }>;
  }>(`/providers/${providerId}${params}`);
}

// Provider Models
export async function getProviderModels(providerId: string) {
  return fetchApi<
    Array<{
      id: string;
      name: string;
      inputCost: number;
      outputCost: number;
      requestCount: number;
      avgLatency: number;
      errorCount: number;
      tokenUsage: number;
      cost: number;
    }>
  >(`/providers/${providerId}/models`);
}

// Models
export async function getModels(timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<Array<{
    id: string;
    name: string;
    provider: string;
    inputCost: number;
    outputCost: number;
    requestCount: number;
    avgLatency: number;
    errorCount: number;
    tokenUsage: number;
    cost: number;
  }>>(`/models${params}`);
}

export async function getModelDetails(modelId: string, timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<{
    id: string;
    name: string;
    provider: string;
    metrics: {
      requestCount: number[];
      avgLatency: number[];
      errorCount: number[];
      tokenUsage: number[];
      cost: number[];
      timestamps: string[];
    };
    performance: {
      p50: number;
      p95: number;
      p99: number;
    };
  }>(`/models/${modelId}${params}`);
}

// Model Management
export async function updateModel(data: {
  id: string;
  name: string;
  inputCost?: number;
  outputCost?: number;
}) {
  return fetchApi<{
    id: string;
    name: string;
    provider: string;
    inputCost: number;
    outputCost: number;
    requestCount: number;
    avgLatency: number;
    errorCount: number;
    tokenUsage: number;
    cost: number;
  }>(`/models/${data.id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteProvider(providerId: string) {
  return fetchApi<{ ok: boolean }>(`/providers/${providerId}`, {
    method: "DELETE",
  });
}

export async function addModel(data: { name: string; providerId: string; inputCost?: number; outputCost?: number }) {
  return fetchApi<{
    id: string;
    name: string;
    provider: string;
    requestCount: number;
    avgLatency: number;
    errorCount: number;
    tokenUsage: number;
    cost: number;
  }>("/models", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Storage
export async function getStorageMetrics(timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<{
    totalSize: number;
    usedSize: number;
    fileCount: number;
    cacheSize: number;
    dbSize: number;
    sessionCount: number;
    eventCount: number;
    threshold: number;
    alertLevel: "normal" | "warning" | "critical";
    history: {
      timestamps: string[];
      usage: number[];
    };
  }>(`/storage${params}`);
}

// Tokens
export async function getTokenMetrics(timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<{
    totalTokens: number;
    inputTokens: number;
    outputTokens: number;
    totalCost: number;
    avgCostPerRequest: number;
    topModels: Array<{
      model: string;
      tokens: number;
      cost: number;
      percentage: number;
    }>;
    history: {
      timestamps: string[];
      tokens: number[];
      cost: number[];
    };
  }>(`/tokens${params}`);
}

// Latency
export async function getLatencyMetrics(timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<{
    avgLatency: number;
    p50: number;
    p95: number;
    p99: number;
    slowestRequests: Array<{
      timestamp: string;
      duration: number;
      provider: string;
      model: string;
    }>;
    history: {
      timestamps: string[];
      avg: number[];
      p50: number[];
      p95: number[];
      p99: number[];
      requestCount: number[];
    };
  }>(`/latency${params}`);
}

// Errors
export async function getErrorMetrics(timeRange?: string) {
  const params = timeRange ? `?timeRange=${timeRange}` : "";
  return fetchApi<{
    totalErrors: number;
    errorRate: number;
    topErrors: Array<{
      type: string;
      count: number;
      lastOccurred: string;
      message: string;
    }>;
    recentErrors: Array<{
      timestamp: string;
      type: string;
      message: string;
      provider: string;
      model: string;
      stackTrace?: string;
    }>;
    history: {
      timestamps: string[];
      errorCount: number[];
      errorRate: number[];
    };
  }>(`/errors${params}`);
}

// Plugins
export async function getPlugins() {
  return fetchApi<Array<{
    id: string;
    name: string;
    version: string;
    status: "active" | "inactive" | "error";
    health: number;
    lastChecked: string;
    errorCount: number;
  }>>("/plugins");
}

export async function getPluginDetails(pluginId: string) {
  return fetchApi<{
    id: string;
    name: string;
    version: string;
    status: string;
    health: number;
    metrics: {
      executionTime: number[];
      errorCount: number[];
      timestamps: string[];
    };
    config: Record<string, unknown>;
    logs: Array<{
      timestamp: string;
      level: string;
      message: string;
    }>;
  }>(`/plugins/${pluginId}`);
}

// Alerts
export async function getAlerts(status?: string) {
  const params = status ? `?${new URLSearchParams({ status }).toString()}` : "";
  return fetchApi<Array<{
    id: string;
    title: string;
    description: string;
    severity: "critical" | "warning" | "info";
    status: "active" | "acknowledged" | "resolved";
    timestamp: string;
    source: string;
    acknowledgedBy?: string;
    resolvedAt?: string;
  }>>(`/alerts${params}`);
}

// Logs
export async function getLogs(level?: string, limit?: number) {
  const params = new URLSearchParams();
  if (level && level !== "all") params.set("level", level);
  if (limit) params.set("limit", String(limit));
  const qs = params.toString();
  return fetchApi<Array<{
    id: string;
    timestamp: string;
    level: "info" | "warning" | "error" | "debug";
    message: string;
    source: string;
    metadata?: Record<string, unknown>;
  }>>(`/logs${qs ? `?${qs}` : ""}`);
}

// Events
export async function getEvents(limit?: number) {
  const params = limit ? `?limit=${limit}` : "";
  return fetchApi<Array<{
    id: string;
    timestamp: string;
    type: string;
    source: string;
    message: string;
    metadata?: Record<string, unknown>;
  }>>(`/events${params}`);
}

// Provider Management
export async function getProviderTypes() {
  return fetchApi<
    Array<{ id: string; name: string; defaultUrl: string }>
  >("/providers/types");
}

export async function addProvider(data: {
  name: string;
  type: string;
  apiKey: string;
  apiUrl: string;
}) {
  return fetchApi<{
    id: string;
    name: string;
    type: string;
    status: string;
    responseTime: number;
    uptime: number;
    lastChecked: string;
    errorRate: number;
    requestCount: number;
  }>("/providers", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Config
export async function getConfig() {
  return fetchApi<{
    providers: Record<string, unknown>;
    storage: Record<string, unknown>;
    monitoring: Record<string, unknown>;
    plugins: Record<string, unknown>;
  }>("/config");
}

export async function updateConfig(config: Record<string, unknown>) {
  return fetchApi("/config", {
    method: "PUT",
    body: JSON.stringify(config),
  });
}

// WebSocket connection
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MessageHandler = (data: any) => void;

export function createWebSocketConnection(
  onMessage: MessageHandler,
  onError: (error: Event) => void,
  onClose: () => void
): WebSocket {
  const wsUrl = new URL("/ws", API_BASE_URL.replace(/^http/, "ws")).toString();
  const ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.info("WebSocket connected");
  };

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (error) {
      console.error("Failed to parse WebSocket message:", error);
    }
  };

  ws.onerror = onError;
  ws.onclose = onClose;

  return ws;
}
