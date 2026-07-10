/**
 * @claude-status/plugins/auto-sync
 * Auto-sync module — third-party data push integration.
 */

export type {
  SyncProvider,
  SyncPayload,
  SyncResult,
  SyncDataType,
} from './types';

export { AutoSyncManager } from './manager';
export type { AutoSyncManagerConfig, SyncHandler } from './manager';
