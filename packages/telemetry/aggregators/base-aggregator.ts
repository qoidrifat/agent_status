/**
 * Base Aggregator
 * Abstract base class for all telemetry aggregators
 */

import { MetricData } from "../collectors/base-collector";

export interface AggregationConfig {
  windowSize: number; // Time window in milliseconds
  aggregationInterval: number; // How often to aggregate
  retentionPeriod: number; // How long to keep aggregated data
}

export interface AggregatedMetric {
  timestamp: Date;
  type: string;
  count: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
  p50: number;
  p95: number;
  p99: number;
  tags?: Record<string, string>;
}

export abstract class BaseAggregator {
  protected config: AggregationConfig;
  protected buffer: MetricData[] = [];
  protected aggregated: AggregatedMetric[] = [];
  protected isRunning: boolean = false;
  protected intervalId?: NodeJS.Timeout;

  constructor(config: AggregationConfig) {
    this.config = {
      ...config,
      windowSize: config.windowSize && config.windowSize > 0 ? config.windowSize : 60000, // 1 minute default
      aggregationInterval:
        config.aggregationInterval && config.aggregationInterval > 0
          ? config.aggregationInterval
          : 60000, // 1 minute default
      retentionPeriod:
        config.retentionPeriod && config.retentionPeriod > 0
          ? config.retentionPeriod
          : 86400000, // 24 hours default
    };
  }

  /**
   * Start aggregating metrics
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.warn(`Aggregator ${this.getName()} is already running`);
      return;
    }

    this.isRunning = true;
    await this.initialize();

    this.intervalId = setInterval(async () => {
      try {
        await this.aggregate();
        await this.cleanup();
      } catch (error) {
        console.error(`Error in aggregator ${this.getName()}:`, error);
      }
    }, this.config.aggregationInterval);

    console.log(`Aggregator ${this.getName()} started`);
  }

  /**
   * Stop aggregating metrics
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }

    await this.finalize();
    console.log(`Aggregator ${this.getName()} stopped`);
  }

  /**
   * Add metrics to buffer
   */
  addMetrics(metrics: MetricData[]): void {
    this.buffer.push(...metrics);
  }

  /**
   * Aggregate buffered metrics
   */
  abstract aggregate(): Promise<void>;

  /**
   * Get aggregator name
   */
  abstract getName(): string;

  /**
   * Initialize aggregator (optional)
   */
  protected async initialize(): Promise<void> {
    // Override in subclass if needed
  }

  /**
   * Finalize aggregator (optional)
   */
  protected async finalize(): Promise<void> {
    // Override in subclass if needed
  }

  /**
   * Cleanup old aggregated data
   */
  protected async cleanup(): Promise<void> {
    const cutoff = Date.now() - this.config.retentionPeriod;
    this.aggregated = this.aggregated.filter(
      (metric) => metric.timestamp.getTime() > cutoff
    );
  }

  /**
   * Get aggregated metrics
   */
  getAggregatedMetrics(
    type?: string,
    startTime?: Date,
    endTime?: Date
  ): AggregatedMetric[] {
    let filtered = this.aggregated;

    if (type) {
      filtered = filtered.filter((m) => m.type === type);
    }

    if (startTime) {
      filtered = filtered.filter((m) => m.timestamp >= startTime);
    }

    if (endTime) {
      filtered = filtered.filter((m) => m.timestamp <= endTime);
    }

    return filtered;
  }

  /**
   * Calculate percentile from sorted array
   */
  protected calculatePercentile(sorted: number[], percentile: number): number {
    if (sorted.length === 0) return 0;
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  /**
   * Group metrics by type and tags
   */
  protected groupMetrics(metrics: MetricData[]): Map<string, MetricData[]> {
    const groups = new Map<string, MetricData[]>();

    for (const metric of metrics) {
      const key = this.getGroupKey(metric);
      const group = groups.get(key) || [];
      group.push(metric);
      groups.set(key, group);
    }

    return groups;
  }

  /**
   * Get group key for a metric
   */
  protected getGroupKey(metric: MetricData): string {
    const tags = metric.tags ? Object.entries(metric.tags).sort() : [];
    const tagStr = tags.map(([k, v]) => `${k}:${v}`).join(",");
    return `${metric.type}|${tagStr}`;
  }

  /**
   * Clear buffer
   */
  clearBuffer(): void {
    this.buffer = [];
  }

  /**
   * Clear aggregated data
   */
  clearAggregated(): void {
    this.aggregated = [];
  }

  /**
   * Check if aggregator is running
   */
  isActive(): boolean {
    return this.isRunning;
  }
}
