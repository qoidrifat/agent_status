/**
 * Seed realistic demo data so the dashboard is populated on first run.
 * Safe to call repeatedly; it only seeds when the database is empty.
 */
import { randomUUID } from 'node:crypto';
import type { Db } from './database.js';
import { withTransaction } from './database.js';
import { Repository } from './repository.js';

interface SeedProvider {
  id: string;
  name: string;
  type: string;
  uptime: number;
  baseLatency: number;
  errorRate: number; // 0..1
  models: Array<{ id: string; name: string; inCost: number; outCost: number }>;
}

const PROVIDERS: SeedProvider[] = [
  {
    id: 'anthropic',
    name: 'Anthropic',
    type: 'api',
    uptime: 99.95,
    baseLatency: 850,
    errorRate: 0.012,
    models: [
      { id: 'claude-opus-4', name: 'Claude Opus 4', inCost: 15 / 1e6, outCost: 75 / 1e6 },
      { id: 'claude-opus-4-5', name: 'Claude Opus 4.5', inCost: 12 / 1e6, outCost: 60 / 1e6 },
      { id: 'claude-sonnet-4', name: 'Claude Sonnet 4', inCost: 3 / 1e6, outCost: 15 / 1e6 },
      { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5', inCost: 2 / 1e6, outCost: 10 / 1e6 },
      { id: 'claude-haiku-3-5', name: 'Claude Haiku 3.5', inCost: 0.25 / 1e6, outCost: 1.25 / 1e6 },
    ],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    type: 'api',
    uptime: 99.4,
    baseLatency: 1100,
    errorRate: 0.03,
    models: [
      { id: 'gpt-4o', name: 'GPT-4o', inCost: 2.5 / 1e6, outCost: 10 / 1e6 },
      { id: 'gpt-4o-mini', name: 'GPT-4o mini', inCost: 0.15 / 1e6, outCost: 0.6 / 1e6 },
      { id: 'gpt-4-1', name: 'GPT-4.1', inCost: 2 / 1e6, outCost: 8 / 1e6 },
      { id: 'gpt-4-1-mini', name: 'GPT-4.1 mini', inCost: 0.20 / 1e6, outCost: 0.80 / 1e6 },
      { id: 'gpt-4-1-nano', name: 'GPT-4.1 nano', inCost: 0.10 / 1e6, outCost: 0.40 / 1e6 },
      { id: 'o3-mini', name: 'o3-mini', inCost: 1.10 / 1e6, outCost: 4.40 / 1e6 },
    ],
  },
  {
    id: 'google',
    name: 'Google',
    type: 'api',
    uptime: 99.6,
    baseLatency: 950,
    errorRate: 0.02,
    models: [
      { id: 'gemini-2-5-pro', name: 'Gemini 2.5 Pro', inCost: 1.25 / 1e6, outCost: 10 / 1e6 },
      { id: 'gemini-2-5-flash', name: 'Gemini 2.5 Flash', inCost: 0.30 / 1e6, outCost: 2.50 / 1e6 },
      { id: 'gemini-3-5-flash', name: 'Gemini 3.5 Flash', inCost: 1.50 / 1e6, outCost: 9 / 1e6 },
    ],
  },
  {
    id: 'mistral',
    name: 'Mistral',
    type: 'api',
    uptime: 99.3,
    baseLatency: 780,
    errorRate: 0.025,
    models: [
      { id: 'mistral-large-2', name: 'Mistral Large 2', inCost: 2 / 1e6, outCost: 6 / 1e6 },
      { id: 'mistral-small', name: 'Mistral Small', inCost: 0.20 / 1e6, outCost: 0.60 / 1e6 },
      { id: 'codestral', name: 'Codestral', inCost: 0.30 / 1e6, outCost: 0.90 / 1e6 },
      { id: 'mistral-nemo', name: 'Mistral Nemo', inCost: 0.15 / 1e6, outCost: 0.60 / 1e6 },
    ],
  },
  {
    id: 'local',
    name: 'Local (Ollama)',
    type: 'local',
    uptime: 98.2,
    baseLatency: 420,
    errorRate: 0.05,
    models: [
      { id: 'llama-3-1-70b', name: 'Llama 3.1 70B', inCost: 0, outCost: 0 },
      { id: 'deepseek-v3', name: 'DeepSeek V3', inCost: 0, outCost: 0 },
      { id: 'mistral-7b', name: 'Mistral 7B', inCost: 0, outCost: 0 },
    ],
  },
];

const ERROR_TYPES = [
  { type: 'RateLimitError', message: 'Rate limit exceeded (429)' },
  { type: 'TimeoutError', message: 'Request timed out after 60000ms' },
  { type: 'AuthenticationError', message: 'Invalid API key (401)' },
  { type: 'OverloadedError', message: 'Service temporarily overloaded (529)' },
];

function gaussian(mean: number, stdev: number): number {
  const u = 1 - Math.random();
  const v = Math.random();
  const result = mean + stdev * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  // Guard against Infinity/NaN (u → 0); SQLite would store those as NULL.
  return isFinite(result) ? result : mean;
}

/** IDs of the demo providers created by seedDatabase. */
export const SEED_PROVIDER_IDS: readonly string[] = PROVIDERS.map((p) => p.id);

/**
 * Remove demo/seed data from an existing database so the dashboard reflects only
 * real ingested activity. Deletes the seeded providers and their requests/models
 * (real providers like a user-added "AgentRouter" are left untouched). Returns
 * the number of seed providers removed.
 */
export function purgeSeedData(db: Db): number {
  const delReq = db.prepare('DELETE FROM requests WHERE provider_id = ?');
  const delModel = db.prepare('DELETE FROM models WHERE provider_id = ?');
  const delProvider = db.prepare('DELETE FROM providers WHERE id = ?');
  let removed = 0;
  withTransaction(db, () => {
    for (const id of SEED_PROVIDER_IDS) {
      const existed = db.prepare('SELECT 1 FROM providers WHERE id = ?').get(id);
      delReq.run(id);
      delModel.run(id);
      delProvider.run(id);
      if (existed) removed++;
    }
  });
  return removed;
}

export function seedDatabase(db: Db, opts: { days?: number; requestsPerDay?: number } = {}): void {
  const repo = new Repository(db);
  if (!repo.isEmpty()) return;

  const days = opts.days ?? 7;
  const perDay = opts.requestsPerDay ?? 1200;
  const now = Date.now();
  const start = now - days * 24 * 60 * 60 * 1000;

  const insertProvider = db.prepare(
    'INSERT INTO providers(id, name, type, status, uptime, last_checked) VALUES(?, ?, ?, ?, ?, ?)'
  );
  const insertModel = db.prepare('INSERT INTO models(id, name, provider_id, input_cost, output_cost) VALUES(?, ?, ?, ?, ?)');

  withTransaction(db, () => {
    for (const p of PROVIDERS) {
      const status = p.uptime >= 99.5 ? 'healthy' : p.uptime >= 98.5 ? 'degraded' : 'down';
      insertProvider.run(p.id, p.name, p.type, status, p.uptime, now);
      for (const m of p.models) insertModel.run(m.id, m.name, p.id, m.inCost, m.outCost);
    }

    // Requests fact table.
    for (let i = 0; i < days * perDay; i++) {
      const ts = Math.floor(start + Math.random() * (now - start));
      const p = PROVIDERS[Math.floor(Math.random() * PROVIDERS.length)];
      const m = p.models[Math.floor(Math.random() * p.models.length)];
      const duration = Math.max(50, gaussian(p.baseLatency, p.baseLatency * 0.4));
      const tokensIn = Math.floor(Math.max(10, gaussian(1800, 900)));
      const tokensOut = Math.floor(Math.max(5, gaussian(700, 400)));
      const cost = tokensIn * m.inCost + tokensOut * m.outCost;
      const isError = Math.random() < p.errorRate;
      const err = isError ? ERROR_TYPES[Math.floor(Math.random() * ERROR_TYPES.length)] : null;
      repo.recordRequest({
        ts,
        providerId: p.id,
        modelId: m.id,
        durationMs: Math.round(duration),
        tokensIn,
        tokensOut,
        cost,
        isError,
        errorType: err?.type,
        errorMessage: err?.message,
      });
    }

    // Storage samples (growing usage over time).
    const total = 5 * 1024 * 1024 * 1024; // 5 GB
    const insertStorage = db.prepare(
      'INSERT INTO storage_samples(ts, total_size, used_size, file_count, cache_size, db_size) VALUES(?, ?, ?, ?, ?, ?)'
    );
    for (let i = 0; i <= days * 24; i++) {
      const ts = start + i * 60 * 60 * 1000;
      const progress = i / (days * 24);
      const used = Math.floor(total * (0.35 + progress * 0.25 + Math.random() * 0.02));
      insertStorage.run(
        ts,
        total,
        used,
        Math.floor(1200 + progress * 800),
        Math.floor(used * 0.15),
        Math.floor(used * 0.55)
      );
    }

    // Plugins.
    const insertPlugin = db.prepare(
      'INSERT INTO plugins(id, name, version, status, health, error_count, last_checked, config) VALUES(?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const plugins = [
      { id: 'logging-plugin', name: 'Enhanced Logging', status: 'active', health: 99, errors: 0 },
      { id: 'metrics-export', name: 'Metrics Export', status: 'active', health: 96, errors: 2 },
      { id: 'notification', name: 'Notifications', status: 'inactive', health: 100, errors: 0 },
    ];
    const insertPluginMetric = db.prepare(
      'INSERT INTO plugin_metrics(plugin_id, ts, execution_time, error_count) VALUES(?, ?, ?, ?)'
    );
    const insertPluginLog = db.prepare(
      'INSERT INTO plugin_logs(plugin_id, ts, level, message) VALUES(?, ?, ?, ?)'
    );
    for (const pl of plugins) {
      insertPlugin.run(
        pl.id,
        pl.name,
        '1.0.0',
        pl.status,
        pl.health,
        pl.errors,
        now,
        JSON.stringify({ enabled: pl.status === 'active' })
      );
      for (let i = 0; i < 24; i++) {
        insertPluginMetric.run(
          pl.id,
          now - (24 - i) * 60 * 60 * 1000,
          Math.round(gaussian(12, 4)),
          Math.random() < 0.05 ? 1 : 0
        );
      }
      insertPluginLog.run(pl.id, now, 'info', `${pl.name} initialized`);
    }

    // Config defaults.
    const repoCfg = new Repository(db);
    repoCfg.updateConfig({
      providers: { defaultProvider: 'anthropic', timeout: 60000 },
      storage: { retentionDays: 90, autoCleanup: true, threshold: 80 },
      monitoring: { refreshInterval: 30, alertThreshold: 'warning' },
      plugins: { autoUpdate: false },
    });

    // Alerts.
    const insertAlert = db.prepare(
      'INSERT INTO alerts(id, title, description, severity, status, source, timestamp, acknowledged_by, resolved_at) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertAlert.run(
      randomUUID(),
      'Elevated error rate on OpenAI',
      'Error rate exceeded 2% threshold over the last hour.',
      'warning',
      'active',
      'monitor',
      now - 35 * 60 * 1000,
      null,
      null
    );
    insertAlert.run(
      randomUUID(),
      'Storage usage above 75%',
      'Local storage usage is trending toward the configured threshold.',
      'info',
      'acknowledged',
      'storage',
      now - 3 * 60 * 60 * 1000,
      'admin',
      null
    );
    insertAlert.run(
      randomUUID(),
      'Provider timeout spike resolved',
      'Local provider latency returned to normal.',
      'warning',
      'resolved',
      'monitor',
      now - 26 * 60 * 60 * 1000,
      'admin',
      now - 25 * 60 * 60 * 1000
    );

    // Logs.
    const insertLog = db.prepare(
      'INSERT INTO logs(id, ts, level, message, source, metadata) VALUES(?, ?, ?, ?, ?, ?)'
    );
    const logTemplates: Array<[string, string, string]> = [
      ['info', 'Health check completed', 'monitor'],
      ['info', 'Telemetry flush succeeded', 'telemetry'],
      ['warning', 'Provider latency above baseline', 'monitor'],
      ['error', 'Request failed: RateLimitError', 'collector'],
      ['debug', 'Aggregation window rolled over', 'aggregator'],
    ];
    for (let i = 0; i < 120; i++) {
      const [level, msg, source] = logTemplates[i % logTemplates.length];
      insertLog.run(randomUUID(), now - i * 90 * 1000, level, msg, source, null);
    }

    // Events.
    const insertEvent = db.prepare(
      'INSERT INTO events(id, ts, type, source, message, metadata) VALUES(?, ?, ?, ?, ?, ?)'
    );
    const eventTemplates: Array<[string, string, string]> = [
      ['session.start', 'claude-code', 'Session started'],
      ['tool.use', 'claude-code', 'Tool executed: Read'],
      ['provider.degraded', 'monitor', 'OpenAI marked degraded'],
      ['plugin.loaded', 'plugins', 'Enhanced Logging loaded'],
      ['config.change', 'api', 'Configuration updated'],
    ];
    for (let i = 0; i < 80; i++) {
      const [type, source, msg] = eventTemplates[i % eventTemplates.length];
      insertEvent.run(randomUUID(), now - i * 5 * 60 * 1000, type, source, msg, null);
    }
  });
}
