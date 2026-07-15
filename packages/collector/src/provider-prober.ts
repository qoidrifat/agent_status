/**
 * Provider prober — keeps the providers page live independently of traffic.
 *
 * For every provider that has an api_url configured, periodically issue a cheap
 * request and measure round-trip latency + reachability, then POST the result to
 * the API's /api/providers/:id/health endpoint (which records it and broadcasts
 * a WebSocket update).
 *
 * **Anonymous probes** (no api_key): any HTTP response — including 401/403/404 —
 * means the host is up, so only network errors / timeouts count as down. This
 * avoids needing the API key just to prove liveness, but auth-requiring providers
 * land in the 'auth' probe class → 'degraded' status.
 *
 * **Authenticated probes** (api_key present): call a known model-listing endpoint
 * (e.g. /v1/models) with the provider's API key. A 2xx/3xx response proves the
 * provider is actually serving → 'serving' → 'healthy'. This upgrades providers
 * that were previously stuck at 'degraded' because the anonymous probe returned
 * 401/403.
 *
 * Targets are resolved from the **local DB** when `db` is provided, which also
 * gives access to api_key and provider type. When `db` is absent the prober falls
 * back to the API endpoint (no api_key — anonymous-only).
 */

import { classifyProbeStatus, type Db, type ProbeClass } from '@agent-status/storage';

export interface ProberOptions {
  apiUrl?: string;
  /** Probe interval in ms. */
  intervalMs?: number;
  /** Per-probe timeout in ms. */
  timeoutMs?: number;
  /**
   * Local DB connection. When set, the prober reads api_key + type directly
   * from the DB so it can perform authenticated probes against known provider
   * model-listing endpoints. Without this, probes are anonymous (GET the api_url
   * directly), which means auth-requiring providers will always be 'degraded'.
   */
  db?: Db;
  onProbe?: (info: {
    name: string;
    ok: boolean;
    latencyMs: number | null;
    statusCode: number | null;
    statusClass: ProbeClass;
  }) => void;
  onError?: (msg: string) => void;
}

interface HealthTarget {
  id: string;
  name: string;
  type: string;
  apiUrl: string;
  apiKey: string | null;
}

// ---------------------------------------------------------------------------
// Auth probe configuration per provider type
// ---------------------------------------------------------------------------

interface AuthProbeConfig {
  /** URL path appended to the provider's api_url for the authenticated probe. */
  path: string;
  /** HTTP header name for the API key. */
  authHeader: string;
  /** Optional prefix for the header value (e.g. "Bearer "). */
  authPrefix?: string;
}

const AUTH_PROBE_CONFIG: Record<string, AuthProbeConfig> = {
  openai:     { path: '/v1/models', authHeader: 'Authorization', authPrefix: 'Bearer ' },
  anthropic:  { path: '/v1/models', authHeader: 'x-api-key' },
  google:     { path: '/v1/models', authHeader: 'x-goog-api-key' },
  groq:       { path: '/v1/models', authHeader: 'Authorization', authPrefix: 'Bearer ' },
  together:   { path: '/v1/models', authHeader: 'Authorization', authPrefix: 'Bearer ' },
  deepseek:   { path: '/v1/models', authHeader: 'Authorization', authPrefix: 'Bearer ' },
  openrouter: { path: '/v1/models', authHeader: 'Authorization', authPrefix: 'Bearer ' },
  /** custom — OpenAI-compatible fallback for self-hosted / local providers. */
  custom:     { path: '/v1/models', authHeader: 'Authorization', authPrefix: 'Bearer ' },
};

// ---------------------------------------------------------------------------
// Probing
// ---------------------------------------------------------------------------

interface ProbeResult {
  ok: boolean;
  latencyMs: number | null;
  statusCode: number | null;
  error: string | null;
}

/**
 * Anonymous probe: GET the URL directly. Any HTTP response (including 4xx/5xx)
 * counts as reachable; only network errors / timeouts are down.
 */
async function probeAnonymous(url: string, timeoutMs: number): Promise<ProbeResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    const latencyMs = Date.now() - start;
    return { ok: true, latencyMs, statusCode: res.status, error: null };
  } catch (err) {
    return {
      ok: false,
      latencyMs: null,
      statusCode: null,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Authenticated probe: call a known model-listing endpoint (e.g. /v1/models)
 * with the provider's API key. A 2xx/3xx response means the key works and the
 * provider is serving; 401/403 means the key is bad or expired; network failure
 * means down.
 */
async function probeAuthenticated(
  target: HealthTarget,
  config: AuthProbeConfig,
  timeoutMs: number,
): Promise<ProbeResult> {
  const baseUrl = target.apiUrl.replace(/\/+$/, '');
  const url = `${baseUrl}${config.path}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  headers[config.authHeader] = (config.authPrefix ?? '') + target.apiKey;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, { method: 'GET', headers, signal: controller.signal });
    const latencyMs = Date.now() - start;
    return { ok: true, latencyMs, statusCode: res.status, error: null };
  } catch (err) {
    return {
      ok: false,
      latencyMs: null,
      statusCode: null,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Target resolution
// ---------------------------------------------------------------------------

/**
 * Resolve probe targets from the local DB. This gives us access to api_key and
 * type, enabling authenticated probes.
 */
function loadTargetsFromDb(db: Db): HealthTarget[] {
  const rows = db
    .prepare(
      "SELECT id, name, type, api_url, api_key FROM providers WHERE api_url IS NOT NULL AND api_url != ''",
    )
    .all() as Array<{
      id: string;
      name: string;
      type: string;
      api_url: string;
      api_key: string | null;
    }>;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    apiUrl: r.api_url,
    apiKey: r.api_key ?? null,
  }));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Start the provider prober. Returns a stop() function.
 *
 * When `opts.db` is provided, the prober:
 * 1. Reads providers (with api_key + type) from the local DB.
 * 2. For providers with an api_key and a known auth config, performs an
 *    **authenticated probe** against the provider's model-listing endpoint
 *    (e.g. /v1/models for OpenAI-compatible APIs).
 * 3. For providers without an api_key (or with an unknown type), uses the
 *    current **anonymous probe** (GET api_url directly).
 *
 * When `opts.db` is NOT provided, targets are fetched from the API endpoint
 * (no api_key available) and all probes are anonymous.
 */
export function startProviderProber(opts: ProberOptions = {}): () => void {
  const apiUrl = (opts.apiUrl ?? 'http://localhost:3001').replace(/\/$/, '');
  const intervalMs = opts.intervalMs ?? 30_000;
  const timeoutMs = opts.timeoutMs ?? 8_000;
  const db = opts.db ?? null;
  const onProbe = opts.onProbe ?? (() => {});
  const onError = opts.onError ?? (() => {});
  let stopped = false;

  async function fetchTargets(): Promise<HealthTarget[]> {
    if (db) {
      // Local DB path — also gives us api_key + type for auth probes.
      return loadTargetsFromDb(db);
    }
    // Fallback: API path (anonymous only).
    try {
      const res = await fetch(`${apiUrl}/api/providers`);
      if (!res.ok) {
        onError(`could not list providers (HTTP ${res.status})`);
        return [];
      }
      const providers = (await res.json()) as Array<{
        id: string;
        name: string;
        type?: string;
        apiUrl?: string;
      }>;
      return providers
        .filter((p): p is HealthTarget => typeof p.apiUrl === 'string' && p.apiUrl.length > 0)
        .map((p) => ({
          id: p.id,
          name: p.name,
          type: p.type ?? 'custom',
          apiUrl: p.apiUrl,
          apiKey: null,
        }));
    } catch (err) {
      onError(`list providers failed: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  async function reportHealth(
    target: HealthTarget,
    result: ProbeResult,
  ): Promise<void> {
    try {
      await fetch(`${apiUrl}/api/providers/${encodeURIComponent(target.id)}/health`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ok: result.ok,
          latencyMs: result.latencyMs,
          statusCode: result.statusCode,
          error: result.error,
        }),
      });
    } catch (err) {
      onError(`report health failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  /** Probe one target: authenticated when possible, anonymous otherwise. */
  async function probeTarget(target: HealthTarget): Promise<ProbeResult> {
    // If we have an api_key AND a known auth config, use the authenticated probe.
    const authConfig = target.apiKey ? AUTH_PROBE_CONFIG[target.type] : null;
    if (authConfig) {
      return probeAuthenticated(target, authConfig, timeoutMs);
    }
    // Fall back to anonymous probe against the base api_url.
    return probeAnonymous(target.apiUrl, timeoutMs);
  }

  async function round(): Promise<void> {
    if (stopped) return;
    const targets = await fetchTargets();
    // Probe all targets concurrently; each reports independently.
    await Promise.all(
      targets.map(async (t) => {
        const result = await probeTarget(t);
        if (stopped) return;
        await reportHealth(t, result);
        const statusClass = classifyProbeStatus(result.ok, result.statusCode);
        onProbe({
          name: t.name,
          ok: result.ok,
          latencyMs: result.latencyMs,
          statusCode: result.statusCode,
          statusClass,
        });
      }),
    );
  }

  const timer = setInterval(() => {
    void round().catch((err) => onError(`round: ${err instanceof Error ? err.message : String(err)}`));
  }, intervalMs);
  // Kick off immediately.
  void round().catch((err) => onError(`round: ${err instanceof Error ? err.message : String(err)}`));

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
