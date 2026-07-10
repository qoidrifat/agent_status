/**
 * Plugin Registry
 * Central registry for discovering and managing available plugins
 */

import { PluginMetadata } from "../core/plugin-interface";

export interface PluginRegistryConfig {
  registryUrl?: string;
  cacheTimeout?: number;
  autoUpdate?: boolean;
}

export interface RegistryPlugin {
  metadata: PluginMetadata;
  downloadUrl?: string;
  installCommand?: string;
  verified: boolean;
  downloads: number;
  rating: number;
  lastUpdated: Date;
  screenshots?: string[];
  readme?: string;
}

export interface PluginSearchOptions {
  query?: string;
  tags?: string[];
  verified?: boolean;
  minRating?: number;
  sortBy?: "downloads" | "rating" | "updated" | "name";
  limit?: number;
  offset?: number;
}

export class PluginRegistry {
  private config: PluginRegistryConfig;
  private cache: Map<string, RegistryPlugin> = new Map();
  private lastUpdate?: Date;

  constructor(config: PluginRegistryConfig = {}) {
    this.config = {
      cacheTimeout: 3600000, // 1 hour
      autoUpdate: true,
      ...config,
    };
  }

  /**
   * Search for plugins in the registry
   */
  async search(options: PluginSearchOptions = {}): Promise<RegistryPlugin[]> {
    await this.ensureCacheValid();

    let results = Array.from(this.cache.values());

    // Apply filters
    if (options.query) {
      const query = options.query.toLowerCase();
      results = results.filter(
        (p) =>
          p.metadata.name.toLowerCase().includes(query) ||
          p.metadata.description.toLowerCase().includes(query) ||
          p.metadata.tags?.some((t) => t.toLowerCase().includes(query))
      );
    }

    if (options.tags && options.tags.length > 0) {
      results = results.filter((p) =>
        options.tags!.some((tag) => p.metadata.tags?.includes(tag))
      );
    }

    if (options.verified !== undefined) {
      results = results.filter((p) => p.verified === options.verified);
    }

    if (options.minRating !== undefined) {
      results = results.filter((p) => p.rating >= options.minRating!);
    }

    // Sort results
    const sortBy = options.sortBy || "downloads";
    results.sort((a, b) => {
      switch (sortBy) {
        case "downloads":
          return b.downloads - a.downloads;
        case "rating":
          return b.rating - a.rating;
        case "updated":
          return b.lastUpdated.getTime() - a.lastUpdated.getTime();
        case "name":
          return a.metadata.name.localeCompare(b.metadata.name);
        default:
          return 0;
      }
    });

    // Apply pagination
    const offset = options.offset || 0;
    const limit = options.limit || 50;
    return results.slice(offset, offset + limit);
  }

  /**
   * Get plugin by ID
   */
  async getPlugin(pluginId: string): Promise<RegistryPlugin | undefined> {
    await this.ensureCacheValid();
    return this.cache.get(pluginId);
  }

  /**
   * Get all plugins
   */
  async getAllPlugins(): Promise<RegistryPlugin[]> {
    await this.ensureCacheValid();
    return Array.from(this.cache.values());
  }

  /**
   * Get featured plugins
   */
  async getFeaturedPlugins(limit: number = 10): Promise<RegistryPlugin[]> {
    return await this.search({
      verified: true,
      minRating: 4.0,
      sortBy: "downloads",
      limit,
    });
  }

  /**
   * Get popular plugins
   */
  async getPopularPlugins(limit: number = 10): Promise<RegistryPlugin[]> {
    return await this.search({
      sortBy: "downloads",
      limit,
    });
  }

  /**
   * Get recently updated plugins
   */
  async getRecentPlugins(limit: number = 10): Promise<RegistryPlugin[]> {
    return await this.search({
      sortBy: "updated",
      limit,
    });
  }

  /**
   * Register a new plugin
   */
  async registerPlugin(plugin: RegistryPlugin): Promise<void> {
    this.cache.set(plugin.metadata.id, plugin);
    await this.persistCache();
  }

  /**
   * Update plugin information
   */
  async updatePlugin(pluginId: string, updates: Partial<RegistryPlugin>): Promise<void> {
    const existing = this.cache.get(pluginId);
    if (!existing) {
      throw new Error(`Plugin ${pluginId} not found in registry`);
    }

    const updated = {
      ...existing,
      ...updates,
      lastUpdated: new Date(),
    };

    this.cache.set(pluginId, updated);
    await this.persistCache();
  }

  /**
   * Remove plugin from registry
   */
  async removePlugin(pluginId: string): Promise<void> {
    this.cache.delete(pluginId);
    await this.persistCache();
  }

  /**
   * Verify a plugin
   */
  async verifyPlugin(pluginId: string): Promise<void> {
    await this.updatePlugin(pluginId, { verified: true });
  }

  /**
   * Unverify a plugin
   */
  async unverifyPlugin(pluginId: string): Promise<void> {
    await this.updatePlugin(pluginId, { verified: false });
  }

  /**
   * Update plugin rating
   */
  async updateRating(pluginId: string, rating: number): Promise<void> {
    if (rating < 0 || rating > 5) {
      throw new Error("Rating must be between 0 and 5");
    }
    await this.updatePlugin(pluginId, { rating });
  }

  /**
   * Increment download count
   */
  async incrementDownloads(pluginId: string): Promise<void> {
    const plugin = this.cache.get(pluginId);
    if (plugin) {
      plugin.downloads++;
      this.cache.set(pluginId, plugin);
      await this.persistCache();
    }
  }

  /**
   * Refresh registry from remote source
   */
  async refresh(): Promise<void> {
    if (!this.config.registryUrl) {
      console.warn("No registry URL configured, using local cache only");
      return;
    }

    try {
      const response = await fetch(this.config.registryUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch registry: ${response.statusText}`);
      }

      const data = await response.json() as { plugins: any[] };
      this.cache.clear();

      for (const plugin of data.plugins) {
        if (!plugin?.metadata?.id) {
          continue;
        }
        this.cache.set(plugin.metadata.id, {
          ...plugin,
          lastUpdated: new Date(plugin.lastUpdated),
        });
      }

      this.lastUpdate = new Date();
      await this.persistCache();
    } catch (error) {
      console.error("Failed to refresh plugin registry:", error);
      throw error;
    }
  }

  /**
   * Ensure cache is valid
   */
  private async ensureCacheValid(): Promise<void> {
    if (!this.config.autoUpdate) {
      return;
    }

    const now = Date.now();
    const timeout = this.config.cacheTimeout || 3600000;

    if (!this.lastUpdate || now - this.lastUpdate.getTime() > timeout) {
      try {
        await this.refresh();
      } catch (error) {
        console.warn("Failed to refresh cache, using stale data");
      }
    }
  }

  /**
   * Persist cache to storage
   */
  private async persistCache(): Promise<void> {
    // Implement persistence logic (e.g., to file or database)
    // This is a placeholder for the actual implementation
  }

  /**
   * Load cache from storage
   */
  async loadCache(): Promise<void> {
    // Implement cache loading logic
    // This is a placeholder for the actual implementation
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
    this.lastUpdate = undefined;
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): {
    size: number;
    lastUpdate?: Date;
    verified: number;
    unverified: number;
  } {
    const plugins = Array.from(this.cache.values());
    return {
      size: this.cache.size,
      lastUpdate: this.lastUpdate,
      verified: plugins.filter((p) => p.verified).length,
      unverified: plugins.filter((p) => !p.verified).length,
    };
  }
}
