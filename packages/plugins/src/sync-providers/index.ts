/**
 * @claude-status/plugins/sync-providers
 * Ready-to-use SyncProvider implementations.
 *
 * Import and register these with AutoSyncManager,
 * or use as templates for your own integrations.
 */

export { BaseSyncProvider } from './base-provider';
export { DemoHealthProvider } from './demo-health';
export { DemoProvidersSyncProvider } from './demo-providers';
export { DemoTokensLatencyProvider, DemoLatencyProvider, DemoErrorsProvider } from './demo-metrics';
