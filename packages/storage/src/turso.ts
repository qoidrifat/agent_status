/**
 * Optional Turso (libSQL) remote database integration.
 *
 * Claude Status is local-first: the primary store is the synchronous
 * `node:sqlite` database (see database.ts). Turso is an *optional* layer used
 * for remote/replicated storage and connection health monitoring.
 *
 * The `@libsql/client` package is imported lazily so the rest of the storage
 * layer keeps working even when Turso is not configured or the dependency is
 * not installed. Nothing here is required for the local SQLite path.
 */

/** Minimal structural type for the parts of `@libsql/client` we use. */
export interface TursoClient {
  execute(sql: string): Promise<{ rows: unknown[] }>;
  close(): void;
}

export interface TursoConfig {
  url: string;
  authToken?: string;
}

/** Read Turso configuration from the environment. Returns null when unset. */
export function getTursoConfig(): TursoConfig | null {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  if (!url) return null;
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  return { url, authToken: authToken || undefined };
}

/** True when a Turso database URL is present in the environment. */
export function isTursoConfigured(): boolean {
  return getTursoConfig() !== null;
}

let cachedClient: TursoClient | null = null;

/**
 * Create (and cache) a Turso client from the environment configuration.
 * Returns null when Turso is not configured or the optional dependency is
 * missing — callers should treat that as "remote sync disabled".
 */
export async function createTursoClient(): Promise<TursoClient | null> {
  if (cachedClient) return cachedClient;

  const config = getTursoConfig();
  if (!config) return null;

  try {
    // Lazy import keeps @libsql/client fully optional.
    const mod: { createClient: (opts: TursoConfig) => TursoClient } =
      await import('@libsql/client');
    cachedClient = mod.createClient({
      url: config.url,
      authToken: config.authToken,
    });
    return cachedClient;
  } catch (err) {
    console.warn(
      '[storage] Turso configured but @libsql/client could not be loaded:',
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

export interface TursoHealth {
  configured: boolean;
  connected: boolean;
  latencyMs: number | null;
  error: string | null;
  checkedAt: string;
}

/** Ping the remote Turso database with `SELECT 1` and measure latency. */
export async function checkTursoHealth(): Promise<TursoHealth> {
  const checkedAt = new Date().toISOString();
  const configured = isTursoConfigured();

  if (!configured) {
    return { configured: false, connected: false, latencyMs: null, error: null, checkedAt };
  }

  try {
    const client = await createTursoClient();
    if (!client) {
      return {
        configured: true,
        connected: false,
        latencyMs: null,
        error: '@libsql/client not available',
        checkedAt,
      };
    }
    const start = Date.now();
    await client.execute('SELECT 1');
    return {
      configured: true,
      connected: true,
      latencyMs: Date.now() - start,
      error: null,
      checkedAt,
    };
  } catch (err) {
    // Drop the cached client on failure so the next check reconnects instead
    // of reusing a permanently-broken connection (token expiry, network drop).
    if (cachedClient) {
      try {
        cachedClient.close();
      } catch {
        // ignore close errors
      }
      cachedClient = null;
    }
    return {
      configured: true,
      connected: false,
      latencyMs: null,
      error: err instanceof Error ? err.message : String(err),
      checkedAt,
    };
  }
}

/** Close and clear the cached Turso client (used on shutdown). */
export function closeTursoClient(): void {
  if (cachedClient) {
    try {
      cachedClient.close();
    } catch {
      // ignore close errors
    }
    cachedClient = null;
  }
}
