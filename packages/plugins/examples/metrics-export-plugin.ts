/**
 * Metrics Export Plugin Example
 * Exports metrics to external monitoring systems
 */

import { BasePlugin, PluginContext, PluginMetadata, PluginConfig } from "../core/plugin-interface";

interface MetricsExportConfig extends PluginConfig {
  settings?: {
    exportInterval?: number; // in milliseconds
    exportFormat?: "prometheus" | "statsd" | "influxdb" | "json";
    endpoint?: string;
    batchSize?: number;
    includeLabels?: boolean;
    customLabels?: Record<string, string>;
  };
}

interface Metric {
  name: string;
  value: number;
  timestamp: Date;
  labels?: Record<string, string>;
  type?: "counter" | "gauge" | "histogram";
}

export class MetricsExportPlugin extends BasePlugin {
  private metricsBuffer: Metric[] = [];
  private exportCount = 0;
  private intervalId?: NodeJS.Timeout;

  // Stored bound handlers so on()/off() use the same references
  private boundHandleMetric = this.handleMetric.bind(this);
  private boundHandleAggregated = this.handleAggregatedMetric.bind(this);

  constructor() {
    const metadata: PluginMetadata = {
      id: "metrics-export-plugin",
      name: "Metrics Export Plugin",
      version: "1.0.0",
      description: "Exports metrics to external monitoring systems like Prometheus, StatsD, or InfluxDB",
      author: "Claude Status Team",
      homepage: "https://github.com/claude-status/plugins/metrics-export",
      license: "MIT",
      tags: ["metrics", "monitoring", "export", "prometheus", "statsd"],
    };

    const config: MetricsExportConfig = {
      enabled: true,
      settings: {
        exportInterval: 60000, // 1 minute
        exportFormat: "prometheus",
        batchSize: 1000,
        includeLabels: true,
        customLabels: {
          environment: "production",
          service: "claude-status",
        },
      },
    };

    super(metadata, config);
  }

  async onLoad(context: PluginContext): Promise<void> {
    context.logger.info("Metrics export plugin loaded");

    // Subscribe to metric events
    context.events.on("metric:collected", this.boundHandleMetric);
    context.events.on("metric:aggregated", this.boundHandleAggregated);

    // Start periodic export
    this.startPeriodicExport();
  }

  async onUnload(context: PluginContext): Promise<void> {
    context.logger.info("Metrics export plugin unloaded");

    // Stop periodic export
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    // Export remaining metrics
    await this.exportMetrics();

    // Unsubscribe from events
    context.events.off("metric:collected", this.boundHandleMetric);
    context.events.off("metric:aggregated", this.boundHandleAggregated);
  }

  private async handleMetric(data: {
    name: string;
    value: number;
    labels?: Record<string, string>;
    type?: string;
  }): Promise<void> {
    const config = this.config as MetricsExportConfig;

    const metric: Metric = {
      name: data.name,
      value: data.value,
      timestamp: new Date(),
      labels: config.settings?.includeLabels
        ? { ...config.settings.customLabels, ...data.labels }
        : undefined,
      type: data.type as any,
    };

    this.metricsBuffer.push(metric);

    // Export if buffer is full
    if (this.metricsBuffer.length >= (config.settings?.batchSize || 1000)) {
      await this.exportMetrics();
    }
  }

  private async handleAggregatedMetric(data: {
    name: string;
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
    labels?: Record<string, string>;
  }): Promise<void> {
    // Export aggregated metrics as multiple individual metrics
    await this.handleMetric({ name: `${data.name}_count`, value: data.count, labels: data.labels });
    await this.handleMetric({ name: `${data.name}_sum`, value: data.sum, labels: data.labels });
    await this.handleMetric({ name: `${data.name}_avg`, value: data.avg, labels: data.labels });
    await this.handleMetric({ name: `${data.name}_min`, value: data.min, labels: data.labels });
    await this.handleMetric({ name: `${data.name}_max`, value: data.max, labels: data.labels });
  }

  private startPeriodicExport(): void {
    const config = this.config as MetricsExportConfig;
    const interval = config.settings?.exportInterval || 60000;

    this.intervalId = setInterval(() => {
      this.exportMetrics().catch((error) => {
        this.context?.logger.error(`Periodic export failed: ${error}`);
      });
    }, interval);
  }

  private async exportMetrics(): Promise<void> {
    if (this.metricsBuffer.length === 0) return;

    const config = this.config as MetricsExportConfig;
    const format = config.settings?.exportFormat || "prometheus";

    try {
      let payload: string;

      switch (format) {
        case "prometheus":
          payload = this.formatPrometheus(this.metricsBuffer);
          break;
        case "statsd":
          payload = this.formatStatsD(this.metricsBuffer);
          break;
        case "influxdb":
          payload = this.formatInfluxDB(this.metricsBuffer);
          break;
        case "json":
          payload = JSON.stringify(this.metricsBuffer);
          break;
        default:
          payload = JSON.stringify(this.metricsBuffer);
      }

      // Send to endpoint
      if (config.settings?.endpoint) {
        await this.sendToEndpoint(config.settings.endpoint, payload, format);
      } else {
        // Log to console if no endpoint configured
        this.context?.logger.debug(`Metrics export (${format}):\n${payload}`);
      }

      this.exportCount++;
      this.metricsBuffer = [];
    } catch (error) {
      this.context?.logger.error(`Failed to export metrics: ${error}`);
    }
  }

  private formatPrometheus(metrics: Metric[]): string {
    const lines: string[] = [];

    for (const metric of metrics) {
      const name = metric.name.replace(/[^a-zA-Z0-9_]/g, "_");
      const labels = metric.labels
        ? Object.entries(metric.labels)
            .map(([k, v]) => `${k}="${v}"`)
            .join(",")
        : "";

      const labelStr = labels ? `{${labels}}` : "";
      lines.push(`${name}${labelStr} ${metric.value} ${metric.timestamp.getTime()}`);
    }

    return lines.join("\n");
  }

  private formatStatsD(metrics: Metric[]): string {
    const lines: string[] = [];

    for (const metric of metrics) {
      const name = metric.name.replace(/[^a-zA-Z0-9_.]/g, "_");
      const type = metric.type === "counter" ? "c" : "g";
      const tags = metric.labels
        ? "|#" +
          Object.entries(metric.labels)
            .map(([k, v]) => `${k}:${v}`)
            .join(",")
        : "";

      lines.push(`${name}:${metric.value}|${type}${tags}`);
    }

    return lines.join("\n");
  }

  private formatInfluxDB(metrics: Metric[]): string {
    const lines: string[] = [];

    for (const metric of metrics) {
      const name = metric.name.replace(/[^a-zA-Z0-9_]/g, "_");
      const tags = metric.labels
        ? "," +
          Object.entries(metric.labels)
            .map(([k, v]) => `${k}=${v}`)
            .join(",")
        : "";

      const timestamp = metric.timestamp.getTime() * 1000000; // nanoseconds
      lines.push(`${name}${tags} value=${metric.value} ${timestamp}`);
    }

    return lines.join("\n");
  }

  private async sendToEndpoint(endpoint: string, payload: string, format: string): Promise<void> {
    try {
      const contentType = {
        prometheus: "text/plain",
        statsd: "text/plain",
        influxdb: "text/plain",
        json: "application/json",
      }[format];

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": contentType || "text/plain",
        },
        body: payload,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      this.context?.logger.debug(`Exported ${this.metricsBuffer.length} metrics to ${endpoint}`);
    } catch (error) {
      throw new Error(`Failed to send metrics to endpoint: ${error}`);
    }
  }

  async initialize(context: PluginContext): Promise<void> {
    await super.initialize(context);
  }

  async cleanup(): Promise<void> {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
    await this.exportMetrics();
    await super.cleanup();
  }

  getStatus() {
    const status = super.getStatus();
    return {
      ...status,
      metrics: {
        uptime: Date.now() - status.lastUpdated.getTime(),
        memoryUsage: process.memoryUsage().heapUsed,
        eventCount: this.exportCount,
        bufferedMetrics: this.metricsBuffer.length,
      },
    };
  }

  validateConfig(config: PluginConfig): boolean {
    if (!super.validateConfig(config)) return false;

    const exportConfig = config as MetricsExportConfig;
    if (exportConfig.settings?.exportFormat) {
      const validFormats = ["prometheus", "statsd", "influxdb", "json"];
      if (!validFormats.includes(exportConfig.settings.exportFormat)) return false;
    }

    if (exportConfig.settings?.exportInterval !== undefined) {
      if (exportConfig.settings.exportInterval < 1000) return false; // Min 1 second
    }

    if (exportConfig.settings?.batchSize !== undefined) {
      if (exportConfig.settings.batchSize < 1) return false;
    }

    return true;
  }
}

export default MetricsExportPlugin;
