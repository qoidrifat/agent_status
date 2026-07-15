/**
 * Shared types that mirror the dashboard API contract (packages/dashboard/lib/api.ts).
 * Repositories return these shapes directly so the API layer stays thin.
 */

export type TimeRange = '1h' | '24h' | '7d' | '30d';
export type ProviderStatus = 'healthy' | 'degraded' | 'down';
/**
 * Classification of a single reachability probe, derived from its HTTP status:
 * - 'serving' : 2xx/3xx — host answered a normal request
 * - 'auth'    : 401/403/429 — host is up but refused the anonymous probe
 *               (expected when we deliberately probe without an API key)
 * - 'broken'  : 404 / 5xx — host answered, but the route is wrong or erroring
 * - 'down'    : no HTTP response at all (network error / timeout)
 */
export type ProbeClass = 'serving' | 'auth' | 'broken' | 'down';
export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertStatus = 'active' | 'acknowledged' | 'resolved';
export type LogLevel = 'debug' | 'info' | 'warning' | 'error';

export interface HealthScore {
  overall: number;
  providers: number;
  models: number;
  storage: number;
  errors: number;
  latency: number;
  timestamp: string;
}

export interface Overview {
  providers: { total: number; healthy: number; degraded: number; down: number };
  models: { total: number; active: number; totalRequests: number };
  storage: { used: number; total: number; percentage: number };
  tokens: { total: number; cost: number };
  errors: { total: number; rate: number };
}

export interface ProviderSummary {
  id: string;
  name: string;
  type: string;
  status: ProviderStatus;
  responseTime: number;
  uptime: number;
  lastChecked: string;
  errorRate: number;
  requestCount: number;
  /** Configured base URL, when set (used by the background health prober). */
  apiUrl?: string;
}

export interface ProviderDetails {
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
  models: Array<{ id: string; name: string; requestCount: number; avgLatency: number }>;
}

export interface ModelSummary {
  id: string;
  name: string;
  provider: string;
  requestCount: number;
  avgLatency: number;
  errorCount: number;
  tokenUsage: number;
  cost: number;
}

export interface ModelDetails {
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
  performance: { p50: number; p95: number; p99: number };
}

export interface StorageMetrics {
  totalSize: number;
  usedSize: number;
  fileCount: number;
  cacheSize: number;
  dbSize: number;
  /** Live count of ingested request rows (drives the "Session Cache" gauge). */
  sessionCount: number;
  /** Live count of event rows (drives the "Event Buffer" gauge). */
  eventCount: number;
  threshold: number;
  alertLevel: 'normal' | 'warning' | 'critical';
  history: { timestamps: string[]; usage: number[] };
}

export interface TokenMetrics {
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
  avgCostPerRequest: number;
  topModels: Array<{ model: string; tokens: number; cost: number; percentage: number }>;
  history: { timestamps: string[]; tokens: number[]; cost: number[] };
}

export interface LatencyMetrics {
  avgLatency: number;
  p50: number;
  p95: number;
  p99: number;
  slowestRequests: Array<{ timestamp: string; duration: number; provider: string; model: string }>;
  history: { timestamps: string[]; avg: number[]; p50: number[]; p95: number[]; p99: number[]; requestCount: number[] };
}

export interface ErrorMetrics {
  totalErrors: number;
  errorRate: number;
  topErrors: Array<{ type: string; count: number; lastOccurred: string; message: string }>;
  recentErrors: Array<{
    timestamp: string;
    type: string;
    message: string;
    provider: string;
    model: string;
    stackTrace?: string;
  }>;
  history: { timestamps: string[]; errorCount: number[]; errorRate: number[] };
}

export interface PluginSummary {
  id: string;
  name: string;
  version: string;
  status: 'active' | 'inactive' | 'error';
  health: number;
  lastChecked: string;
  errorCount: number;
}

export interface PluginDetails {
  id: string;
  name: string;
  version: string;
  status: string;
  health: number;
  metrics: { executionTime: number[]; errorCount: number[]; timestamps: string[] };
  config: Record<string, unknown>;
  logs: Array<{ timestamp: string; level: string; message: string }>;
}

export interface AppConfig {
  providers: Record<string, unknown>;
  storage: Record<string, unknown>;
  monitoring: Record<string, unknown>;
  plugins: Record<string, unknown>;
}

export interface Alert {
  id: string;
  title: string;
  description: string;
  severity: AlertSeverity;
  status: AlertStatus;
  timestamp: string;
  source: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
  source: string;
  metadata?: Record<string, unknown>;
}

export interface EventEntry {
  id: string;
  timestamp: string;
  type: string;
  source: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface DatabaseStatus {
  /** Overall database health. */
  health: 'healthy' | 'degraded' | 'down';
  /** Which store is acting as the primary. */
  provider: 'sqlite' | 'turso';
  /** Primary connection state. */
  connection: 'connected' | 'disconnected';
  /** Result of the last query probe against the local store. */
  query: 'ok' | 'error';
  /** ISO timestamp of the last Turso reachability check (used as "last sync"). */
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
  /** ISO timestamp when this status object was produced. */
  checkedAt: string;
}

export interface RecordRequestInput {
  ts?: number;
  providerId: string;
  modelId: string;
  durationMs: number;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  isError?: boolean;
  errorType?: string;
  errorMessage?: string;
}
