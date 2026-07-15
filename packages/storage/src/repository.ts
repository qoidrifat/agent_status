/**
 * Repository: returns dashboard-API-ready shapes computed from SQLite data.
 */
import { randomUUID } from 'node:crypto';
import type { Db } from './database.js';
import { withTransaction } from './database.js';
import { StorageError } from './errors.js';
import { avg, bucketIndex, buildBuckets, clamp, classifyProbeStatus, percentile, probeClassToStatus, rangeToMs, round } from './util.js';
import type {
  Alert,
  AppConfig,
  ErrorMetrics,
  EventEntry,
  HealthScore,
  LatencyMetrics,
  LogEntry,
  ModelDetails,
  ModelSummary,
  Overview,
  ProbeClass,
  PluginDetails,
  PluginSummary,
  ProviderDetails,
  ProviderStatus,
  ProviderSummary,
  RecordRequestInput,
  StorageMetrics,
  TokenMetrics,
} from './types.js';

interface RequestRow {
  id: number;
  ts: number;
  provider_id: string;
  model_id: string;
  duration_ms: number;
  tokens_in: number;
  tokens_out: number;
  cost: number;
  is_error: number;
  error_type: string | null;
  error_message: string | null;
}

const STORAGE_THRESHOLD = 80; // percent
/** Soft capacity budget the DB size is measured against for the utilization gauge. */
const STORAGE_CAPACITY_BYTES = 1024 * 1024 * 1024; // 1 GiB

export class Repository {
  constructor(private readonly db: Db) {}

  private requestsSince(sinceMs: number): RequestRow[] {
    return this.db
      .prepare('SELECT * FROM requests WHERE ts >= ? ORDER BY ts ASC')
      .all(sinceMs) as RequestRow[];
  }

  private deriveStatus(errorRate: number, uptime: number): ProviderStatus {
    if (uptime < 90 || errorRate > 10) return 'down';
    if (uptime < 99 || errorRate > 2) return 'degraded';
    return 'healthy';
  }

  // ---- Providers ---------------------------------------------------------
  getProviders(range?: string): ProviderSummary[] {
    const since = Date.now() - rangeToMs(range);
    const providers = this.db.prepare('SELECT id, name, type, status, uptime, api_url, last_checked FROM providers ORDER BY name').all() as Array<{
      id: string;
      name: string;
      type: string;
      status: string;
      uptime: number;
      api_url: string | null;
      last_checked: number;
    }>;
    const reqs = this.requestsSince(since);
    return providers.map((p) => {
      const pr = reqs.filter((r) => r.provider_id === p.id);
      const errors = pr.filter((r) => r.is_error === 1).length;
      const errorRate = pr.length ? round((errors / pr.length) * 100) : 0;
      // Prefer real request latency; fall back to health-probe latency so a
      // provider with no traffic yet still reports a live response time.
      const responseTime = pr.length ? avg(pr.map((r) => r.duration_ms)) : this.healthLatency(p.id, since);
      // Status source depends on what evidence we have:
      // - with real traffic, the request error rate is authoritative
      // - with no traffic, fall back to the latest reachability probe's class
      //   (serving/auth/broken/down) so 403/404 no longer read as healthy.
      const status = pr.length
        ? this.deriveStatus(errorRate, p.uptime)
        : probeClassToStatus(this.latestProbeClass(p.id), round(p.uptime));
      return {
        id: p.id,
        name: p.name,
        type: p.type,
        status,
        responseTime,
        uptime: round(p.uptime),
        lastChecked: new Date(p.last_checked).toISOString(),
        errorRate,
        requestCount: pr.length,
        apiUrl: p.api_url ?? undefined,
      };
    });
  }

  getProviderDetails(id: string, range?: string): ProviderDetails | null {
    const now = Date.now();
    const since = now - rangeToMs(range);
    const p = this.db.prepare('SELECT id, name, type, status, uptime FROM providers WHERE id = ?').get(id) as
      | { id: string; name: string; type: string; status: string; uptime: number }
      | undefined;
    if (!p) return null;
    const reqs = this.requestsSince(since).filter((r) => r.provider_id === id);
    const edges = buildBuckets(since, now);
    const buckets = edges.map(() => ({ durations: [] as number[], errors: 0, count: 0 }));
    for (const r of reqs) {
      const i = bucketIndex(r.ts, since, now);
      buckets[i].durations.push(r.duration_ms);
      buckets[i].count++;
      if (r.is_error) buckets[i].errors++;
    }
    const models = this.db
      .prepare('SELECT * FROM models WHERE provider_id = ?')
      .all(id) as Array<{ id: string; name: string }>;
    return {
      id: p.id,
      name: p.name,
      type: p.type,
      status: p.status,
      metrics: {
        responseTime: buckets.map((b) => avg(b.durations)),
        uptime: buckets.map(() => round(p.uptime)),
        errorRate: buckets.map((b) => (b.count ? round((b.errors / b.count) * 100) : 0)),
        requestCount: buckets.map((b) => b.count),
        timestamps: edges.map((e) => new Date(e).toISOString()),
      },
      models: models.map((m) => {
        const mr = reqs.filter((r) => r.model_id === m.id);
        return {
          id: m.id,
          name: m.name,
          requestCount: mr.length,
          avgLatency: avg(mr.map((r) => r.duration_ms)),
        };
      }),
    };
  }

  // ---- Models ------------------------------------------------------------
  getModels(range?: string): ModelSummary[] {
    const since = Date.now() - rangeToMs(range);
    const rows = this.db
      .prepare('SELECT * FROM models ORDER BY name')
      .all() as Array<{ id: string; name: string; provider_id: string; input_cost: number; output_cost: number }>;
    const reqs = this.requestsSince(since);
    return rows.map((m) => {
      const mr = reqs.filter((r) => r.model_id === m.id);
      return {
        id: m.id,
        name: m.name,
        provider: m.provider_id,
        inputCost: m.input_cost,
        outputCost: m.output_cost,
        requestCount: mr.length,
        avgLatency: avg(mr.map((r) => r.duration_ms)),
        errorCount: mr.filter((r) => r.is_error === 1).length,
        tokenUsage: mr.reduce((s, r) => s + r.tokens_in + r.tokens_out, 0),
        cost: round(mr.reduce((s, r) => s + r.cost, 0), 4),
      };
    });
  }

  getModelDetails(id: string, range?: string): ModelDetails | null {
    const now = Date.now();
    const since = now - rangeToMs(range);
    const m = this.db.prepare('SELECT * FROM models WHERE id = ?').get(id) as
      | { id: string; name: string; provider_id: string }
      | undefined;
    if (!m) return null;
    const reqs = this.requestsSince(since).filter((r) => r.model_id === id);
    const edges = buildBuckets(since, now);
    const buckets = edges.map(() => ({
      durations: [] as number[],
      errors: 0,
      count: 0,
      tokens: 0,
      cost: 0,
    }));
    for (const r of reqs) {
      const i = bucketIndex(r.ts, since, now);
      buckets[i].durations.push(r.duration_ms);
      buckets[i].count++;
      buckets[i].tokens += r.tokens_in + r.tokens_out;
      buckets[i].cost += r.cost;
      if (r.is_error) buckets[i].errors++;
    }
    const durations = reqs.map((r) => r.duration_ms);
    return {
      id: m.id,
      name: m.name,
      provider: m.provider_id,
      metrics: {
        requestCount: buckets.map((b) => b.count),
        avgLatency: buckets.map((b) => avg(b.durations)),
        errorCount: buckets.map((b) => b.errors),
        tokenUsage: buckets.map((b) => b.tokens),
        cost: buckets.map((b) => round(b.cost, 4)),
        timestamps: edges.map((e) => new Date(e).toISOString()),
      },
      performance: {
        p50: percentile(durations, 50),
        p95: percentile(durations, 95),
        p99: percentile(durations, 99),
      },
    };
  }

  // ---- Storage -----------------------------------------------------------
  getStorage(range?: string): StorageMetrics {
    const now = Date.now();
    const since = now - rangeToMs(range);

    // Live database size from SQLite page pragmas (reflects real file growth,
    // recomputed on every call so WebSocket pushes stay in sync with reality).
    const pragma = (name: string): number => {
      try {
        const row = this.db.prepare(`PRAGMA ${name}`).get() as Record<string, number> | undefined;
        return row ? (Object.values(row)[0] ?? 0) : 0;
      } catch {
        return 0;
      }
    };
    const pageCount = pragma('page_count');
    const pageSize = pragma('page_size');
    const dbBytes = pageCount * pageSize;

    // Live row counts backing the "Session Cache" and "Event Buffer" gauges.
    const sessionCount = (this.db.prepare('SELECT COUNT(*) AS n FROM requests').get() as { n: number }).n;
    const eventCount = (this.db.prepare('SELECT COUNT(*) AS n FROM events').get() as { n: number }).n;

    // Utilization is the real DB size against a soft capacity budget.
    const total = STORAGE_CAPACITY_BYTES;
    const used = Math.min(dbBytes, total);
    const pct = total ? (used / total) * 100 : 0;
    const alertLevel = pct >= 90 ? 'critical' : pct >= STORAGE_THRESHOLD ? 'warning' : 'normal';

    const samples = this.db
      .prepare('SELECT * FROM storage_samples WHERE ts >= ? ORDER BY ts ASC')
      .all(since) as Array<{ ts: number; used_size: number; total_size: number }>;

    return {
      totalSize: total,
      usedSize: used,
      fileCount: sessionCount,
      cacheSize: eventCount,
      dbSize: dbBytes,
      sessionCount,
      eventCount,
      threshold: STORAGE_THRESHOLD,
      alertLevel,
      history: {
        timestamps: samples.map((s) => new Date(s.ts).toISOString()),
        usage: samples.map((s) => round((s.used_size / (s.total_size || 1)) * 100)),
      },
    };
  }

  // ---- Tokens ------------------------------------------------------------
  getTokens(range?: string): TokenMetrics {
    const now = Date.now();
    const since = now - rangeToMs(range);
    const reqs = this.requestsSince(since);
    const inputTokens = reqs.reduce((s, r) => s + r.tokens_in, 0);
    const outputTokens = reqs.reduce((s, r) => s + r.tokens_out, 0);
    const totalCost = round(reqs.reduce((s, r) => s + r.cost, 0), 4);
    const totalTokens = inputTokens + outputTokens;

    const byModel = new Map<string, { tokens: number; cost: number }>();
    for (const r of reqs) {
      const e = byModel.get(r.model_id) ?? { tokens: 0, cost: 0 };
      e.tokens += r.tokens_in + r.tokens_out;
      e.cost += r.cost;
      byModel.set(r.model_id, e);
    }
    const topModels = [...byModel.entries()]
      .map(([model, v]) => ({
        model,
        tokens: v.tokens,
        cost: round(v.cost, 4),
        percentage: totalTokens ? round((v.tokens / totalTokens) * 100) : 0,
      }))
      .sort((a, b) => b.tokens - a.tokens)
      .slice(0, 5);

    const edges = buildBuckets(since, now);
    const tBuckets = edges.map(() => ({ tokens: 0, cost: 0 }));
    for (const r of reqs) {
      const i = bucketIndex(r.ts, since, now);
      tBuckets[i].tokens += r.tokens_in + r.tokens_out;
      tBuckets[i].cost += r.cost;
    }
    return {
      totalTokens,
      inputTokens,
      outputTokens,
      totalCost,
      avgCostPerRequest: reqs.length ? round(totalCost / reqs.length, 6) : 0,
      topModels,
      history: {
        timestamps: edges.map((e) => new Date(e).toISOString()),
        tokens: tBuckets.map((b) => b.tokens),
        cost: tBuckets.map((b) => round(b.cost, 4)),
      },
    };
  }

  // ---- Latency -----------------------------------------------------------
  getLatency(range?: string): LatencyMetrics {
    const now = Date.now();
    const since = now - rangeToMs(range);
    const reqs = this.requestsSince(since);
    const durations = reqs.map((r) => r.duration_ms);
    const modelName = this.modelNameMap();
    const providerName = this.providerNameMap();

    const slowestRequests = [...reqs]
      .sort((a, b) => b.duration_ms - a.duration_ms)
      .slice(0, 10)
      .map((r) => ({
        timestamp: new Date(r.ts).toISOString(),
        duration: round(r.duration_ms),
        provider: providerName.get(r.provider_id) ?? r.provider_id,
        model: modelName.get(r.model_id) ?? r.model_id,
      }));

    const edges = buildBuckets(since, now);
    const lBuckets = edges.map(() => [] as number[]);
    for (const r of reqs) lBuckets[bucketIndex(r.ts, since, now)].push(r.duration_ms);
    return {
      avgLatency: avg(durations),
      p50: percentile(durations, 50),
      p95: percentile(durations, 95),
      p99: percentile(durations, 99),
      slowestRequests,
      history: {
        timestamps: edges.map((e) => new Date(e).toISOString()),
        avg: lBuckets.map((b) => avg(b)),
        p50: lBuckets.map((b) => percentile(b, 50)),
        p95: lBuckets.map((b) => percentile(b, 95)),
        p99: lBuckets.map((b) => percentile(b, 99)),
        requestCount: lBuckets.map((b) => b.length),
      },
    };
  }

  // ---- Errors ------------------------------------------------------------
  getErrors(range?: string): ErrorMetrics {
    const now = Date.now();
    const since = now - rangeToMs(range);
    const reqs = this.requestsSince(since);
    const errorReqs = reqs.filter((r) => r.is_error === 1);
    const modelName = this.modelNameMap();
    const providerName = this.providerNameMap();

    const byType = new Map<string, { count: number; lastOccurred: number; message: string }>();
    for (const r of errorReqs) {
      const type = r.error_type ?? 'UnknownError';
      const e = byType.get(type) ?? { count: 0, lastOccurred: 0, message: r.error_message ?? '' };
      e.count++;
      if (r.ts > e.lastOccurred) {
        e.lastOccurred = r.ts;
        e.message = r.error_message ?? e.message;
      }
      byType.set(type, e);
    }
    const topErrors = [...byType.entries()]
      .map(([type, v]) => ({
        type,
        count: v.count,
        lastOccurred: new Date(v.lastOccurred).toISOString(),
        message: v.message,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const recentErrors = [...errorReqs]
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 20)
      .map((r) => ({
        timestamp: new Date(r.ts).toISOString(),
        type: r.error_type ?? 'UnknownError',
        message: r.error_message ?? '',
        provider: providerName.get(r.provider_id) ?? r.provider_id,
        model: modelName.get(r.model_id) ?? r.model_id,
      }));

    const edges = buildBuckets(since, now);
    const eBuckets = edges.map(() => ({ errors: 0, total: 0 }));
    for (const r of reqs) {
      const i = bucketIndex(r.ts, since, now);
      eBuckets[i].total++;
      if (r.is_error) eBuckets[i].errors++;
    }
    return {
      totalErrors: errorReqs.length,
      errorRate: reqs.length ? round((errorReqs.length / reqs.length) * 100) : 0,
      topErrors,
      recentErrors,
      history: {
        timestamps: edges.map((e) => new Date(e).toISOString()),
        errorCount: eBuckets.map((b) => b.errors),
        errorRate: eBuckets.map((b) => (b.total ? round((b.errors / b.total) * 100) : 0)),
      },
    };
  }

  // ---- Overview & Health -------------------------------------------------
  getOverview(range?: string): Overview {
    const providers = this.getProviders(range);
    const models = this.getModels(range);
    const storage = this.getStorage(range);
    const tokens = this.getTokens(range);
    const errors = this.getErrors(range);
    return {
      providers: {
        total: providers.length,
        healthy: providers.filter((p) => p.status === 'healthy').length,
        degraded: providers.filter((p) => p.status === 'degraded').length,
        down: providers.filter((p) => p.status === 'down').length,
      },
      models: {
        total: models.length,
        active: models.filter((m) => m.requestCount > 0).length,
        totalRequests: models.reduce((s, m) => s + m.requestCount, 0),
      },
      storage: {
        used: storage.usedSize,
        total: storage.totalSize,
        percentage: storage.totalSize ? round((storage.usedSize / storage.totalSize) * 100) : 0,
      },
      tokens: { total: tokens.totalTokens, cost: tokens.totalCost },
      errors: { total: errors.totalErrors, rate: errors.errorRate },
    };
  }

  getHealthScore(range?: string): HealthScore {
    const providers = this.getProviders(range);
    const latency = this.getLatency(range);
    const errors = this.getErrors(range);
    const storage = this.getStorage(range);

    const providersScore = providers.length
      ? clamp(round(avg(providers.map((p) => (p.status === 'healthy' ? 100 : p.status === 'degraded' ? 60 : 10)))))
      : 100;
    const errorsScore = clamp(round(100 - errors.errorRate * 5));
    const latencyScore = clamp(round(100 - latency.avgLatency / 100));
    const storagePct = storage.totalSize ? (storage.usedSize / storage.totalSize) * 100 : 0;
    const storageScore = clamp(round(100 - storagePct));
    const modelsScore = providersScore; // models inherit provider health
    const overall = round((providersScore + modelsScore + storageScore + errorsScore + latencyScore) / 5);
    return {
      overall,
      providers: providersScore,
      models: modelsScore,
      storage: storageScore,
      errors: errorsScore,
      latency: latencyScore,
      timestamp: new Date().toISOString(),
    };
  }

  // ---- Plugins -----------------------------------------------------------
  getPlugins(): PluginSummary[] {
    const rows = this.db.prepare('SELECT * FROM plugins ORDER BY name').all() as Array<{
      id: string;
      name: string;
      version: string;
      status: string;
      health: number;
      error_count: number;
      last_checked: number;
    }>;
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      version: r.version,
      status: r.status as PluginSummary['status'],
      health: round(r.health),
      lastChecked: new Date(r.last_checked).toISOString(),
      errorCount: r.error_count,
    }));
  }

  getPluginDetails(id: string): PluginDetails | null {
    const r = this.db.prepare('SELECT * FROM plugins WHERE id = ?').get(id) as
      | {
          id: string;
          name: string;
          version: string;
          status: string;
          health: number;
          config: string;
        }
      | undefined;
    if (!r) return null;
    const metrics = this.db
      .prepare('SELECT * FROM plugin_metrics WHERE plugin_id = ? ORDER BY ts ASC LIMIT 50')
      .all(id) as Array<{ ts: number; execution_time: number; error_count: number }>;
    const logs = this.db
      .prepare('SELECT * FROM plugin_logs WHERE plugin_id = ? ORDER BY ts DESC LIMIT 50')
      .all(id) as Array<{ ts: number; level: string; message: string }>;
    return {
      id: r.id,
      name: r.name,
      version: r.version,
      status: r.status,
      health: round(r.health),
      metrics: {
        executionTime: metrics.map((m) => round(m.execution_time)),
        errorCount: metrics.map((m) => m.error_count),
        timestamps: metrics.map((m) => new Date(m.ts).toISOString()),
      },
      config: safeJson(r.config, {}),
      logs: logs.map((l) => ({
        timestamp: new Date(l.ts).toISOString(),
        level: l.level,
        message: l.message,
      })),
    };
  }

  // ---- Config ------------------------------------------------------------
  getConfig(): AppConfig {
    const rows = this.db.prepare('SELECT key, value FROM config').all() as Array<{
      key: string;
      value: string;
    }>;
    const map = new Map(rows.map((r) => [r.key, safeJson(r.value, {})]));
    const asObject = (v: unknown): Record<string, unknown> =>
      v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
    return {
      providers: asObject(map.get('providers')),
      storage: asObject(map.get('storage')),
      monitoring: asObject(map.get('monitoring')),
      plugins: asObject(map.get('plugins')),
    };
  }

  updateConfig(partial: Partial<AppConfig>): AppConfig {
    const current = this.getConfig();
    const merged: AppConfig = {
      providers: { ...current.providers, ...(partial.providers ?? {}) },
      storage: { ...current.storage, ...(partial.storage ?? {}) },
      monitoring: { ...current.monitoring, ...(partial.monitoring ?? {}) },
      plugins: { ...current.plugins, ...(partial.plugins ?? {}) },
    };
    const stmt = this.db.prepare(
      'INSERT INTO config(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
    );
    withTransaction(this.db, () => {
      for (const key of Object.keys(merged) as Array<keyof AppConfig>) {
        stmt.run(key, JSON.stringify(merged[key]));
      }
    });
    return merged;
  }

  // ---- Alerts / Logs / Events -------------------------------------------
  getAlerts(status?: string): Alert[] {
    const rows = (
      status && status !== 'all'
        ? (this.db.prepare('SELECT * FROM alerts WHERE status = ? ORDER BY timestamp DESC').all(status) as any[])
        : (this.db.prepare('SELECT * FROM alerts ORDER BY timestamp DESC').all() as any[])
    ) as Array<{
      id: string;
      title: string;
      description: string;
      severity: string;
      status: string;
      source: string;
      timestamp: number;
      acknowledged_by: string | null;
      resolved_at: number | null;
    }>;
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      severity: r.severity as Alert['severity'],
      status: r.status as Alert['status'],
      source: r.source,
      timestamp: new Date(r.timestamp).toISOString(),
      acknowledgedBy: r.acknowledged_by ?? undefined,
      resolvedAt: r.resolved_at ? new Date(r.resolved_at).toISOString() : undefined,
    }));
  }

  updateAlertStatus(id: string, status: Alert['status']): Alert | null {
    const resolvedAt = status === 'resolved' ? Date.now() : null;
    const info = this.db
      .prepare('UPDATE alerts SET status = ?, resolved_at = ? WHERE id = ?')
      .run(status, resolvedAt, id);
    if (!info.changes) {
      return null; // No such alert.
    }
    const r = this.db.prepare('SELECT * FROM alerts WHERE id = ?').get(id) as
      | {
          id: string;
          title: string;
          description: string;
          severity: string;
          status: string;
          source: string;
          timestamp: number;
          acknowledged_by: string | null;
          resolved_at: number | null;
        }
      | undefined;
    if (!r) return null;
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      severity: r.severity as Alert['severity'],
      status: r.status as Alert['status'],
      source: r.source,
      timestamp: new Date(r.timestamp).toISOString(),
      acknowledgedBy: r.acknowledged_by ?? undefined,
      resolvedAt: r.resolved_at ? new Date(r.resolved_at).toISOString() : undefined,
    };
  }

  getLogs(level?: string, limit = 200): LogEntry[] {
    const rows = (
      level && level !== 'all'
        ? (this.db
            .prepare('SELECT * FROM logs WHERE level = ? ORDER BY ts DESC LIMIT ?')
            .all(level, limit) as any[])
        : (this.db.prepare('SELECT * FROM logs ORDER BY ts DESC LIMIT ?').all(limit) as any[])
    ) as Array<{
      id: string;
      ts: number;
      level: string;
      message: string;
      source: string;
      metadata: string | null;
    }>;
    return rows.map((r) => ({
      id: r.id,
      timestamp: new Date(r.ts).toISOString(),
      level: r.level as LogEntry['level'],
      message: r.message,
      source: r.source,
      metadata: r.metadata ? safeJson(r.metadata, {}) : undefined,
    }));
  }

  getEvents(limit = 200): EventEntry[] {
    const rows = this.db
      .prepare('SELECT * FROM events ORDER BY ts DESC LIMIT ?')
      .all(limit) as Array<{
      id: string;
      ts: number;
      type: string;
      source: string;
      message: string;
      metadata: string | null;
    }>;
    return rows.map((r) => ({
      id: r.id,
      timestamp: new Date(r.ts).toISOString(),
      type: r.type,
      source: r.source,
      message: r.message,
      metadata: r.metadata ? safeJson(r.metadata, {}) : undefined,
    }));
  }

  // ---- Ingestion ---------------------------------------------------------
  recordRequest(input: RecordRequestInput): void {
    this.db
      .prepare(
        `INSERT INTO requests(ts, provider_id, model_id, duration_ms, tokens_in, tokens_out, cost, is_error, error_type, error_message)
         VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        input.ts ?? Date.now(),
        input.providerId,
        input.modelId,
        input.durationMs,
        input.tokensIn,
        input.tokensOut,
        input.cost,
        input.isError ? 1 : 0,
        input.errorType ?? null,
        input.errorMessage ?? null
      );
  }

  addLog(level: LogEntry['level'], message: string, source = 'system', metadata?: Record<string, unknown>): void {
    this.db
      .prepare('INSERT INTO logs(id, ts, level, message, source, metadata) VALUES(?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), Date.now(), level, message, source, metadata ? JSON.stringify(metadata) : null);
  }

  addEvent(type: string, message: string, source = 'system', metadata?: Record<string, unknown>): void {
    this.db
      .prepare('INSERT INTO events(id, ts, type, source, message, metadata) VALUES(?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), Date.now(), type, source, message, metadata ? JSON.stringify(metadata) : null);
  }

  isEmpty(): boolean {
    const row = this.db.prepare('SELECT COUNT(*) as n FROM providers').get() as { n: number };
    return row.n === 0;
  }

  // ---- Provider Management -----------------------------------------------

  /** Known provider types with default API URLs. */
  private readonly PROVIDER_TYPES: Array<{ id: string; name: string; defaultUrl: string }> = [
    { id: 'anthropic', name: 'Anthropic', defaultUrl: 'https://api.anthropic.com' },
    { id: 'openai', name: 'OpenAI', defaultUrl: 'https://api.openai.com' },
    { id: 'google', name: 'Google AI', defaultUrl: 'https://generativelanguage.googleapis.com' },
    { id: 'groq', name: 'Groq', defaultUrl: 'https://api.groq.com' },
    { id: 'together', name: 'Together AI', defaultUrl: 'https://api.together.xyz' },
    { id: 'openrouter', name: 'OpenRouter', defaultUrl: 'https://api.openrouter.ai' },
    { id: 'deepseek', name: 'DeepSeek', defaultUrl: 'https://api.deepseek.com' },
    { id: 'custom', name: 'Custom API', defaultUrl: '' },
  ];

  getProviderTypes(): Array<{ id: string; name: string; defaultUrl: string }> {
    return this.PROVIDER_TYPES;
  }

  addProvider(input: {
    name: string;
    type: string;
    apiKey?: string;
    apiUrl?: string;
  }): ProviderSummary {
    const id = `${input.type}-${randomUUID().slice(0, 8)}`;
    const now = Date.now();
    const typeInfo = this.PROVIDER_TYPES.find((t) => t.id === input.type);
    const apiUrl = input.apiUrl || typeInfo?.defaultUrl || '';

    this.db
      .prepare(
        'INSERT INTO providers(id, name, type, status, uptime, api_key, api_url, last_checked) VALUES(?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .run(id, input.name, input.type, 'healthy', 100, input.apiKey ?? null, apiUrl, now);

    return {
      id,
      name: input.name,
      type: input.type,
      status: 'healthy',
      responseTime: 0,
      uptime: 100,
      lastChecked: new Date(now).toISOString(),
      errorRate: 0,
      requestCount: 0,
    };
  }

  // ---- Provider health checks -------------------------------------------

  /** Providers that have an api_url set, for the background prober to ping. */
  listProvidersForHealth(): Array<{ id: string; name: string; apiUrl: string }> {
    const rows = this.db
      .prepare("SELECT id, name, api_url FROM providers WHERE api_url IS NOT NULL AND api_url != ''")
      .all() as Array<{ id: string; name: string; api_url: string }>;
    return rows.map((r) => ({ id: r.id, name: r.name, apiUrl: r.api_url }));
  }

  /**
   * Record one health probe result and refresh the provider's rolling uptime,
   * status, and last_checked. Uptime is the success ratio over the recent
   * window of checks so a single blip does not zero it out.
   */
  recordHealthCheck(input: {
    providerId: string;
    ok: boolean;
    latencyMs?: number | null;
    statusCode?: number | null;
    error?: string | null;
    ts?: number;
  }): void {
    const ts = input.ts ?? Date.now();
    this.db
      .prepare(
        'INSERT INTO health_checks(provider_id, ts, ok, latency_ms, status_code, error) VALUES(?, ?, ?, ?, ?, ?)'
      )
      .run(
        input.providerId,
        ts,
        input.ok ? 1 : 0,
        input.latencyMs ?? null,
        input.statusCode ?? null,
        input.error ?? null
      );

    // Rolling uptime over the last 24h of checks (bounded to a sane count).
    const since = ts - 24 * 60 * 60 * 1000;
    const agg = this.db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           SUM(ok) AS up
         FROM (
           SELECT ok FROM health_checks
           WHERE provider_id = ? AND ts >= ?
           ORDER BY ts DESC LIMIT 500
         )`
      )
      .get(input.providerId, since) as { total: number; up: number | null };

    const total = agg.total || 0;
    const up = agg.up ?? 0;
    const uptime = total > 0 ? round((up / total) * 100) : input.ok ? 100 : 0;
    // Classify THIS probe by its HTTP status, then fold uptime in. A 403/429
    // means "up but refused the anonymous probe" → degraded, not healthy; a
    // 404/5xx or network failure → down. Only 2xx/3xx can be healthy.
    const cls = classifyProbeStatus(input.ok, input.statusCode ?? null);
    const status = probeClassToStatus(cls, uptime);

    this.db
      .prepare('UPDATE providers SET uptime = ?, status = ?, last_checked = ? WHERE id = ?')
      .run(uptime, status, ts, input.providerId);
  }

  /**
   * Class of the most recent reachability probe for a provider. Used to derive
   * status for providers with no request traffic yet. Defaults to 'down' when
   * the provider has never been probed.
   */
  private latestProbeClass(providerId: string): ProbeClass {
    const row = this.db
      .prepare(
        'SELECT ok, status_code FROM health_checks WHERE provider_id = ? ORDER BY ts DESC LIMIT 1'
      )
      .get(providerId) as { ok: number; status_code: number | null } | undefined;
    if (!row) return 'down';
    return classifyProbeStatus(row.ok === 1, row.status_code);
  }

  /** Average probe latency (ms) over the recent window, per provider id. */
  private healthLatency(providerId: string, sinceMs: number): number {
    const rows = this.db
      .prepare(
        'SELECT latency_ms FROM health_checks WHERE provider_id = ? AND ts >= ? AND ok = 1 AND latency_ms IS NOT NULL ORDER BY ts DESC LIMIT 100'
      )
      .all(providerId, sinceMs) as Array<{ latency_ms: number }>;
    return avg(rows.map((r) => r.latency_ms));
  }

  // ---- Model Management -------------------------------------------------

  getProviderModels(providerId: string, range?: string): Array<{
    id: string;
    name: string;
    inputCost: number;
    outputCost: number;
    requestCount: number;
    avgLatency: number;
    errorCount: number;
    tokenUsage: number;
    cost: number;
  }> {
    const since = Date.now() - rangeToMs(range);
    const models = this.db
      .prepare('SELECT * FROM models WHERE provider_id = ? ORDER BY name')
      .all(providerId) as Array<{
        id: string;
        name: string;
        input_cost: number;
        output_cost: number;
      }>;
    const reqs = this.requestsSince(since).filter((r) => r.provider_id === providerId);

    return models.map((m) => {
      const mr = reqs.filter((r) => r.model_id === m.id);
      return {
        id: m.id,
        name: m.name,
        inputCost: m.input_cost,
        outputCost: m.output_cost,
        requestCount: mr.length,
        avgLatency: mr.length > 0 ? avg(mr.map((r) => r.duration_ms)) : 0,
        errorCount: mr.filter((r) => r.is_error === 1).length,
        tokenUsage: mr.reduce((s, r) => s + r.tokens_in + r.tokens_out, 0),
        cost: round(mr.reduce((s, r) => s + r.cost, 0), 4),
      };
    });
  }

  /**
   * Idempotently ensure a model row exists for (providerId, modelName) and
   * return its stable id. Unlike addModel this never throws on duplicates — it
   * is meant for ingestion paths that see the same model repeatedly.
   */
  ensureModel(providerId: string, modelName: string): string {
    const id = `${providerId}-${modelName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
    const existing = this.db.prepare('SELECT id FROM models WHERE id = ?').get(id);
    if (!existing) {
      this.db
        .prepare('INSERT INTO models(id, name, provider_id, input_cost, output_cost) VALUES(?, ?, ?, ?, ?)')
        .run(id, modelName, providerId, 0, 0);
    }
    return id;
  }

  addModel(input: {
    name: string;
    providerId: string;
    inputCost?: number;
    outputCost?: number;
  }): ModelSummary {
    const id = `${input.providerId}-${input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
    const inputCost = input.inputCost ?? 0;
    const outputCost = input.outputCost ?? 0;

    const existing = this.db.prepare('SELECT id FROM models WHERE id = ?').get(id);
    if (existing) {
      throw new StorageError(
        'CONFLICT',
        `A model named "${input.name}" already exists for this provider`
      );
    }

    this.db
      .prepare('INSERT INTO models(id, name, provider_id, input_cost, output_cost) VALUES(?, ?, ?, ?, ?)')
      .run(id, input.name, input.providerId, inputCost, outputCost);

    return {
      id,
      name: input.name,
      provider: input.providerId,
      requestCount: 0,
      avgLatency: 0,
      errorCount: 0,
      tokenUsage: 0,
      cost: 0,
    };
  }

  updateModel(input: {
    id: string;
    name: string;
    inputCost?: number;
    outputCost?: number;
  }): ModelSummary {
    const inputCost = input.inputCost ?? 0;
    const outputCost = input.outputCost ?? 0;

    const info = this.db
      .prepare('UPDATE models SET name = ?, input_cost = ?, output_cost = ? WHERE id = ?')
      .run(input.name, inputCost, outputCost, input.id);

    if (!info.changes) {
      throw new StorageError('NOT_FOUND', `Model "${input.id}" not found`);
    }

    const model = this.db.prepare('SELECT * FROM models WHERE id = ?').get(input.id) as
      | { id: string; name: string; provider_id: string }
      | undefined;
    if (!model) {
      throw new StorageError('NOT_FOUND', `Model "${input.id}" not found`);
    }
    return {
      id: model.id,
      name: model.name,
      provider: model.provider_id,
      requestCount: 0,
      avgLatency: 0,
      errorCount: 0,
      tokenUsage: 0,
      cost: 0,
    };
  }

  deleteProvider(id: string): boolean {
    const exists = this.db.prepare('SELECT COUNT(*) as n FROM providers WHERE id = ?').get(id) as { n: number };
    if (exists.n === 0) return false;

    withTransaction(this.db, () => {
      this.db.prepare('DELETE FROM requests WHERE provider_id = ?').run(id);
      this.db.prepare('DELETE FROM models WHERE provider_id = ?').run(id);
      this.db.prepare('DELETE FROM providers WHERE id = ?').run(id);
    });
    return true;
  }

  // ---- private helpers ---------------------------------------------------
  private modelNameMap(): Map<string, string> {
    const rows = this.db.prepare('SELECT id, name FROM models').all() as Array<{
      id: string;
      name: string;
    }>;
    return new Map(rows.map((r) => [r.id, r.name]));
  }

  private providerNameMap(): Map<string, string> {
    const rows = this.db.prepare('SELECT id, name FROM providers').all() as Array<{
      id: string;
      name: string;
    }>;
    return new Map(rows.map((r) => [r.id, r.name]));
  }
}

function safeJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
