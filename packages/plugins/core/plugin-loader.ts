/**
 * Plugin Loader
 * Handles dynamic loading of plugins from various sources
 */

import { Plugin, PluginMetadata } from "./plugin-interface";
import { PluginValidator } from "../registry/plugin-validator";
import * as fs from "fs/promises";
import * as path from "path";
import { createRequire } from "node:module";

export interface PluginLoadOptions {
  validateMetadata?: boolean;
  validateDependencies?: boolean;
  allowUnsafe?: boolean;
}

export interface LoadedPlugin {
  plugin: Plugin;
  source: string;
  type: "file" | "package";
  loadedAt: Date;
}

export class PluginLoader {
  private loadedPlugins: Map<string, LoadedPlugin> = new Map();
  private validator = new PluginValidator();

  /**
   * Load plugin from file path
   */
  async loadFromFile(
    filePath: string,
    options: PluginLoadOptions = {}
  ): Promise<Plugin> {
    const opts = {
      validateMetadata: true,
      validateDependencies: true,
      allowUnsafe: false,
      ...options,
    };

    try {
      // Check if file exists
      await fs.access(filePath);

      // Security: scan source code BEFORE importing/executing the module.
      // Skipping this only when the caller explicitly opts into unsafe loading.
      if (!opts.allowUnsafe) {
        const source = await fs.readFile(filePath, "utf-8");
        const scan = await this.validator.validate(
          { id: "unverified", name: "unverified", version: "0.0.0", description: "", author: "" } as PluginMetadata,
          source
        );
        const codeErrors = scan.errors.filter(
          (e) => e.severity === "error" && e.rule.startsWith("no-")
        );
        if (codeErrors.length > 0) {
          throw new Error(
            `Plugin source failed security validation: ${codeErrors
              .map((e) => e.rule)
              .join(", ")}`
          );
        }
      }

      // Load the module
      const module = await import(filePath);

      // Get plugin class or factory
      const PluginClass = module.default || module.Plugin;
      if (!PluginClass) {
        throw new Error("Plugin must export a default class or Plugin class");
      }

      // Create plugin instance
      const plugin: Plugin = new PluginClass();

      // Validate metadata
      if (opts.validateMetadata) {
        this.validateMetadata(plugin.metadata);
      }

      // Validate dependencies
      if (opts.validateDependencies) {
        await this.validateDependencies(plugin.metadata);
      }

      // Store loaded plugin
      this.loadedPlugins.set(plugin.metadata.id, {
        plugin,
        source: filePath,
        type: "file",
        loadedAt: new Date(),
      });

      return plugin;
    } catch (error) {
      throw new Error(`Failed to load plugin from ${filePath}: ${error}`);
    }
  }

  /**
   * Load plugin from directory
   */
  async loadFromDirectory(
    dirPath: string,
    options: PluginLoadOptions = {}
  ): Promise<Plugin> {
    try {
      // Look for package.json
      const packagePath = path.join(dirPath, "package.json");
      const packageData = await fs.readFile(packagePath, "utf-8");
      const packageJson = JSON.parse(packageData);

      // Get main entry point
      const mainFile = packageJson.main || "index.js";
      const baseDir = path.resolve(dirPath);
      const pluginPath = path.resolve(baseDir, mainFile);

      // Security: reject a `main` that escapes the plugin directory
      // (path traversal via "../.." or an absolute path).
      if (pluginPath !== baseDir && !pluginPath.startsWith(baseDir + path.sep)) {
        throw new Error(
          `Plugin main entry "${mainFile}" escapes the plugin directory`
        );
      }

      return await this.loadFromFile(pluginPath, options);
    } catch (error) {
      throw new Error(`Failed to load plugin from directory ${dirPath}: ${error}`);
    }
  }

  /**
   * Load all plugins from a directory
   */
  async loadAllFromDirectory(
    dirPath: string,
    options: PluginLoadOptions = {}
  ): Promise<Plugin[]> {
    const plugins: Plugin[] = [];

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        if (entry.isDirectory()) {
          try {
            const plugin = await this.loadFromDirectory(
              path.join(dirPath, entry.name),
              options
            );
            plugins.push(plugin);
          } catch (error) {
            console.error(`Failed to load plugin from ${entry.name}:`, error);
          }
        }
      }
    } catch (error) {
      throw new Error(`Failed to load plugins from directory ${dirPath}: ${error}`);
    }

    return plugins;
  }

  /**
   * Load plugin from npm package
   */
  async loadFromPackage(
    packageName: string,
    options: PluginLoadOptions = {}
  ): Promise<Plugin> {
    try {
      // Import the package
      const module = await import(packageName);

      // Get plugin class or factory
      const PluginClass = module.default || module.Plugin;
      if (!PluginClass) {
        throw new Error("Plugin package must export a default class or Plugin class");
      }

      // Create plugin instance
      const plugin: Plugin = new PluginClass();

      // Validate metadata
      if (options.validateMetadata) {
        this.validateMetadata(plugin.metadata);
      }

      // Store loaded plugin
      this.loadedPlugins.set(plugin.metadata.id, {
        plugin,
        source: packageName,
        type: "package",
        loadedAt: new Date(),
      });

      return plugin;
    } catch (error) {
      throw new Error(`Failed to load plugin package ${packageName}: ${error}`);
    }
  }

  /**
   * Unload a plugin
   */
  async unloadPlugin(pluginId: string): Promise<void> {
    const loaded = this.loadedPlugins.get(pluginId);
    if (!loaded) {
      throw new Error(`Plugin ${pluginId} is not loaded`);
    }

    // Cleanup plugin
    await loaded.plugin.cleanup();

    // Remove from loaded plugins
    this.loadedPlugins.delete(pluginId);
  }

  /**
   * Get loaded plugin
   */
  getLoadedPlugin(pluginId: string): LoadedPlugin | undefined {
    return this.loadedPlugins.get(pluginId);
  }

  /**
   * Get all loaded plugins
   */
  getAllLoadedPlugins(): LoadedPlugin[] {
    return Array.from(this.loadedPlugins.values());
  }

  /**
   * Check if plugin is loaded
   */
  isPluginLoaded(pluginId: string): boolean {
    return this.loadedPlugins.has(pluginId);
  }

  /**
   * Validate plugin metadata
   */
  private validateMetadata(metadata: PluginMetadata): void {
    const required = ["id", "name", "version", "description", "author"];

    for (const field of required) {
      if (!metadata[field as keyof PluginMetadata]) {
        throw new Error(`Plugin metadata missing required field: ${field}`);
      }
    }

    // Validate ID format
    if (!/^[a-z0-9-]+$/.test(metadata.id)) {
      throw new Error(
        "Plugin ID must contain only lowercase letters, numbers, and hyphens"
      );
    }

    // Validate version format (semver)
    if (!/^\d+\.\d+\.\d+/.test(metadata.version)) {
      throw new Error("Plugin version must follow semver format (e.g., 1.0.0)");
    }
  }

  /**
   * Validate plugin dependencies
   */
  private async validateDependencies(metadata: PluginMetadata): Promise<void> {
    if (!metadata.dependencies) {
      return;
    }

    const require = createRequire(import.meta.url);
    for (const [dep, version] of Object.entries(metadata.dependencies)) {
      try {
        // Resolve the dependency's package.json without executing it
        require.resolve(dep + "/package.json");
      } catch (error) {
        throw new Error(
          `Plugin dependency ${dep}@${version} is not installed or cannot be loaded`
        );
      }
    }
  }

  /**
   * Reload a plugin
   */
  async reloadPlugin(pluginId: string): Promise<Plugin> {
    const loaded = this.loadedPlugins.get(pluginId);
    if (!loaded) {
      throw new Error(`Plugin ${pluginId} is not loaded`);
    }

    // Unload the plugin
    await this.unloadPlugin(pluginId);

    // Reload from source
    if (loaded.type === "package") {
      // NPM package
      return await this.loadFromPackage(loaded.source);
    } else {
      // File path
      return await this.loadFromFile(loaded.source);
    }
  }

  /**
   * Clear all loaded plugins
   */
  async clearAll(): Promise<void> {
    const pluginIds = Array.from(this.loadedPlugins.keys());

    for (const pluginId of pluginIds) {
      try {
        await this.unloadPlugin(pluginId);
      } catch (error) {
        console.error(`Error unloading plugin ${pluginId}:`, error);
      }
    }
  }
}
