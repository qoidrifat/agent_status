/**
 * Time Series Aggregator
 * Aggregates metrics into time series data
 */

import { BaseAggregator, AggregatedMetric, AggregationConfig } from "./base-aggregator";
import { MetricData } from "../collectors/base-collector";

export class TimeSeriesAggregator extends BaseAggregator {
  constructor(config: AggregationConfig) {
    super(config);
  }

  getName(): string {
    return "TimeSeriesAggregator";
  }

  async aggregate(): Promise<void> {
    if (this.buffer.length === 0) {
      return;
    }

    const now = Date.now();
    const windowStart = now - this.config.windowSize;

    // Filter metrics within the time window
    const windowMetrics = this.buffer.filter(
      (m) => m.timestamp.getTime() >= windowStart
    );

    // Group metrics by type and tags
    const groups = this.groupMetrics(windowMetrics);

    // Aggregate each group
    for (const [, metrics] of groups) {
      const aggregated = this.aggregateGroup(metrics);
      this.aggregated.push(aggregated);
    }

    // Remove processed metrics from buffer to avoid double-counting across
    // windows. Everything in the window was just aggregated; only keep metrics
    // older than the window (stragglers), which are purged on the next pass.
    this.buffer = this.buffer.filter(
      (m) => m.timestamp.getTime() < windowStart
    );
  }

  /**
   * Aggregate a group of metrics
   */
  private aggregateGroup(metrics: MetricData[]): AggregatedMetric {
    const numericValues = metrics
      .map((m) => (typeof m.value === "number" ? m.value : 0))
      .filter((v) => !isNaN(v));

    const sorted = [...numericValues].sort((a, b) => a - b);

    const sum = numericValues.reduce((acc, val) => acc + val, 0);
    const avg = numericValues.length > 0 ? sum / numericValues.length : 0;
    const min = numericValues.length > 0 ? Math.min(...numericValues) : 0;
    const max = numericValues.length > 0 ? Math.max(...numericValues) : 0;

    return {
      timestamp: new Date(),
      type: metrics[0].type,
      count: metrics.length,
      sum,
      avg,
      min,
      max,
      p50: this.calculatePercentile(sorted, 50),
      p95: this.calculatePercentile(sorted, 95),
      p99: this.calculatePercentile(sorted, 99),
      tags: metrics[0].tags,
    };
  }

  /**
   * Get time series data for a specific metric type
   */
  getTimeSeries(
    type: string,
    startTime: Date,
    endTime: Date,
    tags?: Record<string, string>
  ): AggregatedMetric[] {
    let filtered = this.aggregated.filter(
      (m) =>
        m.type === type &&
        m.timestamp >= startTime &&
        m.timestamp <= endTime
    );

    if (tags) {
      filtered = filtered.filter((m) => {
        if (!m.tags) return false;
        return Object.entries(tags).every(
          ([key, value]) => m.tags![key] === value
        );
      });
    }

    return filtered.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  /**
   * Get latest aggregated metric
   */
  getLatest(type: string, tags?: Record<string, string>): AggregatedMetric | undefined {
    const series = this.getTimeSeries(
      type,
      new Date(0),
      new Date(),
      tags
    );
    return series[series.length - 1];
  }

  /**
   * Calculate rate of change
   */
  calculateRate(
    type: string,
    timeWindow: number,
    tags?: Record<string, string>
  ): number {
    const endTime = new Date();
    const startTime = new Date(endTime.getTime() - timeWindow);
    const series = this.getTimeSeries(type, startTime, endTime, tags);

    if (series.length < 2) return 0;

    const first = series[0];
    const last = series[series.length - 1];
    const timeDiff = last.timestamp.getTime() - first.timestamp.getTime();

    if (timeDiff === 0) return 0;

    return ((last.sum - first.sum) / timeDiff) * 1000; // per second
  }
}
