/**
 * @claude-status/plugins/auto-sync
 * Auto-sync types for third-party data push integration.
 */

/** Known data types the WebSocket + dashboard understand. */
export type SyncDataType =
  | 'health'
  | 'overview'
  | 'providers'
  | 'models'
  | 'tokens'
  | 'storage'
  | 'latency'
  | 'errors'
  | 'events'
  | 'logs'
  | 'custom';

/** Payload pushed through the sync system. */
export interface SyncPayload<T = unknown> {
  /** Which data type this payload updates. */
  type: SyncDataType;
  /** The data payload. Shape depends on type. */
  data: T;
  /** Optional source identifier for auditing. */
  source?: string;
  /** Optional timestamp (ISO string). Defaults to now. */
  timestamp?: string;
}

/** Result returned after processing a sync payload. */
export interface SyncResult {
  ok: boolean;
  type: SyncDataType;
  broadcast: boolean;
  persisted: boolean;
  error?: string;
}

/**
 * Interface third-party plugins implement to provide
 * auto-sync data that gets pushed to the WebSocket.
 */
export interface SyncProvider {
  /** Unique identifier for this provider. */
  readonly id: string;
  /** Human-readable name. */
  readonly name: string;
  /** Called once on registration to seed initial data. */
  seed(): SyncPayload | Promise<SyncPayload>;
  /** Called periodically (every 10s) to push incremental updates. */
  tick(): SyncPayload | Promise<SyncPayload>;
  /** Called on shutdown. */
  dispose(): void | Promise<void>;
}
