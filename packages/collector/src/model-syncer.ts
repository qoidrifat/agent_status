/**
 * Model syncer — auto-discovers models from provider APIs.
 *
 * For every configured provider that has an api_key, periodically call the
 * provider's model listing API and idempotently ensure each discovered model
 * exists in the local DB via ensureModel(). This means new models show up in the
 * dashboard without requiring the user to add them manually or waiting for the
 * first request to be ingested.
 *
 * Supported provider types:
 *   openai, groq, together, deepseek, openrouter  → OpenAI-compatible /v1/models
 *   anthropic                                      → Anthropic /v1/models
 *   google                                         → Google AI /v1/models
 *   custom                                         → tried as OpenAI-compatible fallback
 */

import type { Db } from '@agent-status/storage';
import { type Repository } from '@agent-status/storage';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProviderRow {
  id: string;
  name: string;
  type: string;
  api_url: string | null;
  api_key: string | null;
}

/** How to call and parse a model listing API for a given provider type. */
interface ModelApiConfig {
  /** URL path appended to the provider's api_url. */
  path: string;
  /** Header name for the auth key. */
  authHeader: string;
  /** Optional prefix for the auth value (e.g. "Bearer "). */
  authPrefix?: string;
  /** Extract model id strings from the parsed JSON response. */
  parseIds: (json: unknown) => string[];
}

// ---------------------------------------------------------------------------
// Known provider API configs
// ---------------------------------------------------------------------------

const API_CONFIGS: Record<string, ModelApiConfig> = {
  openai: {
    path: '/v1/models',
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    parseIds: (json) => {
      const data = (json as any)?.data;
      return Array.isArray(data) ? data.map((m: any) => String(m.id ?? '')).filter(Boolean) : [];
    },
  },
  groq: {
    path: '/v1/models',
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    parseIds: (json) => {
      const data = (json as any)?.data;
      return Array.isArray(data) ? data.map((m: any) => String(m.id ?? '')).filter(Boolean) : [];
    },
  },
  together: {
    path: '/v1/models',
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    parseIds: (json) => {
      const data = (json as any)?.data;
      return Array.isArray(data) ? data.map((m: any) => String(m.id ?? '')).filter(Boolean) : [];
    },
  },
  deepseek: {
    path: '/v1/models',
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    parseIds: (json) => {
      const data = (json as any)?.data;
      return Array.isArray(data) ? data.map((m: any) => String(m.id ?? '')).filter(Boolean) : [];
    },
  },
  openrouter: {
    path: '/v1/models',
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    parseIds: (json) => {
      const data = (json as any)?.data;
      return Array.isArray(data) ? data.map((m: any) => String(m.id ?? '')).filter(Boolean) : [];
    },
  },
  anthropic: {
    path: '/v1/models',
    authHeader: 'x-api-key',
    parseIds: (json) => {
      const data = (json as any)?.data;
      return Array.isArray(data) ? data.map((m: any) => String(m.id ?? '')).filter(Boolean) : [];
    },
  },
  google: {
    path: '/v1/models',
    authHeader: 'x-goog-api-key',
    parseIds: (json) => {
      const models = (json as any)?.models;
      return Array.isArray(models)
        ? models.map((m: any) => {
            const name: string = m.name ?? '';
            // Google returns "models/model-name" — strip the prefix.
            return name.startsWith('models/') ? name.slice(7) : name;
          }).filter(Boolean)
        : [];
    },
  },
  /**
   * custom — tried as an OpenAI-compatible fallback so self-hosted / local
   * providers with an api_key still get auto-discovered.
   */
  custom: {
    path: '/v1/models',
    authHeader: 'Authorization',
    authPrefix: 'Bearer ',
    parseIds: (json) => {
      const data = (json as any)?.data;
      return Array.isArray(data) ? data.map((m: any) => String(m.id ?? '')).filter(Boolean) : [];
    },
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Call a provider's model listing API and return discovered model names.
 * Returns an empty array on any error (logged via onLog).
 */
async function fetchModels(
  provider: ProviderRow,
  timeoutMs: number,
  onLog: (msg: string) => void,
): Promise<string[]> {
  const config = API_CONFIGS[provider.type] ?? API_CONFIGS.custom;
  const baseUrl = (provider.api_url ?? '').replace(/\/+$/, '');
  if (!baseUrl) {
    onLog(`[model-syncer] ${provider.name}: no api_url, skipping`);
    return [];
  }
  if (!provider.api_key) {
    onLog(`[model-syncer] ${provider.name}: no api_key, skipping`);
    return [];
  }

  const url = `${baseUrl}${config.path}`;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  headers[config.authHeader] = (config.authPrefix ?? '') + provider.api_key;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, { method: 'GET', headers, signal: controller.signal });
    if (!res.ok) {
      onLog(`[model-syncer] ${provider.name}: HTTP ${res.status} from ${url}, skipping`);
      return [];
    }
    const json: unknown = await res.json();
    const ids = config.parseIds(json);
    if (ids.length === 0) {
      onLog(`[model-syncer] ${provider.name}: API returned 0 models (unexpected format?)`);
    }
    return ids;
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    onLog(`[model-syncer] ${provider.name}: fetch failed — ${reason}`);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface ModelSyncerOptions {
  /** Per-request timeout in ms. Default 10_000. */
  timeoutMs?: number;
  /** Sync interval in ms. Default 3_600_000 (1 hour). */
  intervalMs?: number;
  /** Called for each log line. */
  onLog?: (msg: string) => void;
}

/**
 * Start the model syncer. Returns a stop() function.
 *
 * On each tick:
 * 1. Queries all providers with an api_key from the local DB.
 * 2. For each provider, calls their model listing API.
 * 3. Idempotently ensures every discovered model exists via ensureModel().
 */
export function startModelSyncer(
  db: Db,
  repo: Repository,
  opts: ModelSyncerOptions = {},
): () => void {
  const timeoutMs = opts.timeoutMs ?? 10_000;
  const intervalMs = opts.intervalMs ?? 3_600_000; // 1 hour
  const onLog = opts.onLog ?? ((msg: string) => console.log(msg));
  let stopped = false;

  async function syncOnce(): Promise<void> {
    if (stopped) return;

    // 1. Grab providers that have an api_key.
    const providers = db
      .prepare(
        "SELECT id, name, type, api_url, api_key FROM providers WHERE api_key IS NOT NULL AND api_key != ''",
      )
      .all() as ProviderRow[];

    if (providers.length === 0) {
      onLog('[model-syncer] no providers with api_key found, skipping');
      return;
    }

    let totalDiscovered = 0;

    for (const provider of providers) {
      const ids = await fetchModels(provider, timeoutMs, onLog);
      totalDiscovered += ids.length;

      for (const modelName of ids) {
        // ensureModel creates the model row idempotently if it doesn't exist yet.
        repo.ensureModel(provider.id, modelName);
      }

      if (ids.length > 0) {
        onLog(`[model-syncer] ${provider.name}: discovered ${ids.length} model(s)`);
      }
    }

    if (totalDiscovered > 0) {
      onLog(`[model-syncer] ✓ sync complete: ${totalDiscovered} models discovered and ensured`);
    }
  }

  // Fire immediately, then repeat on interval.
  syncOnce().catch((err) =>
    onLog(`[model-syncer] initial sync error: ${err instanceof Error ? err.message : String(err)}`),
  );

  const timer = setInterval(() => {
    syncOnce().catch((err) =>
      onLog(`[model-syncer] sync error: ${err instanceof Error ? err.message : String(err)}`),
    );
  }, intervalMs);

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
