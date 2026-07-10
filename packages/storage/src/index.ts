/**
 * @claude-status/storage
 * Local-first SQLite persistence layer for Claude Status.
 */
export const version = '1.0.0';

export { openDatabase, runMigrations, resolveDbPath } from './database.js';
export type { Db } from './database.js';
export { Repository } from './repository.js';
export { seedDatabase } from './seed.js';
export { SCHEMA_SQL } from './schema.js';
export {
  getTursoConfig,
  isTursoConfigured,
  createTursoClient,
  checkTursoHealth,
  closeTursoClient,
} from './turso.js';
export type { TursoClient, TursoConfig, TursoHealth } from './turso.js';
export { getDatabaseStatus } from './health.js';
export { StorageError } from './errors.js';
export type { StorageErrorCode } from './errors.js';
export * from './types.js';

import { openDatabase, type Db } from './database.js';
import { Repository } from './repository.js';
import { seedDatabase } from './seed.js';

export interface StorageOptions {
  dbPath?: string;
  seed?: boolean;
}

export interface Storage {
  db: Db;
  repository: Repository;
  close(): void;
}

/** Open the database, run migrations, optionally seed demo data, and return a Repository. */
export function createStorage(options: StorageOptions = {}): Storage {
  const db = openDatabase(options.dbPath);
  if (options.seed !== false) seedDatabase(db);
  const repository = new Repository(db);
  return {
    db,
    repository,
    close: () => db.close(),
  };
}
