/**
 * SQLite database connection + migration runner.
 * Uses Node's built-in `node:sqlite` (no native compilation required).
 */
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { SCHEMA_SQL } from './schema.js';

export type Db = DatabaseSync;

/** Resolve the database file path (env override, else ~/.agent-status/agent-status.db). */
export function resolveDbPath(explicit?: string): string {
  if (explicit) return explicit;
  if (process.env.AGENT_STATUS_DB) return process.env.AGENT_STATUS_DB;
  return join(homedir(), '.agent-status', 'agent-status.db');
}

/**
 * One-time migration from the pre-rename location. If the new DB does not exist
 * yet but the old ~/.claude-status/claude-status.db does, copy it over so
 * existing history survives the claude-status -> agent-status rename.
 */
function migrateLegacyDb(newPath: string): void {
  if (existsSync(newPath)) return;
  const legacy = join(homedir(), '.claude-status', 'claude-status.db');
  if (!existsSync(legacy)) return;
  try {
    copyFileSync(legacy, newPath);
    // Best-effort: also carry over the WAL/SHM sidecars if present.
    for (const ext of ['-wal', '-shm']) {
      if (existsSync(legacy + ext)) copyFileSync(legacy + ext, newPath + ext);
    }
    console.log('[storage] Migrated database from ~/.claude-status to ~/.agent-status');
  } catch (err) {
    console.warn('[storage] Legacy DB migration skipped:', err instanceof Error ? err.message : err);
  }
}

export function openDatabase(dbPath?: string): Db {
  const path = resolveDbPath(dbPath);
  if (path !== ':memory:') {
    const dir = dirname(path);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    migrateLegacyDb(path);
  }
  const db = new DatabaseSync(path);
  db.exec('PRAGMA busy_timeout = 5000');
  runMigrations(db);
  // Enforce foreign keys once the schema exists.
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

export function runMigrations(db: Db): void {
  db.exec(SCHEMA_SQL);

  // Idempotent column additions (safe to run on existing databases)
  const colCheck = db
    .prepare("SELECT COUNT(*) as n FROM pragma_table_info('providers') WHERE name = ?")
    .get('api_key') as { n: number } | undefined;
  if (colCheck && colCheck.n === 0) {
    db.exec('ALTER TABLE providers ADD COLUMN api_key TEXT');
    db.exec('ALTER TABLE providers ADD COLUMN api_url TEXT');
  }

  const modelColCheck = db
    .prepare("SELECT COUNT(*) as n FROM pragma_table_info('models') WHERE name = ?")
    .get('input_cost') as { n: number } | undefined;
  if (modelColCheck && modelColCheck.n === 0) {
    db.exec('ALTER TABLE models ADD COLUMN input_cost REAL NOT NULL DEFAULT 0');
    db.exec('ALTER TABLE models ADD COLUMN output_cost REAL NOT NULL DEFAULT 0');
  }
}

const txDepth = new WeakMap<Db, number>();

/** Run `fn` inside a transaction, rolling back on error.
 *  Supports nesting via savepoints — safe to call from within another transaction. */
export function withTransaction(db: Db, fn: () => void): void {
  const depth = txDepth.get(db) ?? 0;
  if (depth === 0) {
    db.exec('BEGIN');
  } else {
    db.exec(`SAVEPOINT sp_${depth}`);
  }
  txDepth.set(db, depth + 1);
  try {
    fn();
    txDepth.set(db, depth);
    if (depth === 0) {
      db.exec('COMMIT');
    } else {
      db.exec(`RELEASE sp_${depth}`);
    }
  } catch (err) {
    // Roll back, but never let a rollback failure mask the original error.
    try {
      if (depth === 0) {
        db.exec('ROLLBACK');
      } else {
        db.exec(`ROLLBACK TO sp_${depth}`);
      }
    } catch {
      // Swallow rollback error; the original `err` is more informative.
    }
    txDepth.set(db, depth);
    throw err;
  }
}
