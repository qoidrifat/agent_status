/**
 * Plugin Interface
 * Core interface that all plugins must implement
 */

export interface PluginMetadata {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  homepage?: string;
  repository?: string;
  license?: string;
  tags?: string[];
  dependencies?: Record<string, string>;
}

export interface PluginConfig {
  enabled: boolean;
  settings?: Record<string, any>;
}

export interface PluginContext {
  logger: {
    info: (message: string, ...args: any[]) => void;
    warn: (message: string, ...args: any[]) => void;
    error: (message: string, ...args: any[]) => void;
    debug: (message: string, ...args: any[]) => void;
  };
  storage: {
    get: (key: string) => Promise<any>;
    set: (key: string, value: any) => Promise<void>;
    delete: (key: string) => Promise<void>;
    clear: () => Promise<void>;
  };
  events: {
    on: (event: string, handler: (...args: any[]) => void) => void;
    off: (event: string, handler: (...args: any[]) => void) => void;
    emit: (event: string, ...args: any[]) => void;
  };
  api: {
    request: (endpoint: string, options?: RequestInit) => Promise<Response>;
  };
}

export interface PluginHooks {
  onLoad?: (context: PluginContext) => Promise<void>;
  onUnload?: (context: PluginContext) => Promise<void>;
  onEnable?: (context: PluginContext) => Promise<void>;
  onDisable?: (context: PluginContext) => Promise<void>;
  onConfigChange?: (context: PluginContext, config: PluginConfig) => Promise<void>;
}

export interface Plugin extends PluginHooks {
  metadata: PluginMetadata;
  config: PluginConfig;
  
  /**
   * Initialize the plugin
   */
  initialize(context: PluginContext): Promise<void>;
  
  /**
   * Cleanup plugin resources
   */
  cleanup(): Promise<void>;
  
  /**
   * Get plugin status
   */
  getStatus(): PluginStatus;
  
  /**
   * Validate plugin configuration
   */
  validateConfig(config: PluginConfig): boolean;
}

export interface PluginStatus {
  id: string;
  enabled: boolean;
  loaded: boolean;
  error?: string;
  lastUpdated: Date;
  metrics?: {
    uptime: number;
    memoryUsage: number;
    eventCount: number;
  };
}

export interface PluginError {
  pluginId: string;
  error: Error;
  timestamp: Date;
  context?: string;
}

/**
 * Base Plugin Class
 * Abstract base class for creating plugins
 */
export abstract class BasePlugin implements Plugin {
  public metadata: PluginMetadata;
  public config: PluginConfig;
  protected context?: PluginContext;
  protected status: PluginStatus;

  constructor(metadata: PluginMetadata, config: PluginConfig = { enabled: true }) {
    this.metadata = metadata;
    this.config = config;
    this.status = {
      id: metadata.id,
      enabled: config.enabled,
      loaded: false,
      lastUpdated: new Date(),
    };
  }

  async initialize(context: PluginContext): Promise<void> {
    this.context = context;
    this.status.loaded = true;
    this.status.lastUpdated = new Date();

    if (this.onLoad) {
      await this.onLoad(context);
    }

    if (this.config.enabled && this.onEnable) {
      await this.onEnable(context);
    }
  }

  async cleanup(): Promise<void> {
    if (this.context && this.onUnload) {
      await this.onUnload(this.context);
    }
    this.status.loaded = false;
    this.status.lastUpdated = new Date();
  }

  getStatus(): PluginStatus {
    return { ...this.status };
  }

  validateConfig(config: PluginConfig): boolean {
    return typeof config.enabled === "boolean";
  }

  // Lifecycle hooks. Subclasses override the ones they need; defaults are no-ops.
  async onLoad(_context: PluginContext): Promise<void> {}
  async onUnload(_context: PluginContext): Promise<void> {}
  async onEnable(_context: PluginContext): Promise<void> {}
  async onDisable(_context: PluginContext): Promise<void> {}
  async onConfigChange(_context: PluginContext, _config: PluginConfig): Promise<void> {}
}
