/**
 * Database health & status service.
 *
 * Aggregates the health of the local SQLite store (synchronous `node:sqlite`)
 * and the optional remote Turso database into a single status object consumed
 * by the API layer and dashboard "Database Status" card.
 */
import { statSync } from 'node:fs';
import type { Db } from './database.js';
import { resolveDbPath } from './database.js';
import { checkTursoHealth, isTursoConfigured } from './turso.js';
import type { DatabaseStatus } from './types.js';

/** Tables expected to exist after migrations; used as a quick query probe. */
const PROBE_TABLE = 'config';

/** Run a fast synchronous probe against the local SQLite database. */
function checkLocal(db: Db, dbPath: string): {
  connected: boolean;
  query: 'ok' | 'error';
  latencyMs: number | null;
  sizeBytes: number | null;
  error: string | null;
} {
  try {
    const start = Date.now();
    db.prepare(`SELECT 1 FROM ${PROBE_TABLE} LIMIT 1`).get();
    const latencyMs = Date.now() - start;

    let sizeBytes: number | null = null;
    if (dbPath !== ':memory:') {
      try {
        sizeBytes = statSync(dbPath).size;
      } catch {
        sizeBytes = null;
      }
    }

    return { connected: true, query: 'ok', latencyMs, sizeBytes, error: null };
  } catch (err) {
    return {
      connected: false,
      query: 'error',
      latencyMs: null,
      sizeBytes: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/**
 * Build the unified database status. The local check is synchronous and fast;
 * the Turso check is async and only runs when Turso is configured.
 */
export async function getDatabaseStatus(db: Db, dbPath?: string): Promise<DatabaseStatus> {
  const resolvedPath = resolveDbPath(dbPath);
  const local = checkLocal(db, resolvedPath);
  const turso = await checkTursoHealth();

  // Overall health: healthy only when the active primary is connected.
  // Turso is the primary when configured; otherwise local SQLite is.
  const tursoConfigured = isTursoConfigured();
  const primaryConnected = tursoConfigured ? turso.connected : local.connected;

  let health: DatabaseStatus['health'];
  if (!local.connected) {
    // Local store is the hard dependency; if it is down the system is down,
    // regardless of whether Turso is reachable.
    health = 'down';
  } else if (tursoConfigured && !turso.connected) {
    // Local up but the configured remote replica is unreachable: degraded,
    // not down (the optional remote layer is unavailable).
    health = 'degraded';
  } else if (local.query === 'error') {
    health = 'degraded';
  } else {
    health = 'healthy';
  }

  return {
    health,
    provider: tursoConfigured ? 'turso' : 'sqlite',
    connection: primaryConnected ? 'connected' : 'disconnected',
    query: local.query,
    lastSync: turso.checkedAt,
    local: {
      connected: local.connected,
      path: resolvedPath,
      sizeBytes: local.sizeBytes,
      latencyMs: local.latencyMs,
      error: local.error,
    },
    turso: {
      configured: turso.configured,
      connected: turso.connected,
      latencyMs: turso.latencyMs,
      error: turso.error,
    },
    checkedAt: new Date().toISOString(),
  };
}
