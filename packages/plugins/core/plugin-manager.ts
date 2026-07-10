/**
 * Plugin Manager
 * Manages plugin lifecycle, loading, and execution
 */

import { Plugin, PluginContext, PluginConfig, PluginStatus, PluginError } from "./plugin-interface";
import { EventEmitter } from "events";

export interface PluginManagerConfig {
  pluginDir?: string;
  autoLoad?: boolean;
  maxPlugins?: number;
}

export class PluginManager extends EventEmitter {
  private plugins: Map<string, Plugin> = new Map();
  private contexts: Map<string, PluginContext> = new Map();
  private errors: PluginError[] = [];
  private config: PluginManagerConfig;

  constructor(config: PluginManagerConfig = {}) {
    super();
    this.config = {
      autoLoad: true,
      maxPlugins: 50,
      ...config,
    };
  }

  /**
   * Register a plugin
   */
  async registerPlugin(plugin: Plugin): Promise<void> {
    const { id } = plugin.metadata;

    if (this.plugins.has(id)) {
      throw new Error(`Plugin ${id} is already registered`);
    }

    if (this.plugins.size >= (this.config.maxPlugins || 50)) {
      throw new Error("Maximum number of plugins reached");
    }

    try {
      // Create plugin context
      const context = this.createPluginContext(id);
      this.contexts.set(id, context);

      // Initialize plugin
      await plugin.initialize(context);

      // Store plugin
      this.plugins.set(id, plugin);

      this.emit("plugin:registered", { pluginId: id });
      console.log(`Plugin ${id} registered successfully`);
    } catch (error) {
      this.handlePluginError(id, error as Error, "registration");
      throw error;
    }
  }

  /**
   * Unregister a plugin
   */
  async unregisterPlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    try {
      // Cleanup plugin
      await plugin.cleanup();

      // Remove from maps
      this.plugins.delete(pluginId);
      this.contexts.delete(pluginId);

      this.emit("plugin:unregistered", { pluginId });
      console.log(`Plugin ${pluginId} unregistered successfully`);
    } catch (error) {
      this.handlePluginError(pluginId, error as Error, "unregistration");
      throw error;
    }
  }

  /**
   * Enable a plugin
   */
  async enablePlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    if (plugin.config.enabled) {
      return; // Already enabled
    }

    try {
      plugin.config.enabled = true;
      const context = this.contexts.get(pluginId);

      if (context && plugin.onEnable) {
        await plugin.onEnable(context);
      }

      this.emit("plugin:enabled", { pluginId });
      console.log(`Plugin ${pluginId} enabled`);
    } catch (error) {
      plugin.config.enabled = false;
      this.handlePluginError(pluginId, error as Error, "enable");
      throw error;
    }
  }

  /**
   * Disable a plugin
   */
  async disablePlugin(pluginId: string): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    if (!plugin.config.enabled) {
      return; // Already disabled
    }

    try {
      plugin.config.enabled = false;
      const context = this.contexts.get(pluginId);

      if (context && plugin.onDisable) {
        await plugin.onDisable(context);
      }

      this.emit("plugin:disabled", { pluginId });
      console.log(`Plugin ${pluginId} disabled`);
    } catch (error) {
      this.handlePluginError(pluginId, error as Error, "disable");
      throw error;
    }
  }

  /**
   * Update plugin configuration
   */
  async updatePluginConfig(pluginId: string, config: PluginConfig): Promise<void> {
    const plugin = this.plugins.get(pluginId);
    if (!plugin) {
      throw new Error(`Plugin ${pluginId} not found`);
    }

    if (!plugin.validateConfig(config)) {
      throw new Error(`Invalid configuration for plugin ${pluginId}`);
    }

    try {
      const wasEnabled = plugin.config.enabled;
      plugin.config = config;

      const context = this.contexts.get(pluginId);
      if (context && plugin.onConfigChange) {
        await plugin.onConfigChange(context, config);
      }

      // Handle enable/disable based on config
      if (config.enabled !== wasEnabled) {
        if (config.enabled) {
          await this.enablePlugin(pluginId);
        } else {
          await this.disablePlugin(pluginId);
        }
      }

      this.emit("plugin:config-updated", { pluginId, config });
    } catch (error) {
      this.handlePluginError(pluginId, error as Error, "config-update");
      throw error;
    }
  }

  /**
   * Get plugin by ID
   */
  getPlugin(pluginId: string): Plugin | undefined {
    return this.plugins.get(pluginId);
  }

  /**
   * Get all plugins
   */
  getAllPlugins(): Plugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Get plugin status
   */
  getPluginStatus(pluginId: string): PluginStatus | undefined {
    const plugin = this.plugins.get(pluginId);
    return plugin?.getStatus();
  }

  /**
   * Get all plugin statuses
   */
  getAllPluginStatuses(): PluginStatus[] {
    return Array.from(this.plugins.values()).map((p) => p.getStatus());
  }

  /**
   * Get enabled plugins
   */
  getEnabledPlugins(): Plugin[] {
    return Array.from(this.plugins.values()).filter((p) => p.config.enabled);
  }

  /**
   * Get plugin errors
   */
  getPluginErrors(pluginId?: string): PluginError[] {
    if (pluginId) {
      return this.errors.filter((e) => e.pluginId === pluginId);
    }
    return [...this.errors];
  }

  /**
   * Clear plugin errors
   */
  clearPluginErrors(pluginId?: string): void {
    if (pluginId) {
      this.errors = this.errors.filter((e) => e.pluginId !== pluginId);
    } else {
      this.errors = [];
    }
  }

  /**
   * Create plugin context
   */
  private createPluginContext(pluginId: string): PluginContext {
    return {
      logger: {
        info: (message: string, ...args: any[]) => {
          console.log(`[${pluginId}] ${message}`, ...args);
          this.emit("plugin:log", { pluginId, level: "info", message, args });
        },
        warn: (message: string, ...args: any[]) => {
          console.warn(`[${pluginId}] ${message}`, ...args);
          this.emit("plugin:log", { pluginId, level: "warn", message, args });
        },
        error: (message: string, ...args: any[]) => {
          console.error(`[${pluginId}] ${message}`, ...args);
          this.emit("plugin:log", { pluginId, level: "error", message, args });
        },
        debug: (message: string, ...args: any[]) => {
          console.debug(`[${pluginId}] ${message}`, ...args);
          this.emit("plugin:log", { pluginId, level: "debug", message, args });
        },
      },
      storage: {
        get: async (_key: string) => {
          // Implement storage logic
          return undefined;
        },
        set: async (_key: string, _value: any) => {
          // Implement storage logic
        },
        delete: async (_key: string) => {
          // Implement storage logic
        },
        clear: async () => {
          // Implement storage logic
        },
      },
      events: {
        on: (event: string, handler: (...args: any[]) => void) => {
          this.on(`plugin:${pluginId}:${event}`, handler);
        },
        off: (event: string, handler: (...args: any[]) => void) => {
          this.off(`plugin:${pluginId}:${event}`, handler);
        },
        emit: (event: string, ...args: any[]) => {
          this.emit(`plugin:${pluginId}:${event}`, ...args);
        },
      },
      api: {
        request: async (endpoint: string, options?: RequestInit) => {
          // Implement API request logic
          return fetch(endpoint, options);
        },
      },
    };
  }

  /**
   * Handle plugin error
   */
  private handlePluginError(pluginId: string, error: Error, context?: string): void {
    const pluginError: PluginError = {
      pluginId,
      error,
      timestamp: new Date(),
      context,
    };

    this.errors.push(pluginError);

    // Keep only last 100 errors
    if (this.errors.length > 100) {
      this.errors.shift();
    }

    this.emit("plugin:error", pluginError);
    console.error(`Plugin ${pluginId} error in ${context}:`, error);
  }

  /**
   * Cleanup all plugins
   */
  async cleanup(): Promise<void> {
    const pluginIds = Array.from(this.plugins.keys());

    for (const pluginId of pluginIds) {
      try {
        await this.unregisterPlugin(pluginId);
      } catch (error) {
        console.error(`Error cleaning up plugin ${pluginId}:`, error);
      }
    }

    this.removeAllListeners();
  }
}
