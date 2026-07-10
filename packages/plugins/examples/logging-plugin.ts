/**
 * Logging Plugin Example
 * Enhanced logging with custom formatters and outputs
 */

import { BasePlugin, PluginContext, PluginMetadata, PluginConfig } from "../core/plugin-interface";
import * as fs from "fs/promises";
import * as path from "path";

interface LoggingConfig extends PluginConfig {
  settings?: {
    logLevel?: "debug" | "info" | "warn" | "error";
    logFile?: string;
    maxFileSize?: number; // in bytes
    maxFiles?: number;
    format?: "json" | "text" | "pretty";
    includeTimestamp?: boolean;
    includeMetadata?: boolean;
  };
}

interface LogEntry {
  timestamp: Date;
  level: string;
  message: string;
  metadata?: Record<string, any>;
}

export class LoggingPlugin extends BasePlugin {
  private logBuffer: LogEntry[] = [];
  private currentFileSize = 0;
  private fileRotationCount = 0;
  private flushInterval?: NodeJS.Timeout;

  // Stored bound handlers so on()/off() use the same references
  private boundInfo = this.handleLog.bind(this, "info");
  private boundWarn = this.handleLog.bind(this, "warn");
  private boundError = this.handleLog.bind(this, "error");
  private boundDebug = this.handleLog.bind(this, "debug");
  private boundLogRequest = this.logRequest.bind(this);
  private boundLogError = this.logError.bind(this);
  private boundLogMetric = this.logMetric.bind(this);

  constructor() {
    const metadata: PluginMetadata = {
      id: "logging-plugin",
      name: "Enhanced Logging Plugin",
      version: "1.0.0",
      description: "Provides enhanced logging capabilities with file rotation and custom formatting",
      author: "Claude Status Team",
      homepage: "https://github.com/claude-status/plugins/logging",
      license: "MIT",
      tags: ["logging", "monitoring", "debugging"],
    };

    const config: LoggingConfig = {
      enabled: true,
      settings: {
        logLevel: "info",
        logFile: "./logs/claude-status.log",
        maxFileSize: 10 * 1024 * 1024, // 10MB
        maxFiles: 5,
        format: "json",
        includeTimestamp: true,
        includeMetadata: true,
      },
    };

    super(metadata, config);
  }

  async onLoad(context: PluginContext): Promise<void> {
    context.logger.info("Logging plugin loaded");

    // Subscribe to all log events
    context.events.on("log:info", this.boundInfo);
    context.events.on("log:warn", this.boundWarn);
    context.events.on("log:error", this.boundError);
    context.events.on("log:debug", this.boundDebug);

    // Subscribe to monitoring events
    context.events.on("request:completed", this.boundLogRequest);
    context.events.on("error:occurred", this.boundLogError);
    context.events.on("metric:collected", this.boundLogMetric);

    // Initialize log file
    await this.initializeLogFile();

    // Start periodic flush
    this.startPeriodicFlush();
  }

  async onUnload(context: PluginContext): Promise<void> {
    context.logger.info("Logging plugin unloaded");

    // Flush remaining logs
    await this.flushLogs();

    // Stop periodic flush
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = undefined;
    }

    // Unsubscribe from events
    context.events.off("log:info", this.boundInfo);
    context.events.off("log:warn", this.boundWarn);
    context.events.off("log:error", this.boundError);
    context.events.off("log:debug", this.boundDebug);
    context.events.off("request:completed", this.boundLogRequest);
    context.events.off("error:occurred", this.boundLogError);
    context.events.off("metric:collected", this.boundLogMetric);
  }

  private async handleLog(level: string, data: { message: string; metadata?: any }): Promise<void> {
    const config = this.config as LoggingConfig;
    const logLevel = config.settings?.logLevel || "info";

    // Check if this log level should be recorded
    const levels = ["debug", "info", "warn", "error"];
    const currentLevelIndex = levels.indexOf(logLevel);
    const messageLevelIndex = levels.indexOf(level);

    if (messageLevelIndex < currentLevelIndex) {
      return; // Skip this log
    }

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      message: data.message,
      metadata: config.settings?.includeMetadata ? data.metadata : undefined,
    };

    this.logBuffer.push(entry);

    // Flush if buffer is large
    if (this.logBuffer.length >= 100) {
      await this.flushLogs();
    }
  }

  private async logRequest(data: {
    method: string;
    url: string;
    status: number;
    duration: number;
  }): Promise<void> {
    await this.handleLog("info", {
      message: `Request completed: ${data.method} ${data.url}`,
      metadata: {
        status: data.status,
        duration: data.duration,
        type: "request",
      },
    });
  }

  private async logError(data: { error: Error; context?: string }): Promise<void> {
    await this.handleLog("error", {
      message: `Error occurred: ${data.error.message}`,
      metadata: {
        error: data.error.name,
        stack: data.error.stack,
        context: data.context,
        type: "error",
      },
    });
  }

  private async logMetric(data: { name: string; value: number; tags?: Record<string, string> }): Promise<void> {
    await this.handleLog("debug", {
      message: `Metric collected: ${data.name} = ${data.value}`,
      metadata: {
        metric: data.name,
        value: data.value,
        tags: data.tags,
        type: "metric",
      },
    });
  }

  private async initializeLogFile(): Promise<void> {
    const config = this.config as LoggingConfig;
    if (!config.settings?.logFile) return;

    try {
      const logDir = path.dirname(config.settings.logFile);
      await fs.mkdir(logDir, { recursive: true });

      // Check current file size
      try {
        const stats = await fs.stat(config.settings.logFile);
        this.currentFileSize = stats.size;
      } catch {
        // File doesn't exist yet
        this.currentFileSize = 0;
      }
    } catch (error) {
      this.context?.logger.error(`Failed to initialize log file: ${error}`);
    }
  }

  private async flushLogs(): Promise<void> {
    if (this.logBuffer.length === 0) return;

    const config = this.config as LoggingConfig;
    if (!config.settings?.logFile) return;

    try {
      // Format logs
      const formatted = this.formatLogs(this.logBuffer);

      // Check if rotation is needed
      if (
        config.settings.maxFileSize &&
        this.currentFileSize + formatted.length > config.settings.maxFileSize
      ) {
        await this.rotateLogFile();
      }

      // Append to log file
      await fs.appendFile(config.settings.logFile, formatted + "\n");
      this.currentFileSize += formatted.length + 1;

      // Clear buffer
      this.logBuffer = [];
    } catch (error) {
      this.context?.logger.error(`Failed to flush logs: ${error}`);
    }
  }

  private formatLogs(entries: LogEntry[]): string {
    const config = this.config as LoggingConfig;
    const format = config.settings?.format || "json";

    switch (format) {
      case "json":
        return entries.map((e) => JSON.stringify(e)).join("\n");

      case "text":
        return entries
          .map((e) => {
            const timestamp = config.settings?.includeTimestamp
              ? `[${e.timestamp.toISOString()}] `
              : "";
            return `${timestamp}${e.level.toUpperCase()}: ${e.message}`;
          })
          .join("\n");

      case "pretty":
        return entries
          .map((e) => {
            const timestamp = config.settings?.includeTimestamp
              ? `[${e.timestamp.toISOString()}] `
              : "";
            const metadata = e.metadata ? `\n  ${JSON.stringify(e.metadata, null, 2)}` : "";
            return `${timestamp}${e.level.toUpperCase()}: ${e.message}${metadata}`;
          })
          .join("\n");

      default:
        return entries.map((e) => JSON.stringify(e)).join("\n");
    }
  }

  private async rotateLogFile(): Promise<void> {
    const config = this.config as LoggingConfig;
    if (!config.settings?.logFile) return;

    try {
      const maxFiles = config.settings.maxFiles || 5;

      // Rotate existing files
      for (let i = maxFiles - 1; i > 0; i--) {
        const oldFile = `${config.settings.logFile}.${i}`;
        const newFile = `${config.settings.logFile}.${i + 1}`;

        try {
          await fs.rename(oldFile, newFile);
        } catch {
          // File doesn't exist, skip
        }
      }

      // Move current file to .1
      await fs.rename(config.settings.logFile, `${config.settings.logFile}.1`);

      // Reset file size
      this.currentFileSize = 0;
      this.fileRotationCount++;

      this.context?.logger.info(`Log file rotated (count: ${this.fileRotationCount})`);
    } catch (error) {
      this.context?.logger.error(`Failed to rotate log file: ${error}`);
    }
  }

  private startPeriodicFlush(): void {
    this.flushInterval = setInterval(() => {
      this.flushLogs().catch((error) => {
        this.context?.logger.error(`Periodic flush failed: ${error}`);
      });
    }, 5000); // Flush every 5 seconds
  }

  async initialize(context: PluginContext): Promise<void> {
    await super.initialize(context);
  }

  async cleanup(): Promise<void> {
    if (this.flushInterval) {
      clearInterval(this.flushInterval);
      this.flushInterval = undefined;
    }
    await this.flushLogs();
    await super.cleanup();
  }

  getStatus() {
    const status = super.getStatus();
    return {
      ...status,
      metrics: {
        uptime: Date.now() - status.lastUpdated.getTime(),
        memoryUsage: process.memoryUsage().heapUsed,
        eventCount: this.fileRotationCount,
        bufferedLogs: this.logBuffer.length,
        currentFileSize: this.currentFileSize,
      },
    };
  }

  validateConfig(config: PluginConfig): boolean {
    if (!super.validateConfig(config)) return false;

    const logConfig = config as LoggingConfig;
    if (logConfig.settings?.logLevel) {
      const validLevels = ["debug", "info", "warn", "error"];
      if (!validLevels.includes(logConfig.settings.logLevel)) return false;
    }

    if (logConfig.settings?.format) {
      const validFormats = ["json", "text", "pretty"];
      if (!validFormats.includes(logConfig.settings.format)) return false;
    }

    return true;
  }
}

export default LoggingPlugin;
