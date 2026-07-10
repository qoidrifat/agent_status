/**
 * @claude-status/plugins
 * Plugin system for Claude Status
 */

export const version = '1.0.0';

// Auto-sync (third-party data push integration)
export { AutoSyncManager } from './auto-sync';
export type {
  SyncProvider,
  SyncPayload,
  SyncResult,
  SyncDataType,
  AutoSyncManagerConfig,
  SyncHandler,
} from './auto-sync';

// Sync providers (ready-to-use implementations)
export { BaseSyncProvider } from './sync-providers';
export { DemoHealthProvider, DemoProvidersSyncProvider, DemoTokensLatencyProvider, DemoLatencyProvider, DemoErrorsProvider } from './sync-providers';

// Core
export type {
  Plugin,
  PluginMetadata,
  PluginConfig,
  PluginContext,
  PluginHooks,
  PluginStatus,
  PluginError,
} from '../core/plugin-interface';

export { BasePlugin } from '../core/plugin-interface';

export { PluginManager } from '../core/plugin-manager';
export type { PluginManagerConfig } from '../core/plugin-manager';

export { PluginLoader } from '../core/plugin-loader';
export type { PluginLoadOptions, LoadedPlugin } from '../core/plugin-loader';

// Registry
export { PluginRegistry } from '../registry/plugin-registry';
export type {
  PluginRegistryConfig,
  RegistryPlugin,
  PluginSearchOptions,
} from '../registry/plugin-registry';

export { PluginValidator } from '../registry/plugin-validator';
export type { ValidationResult, ValidationRule } from '../registry/plugin-validator';
