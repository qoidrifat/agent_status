/**
 * Anomaly Detector
 * Detects anomalies in telemetry data using statistical methods
 */

import { AggregatedMetric } from "../aggregators/base-aggregator";

export interface AnomalyConfig {
  threshold: number; // Number of standard deviations for anomaly
  minDataPoints?: number; // Minimum data points required
  sensitivity?: "low" | "medium" | "high";
}

export interface Anomaly {
  type: string;
  severity: "low" | "medium" | "high";
  value: number;
  expected: number;
  deviation: number; // Number of standard deviations
  timestamp: Date;
  tags?: Record<string, string>;
}

export class AnomalyDetector {
  private config: AnomalyConfig;
  private historicalData: Map<string, number[]> = new Map();

  constructor(config: AnomalyConfig) {
    this.config = {
      minDataPoints: 10,
      sensitivity: "medium",
      ...config,
    };
  }

  /**
   * Detect anomalies in metrics
   */
  async detectAnomalies(metrics: AggregatedMetric[]): Promise<Anomaly[]> {
    const anomalies: Anomaly[] = [];

    // Group metrics by type
    const grouped = this.groupByType(metrics);

    for (const [type, typeMetrics] of grouped) {
      // Update historical data
      this.updateHistoricalData(type, typeMetrics);

      // Get historical values
      const historical = this.historicalData.get(type) || [];
      if (historical.length < (this.config.minDataPoints || 10)) {
        continue;
      }

      // Calculate statistics
      const stats = this.calculateStatistics(historical);

      // Check each metric for anomalies
      for (const metric of typeMetrics) {
        const anomaly = this.checkAnomaly(metric, stats);
        if (anomaly) {
          anomalies.push(anomaly);
        }
      }
    }

    return anomalies;
  }

  /**
   * Check if a metric is anomalous
   */
  private checkAnomaly(
    metric: AggregatedMetric,
    stats: { mean: number; stdDev: number }
  ): Anomaly | null {
    const value = metric.avg;
    // stdDev === 0 means all historical values identical; no spread, no anomaly.
    if (stats.stdDev === 0) {
      return null;
    }
    const deviation = Math.abs(value - stats.mean) / stats.stdDev;

    // Adjust threshold based on sensitivity
    let threshold = this.config.threshold;
    switch (this.config.sensitivity) {
      case "low":
        threshold *= 1.5;
        break;
      case "high":
        threshold *= 0.7;
        break;
    }

    if (deviation < threshold) {
      return null;
    }

    // Determine severity
    let severity: "low" | "medium" | "high";
    if (deviation >= threshold * 2) {
      severity = "high";
    } else if (deviation >= threshold * 1.5) {
      severity = "medium";
    } else {
      severity = "low";
    }

    return {
      type: metric.type,
      severity,
      value,
      expected: stats.mean,
      deviation,
      timestamp: metric.timestamp,
      tags: metric.tags,
    };
  }

  /**
   * Calculate mean and standard deviation
   */
  private calculateStatistics(
    values: number[]
  ): { mean: number; stdDev: number } {
    const n = values.length;
    const mean = values.reduce((sum, val) => sum + val, 0) / n;

    const variance =
      values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / n;
    const stdDev = Math.sqrt(variance);

    return { mean, stdDev };
  }

  /**
   * Update historical data
   */
  private updateHistoricalData(type: string, metrics: AggregatedMetric[]): void {
    const historical = this.historicalData.get(type) || [];
    const values = metrics.map((m) => m.avg);

    historical.push(...values);

    // Keep only last 1000 data points
    if (historical.length > 1000) {
      historical.splice(0, historical.length - 1000);
    }

    this.historicalData.set(type, historical);
  }

  /**
   * Group metrics by type
   */
  private groupByType(metrics: AggregatedMetric[]): Map<string, AggregatedMetric[]> {
    const grouped = new Map<string, AggregatedMetric[]>();

    for (const metric of metrics) {
      const existing = grouped.get(metric.type) || [];
      existing.push(metric);
      grouped.set(metric.type, existing);
    }

    return grouped;
  }

  /**
   * Clear historical data
   */
  clearHistory(): void {
    this.historicalData.clear();
  }

  /**
   * Get historical data for a type
   */
  getHistoricalData(type: string): number[] {
    return this.historicalData.get(type) || [];
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<AnomalyConfig>): void {
    this.config = { ...this.config, ...config };
  }
}
