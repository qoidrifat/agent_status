/**
 * Trend Analyzer
 * Analyzes trends in telemetry data
 */

import { AggregatedMetric } from "../aggregators/base-aggregator";

export interface TrendConfig {
  windowSize: number; // Time window for trend analysis
  minDataPoints?: number; // Minimum data points required
}

export interface Trend {
  type: string;
  direction: "up" | "down" | "stable";
  changeRate: number; // Rate of change per second
  confidence: number; // 0-1, confidence in the trend
  startValue: number;
  endValue: number;
  dataPoints: number;
}

export class TrendAnalyzer {
  private config: TrendConfig;

  constructor(config: TrendConfig) {
    this.config = {
      minDataPoints: 3,
      ...config,
    };
  }

  /**
   * Analyze trends in metrics
   */
  async analyzeTrends(metrics: AggregatedMetric[]): Promise<Trend[]> {
    const trends: Trend[] = [];

    // Group metrics by type
    const grouped = this.groupByType(metrics);

    for (const [type, typeMetrics] of grouped) {
      if (typeMetrics.length < (this.config.minDataPoints || 3)) {
        continue;
      }

      const trend = this.calculateTrend(type, typeMetrics);
      if (trend) {
        trends.push(trend);
      }
    }

    return trends;
  }

  /**
   * Calculate trend for a specific metric type
   */
  private calculateTrend(type: string, metrics: AggregatedMetric[]): Trend | null {
    if (metrics.length < 2) return null;

    // Sort by timestamp
    const sorted = [...metrics].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );

    // Get values
    const values = sorted.map((m) => m.avg);
    const timestamps = sorted.map((m) => m.timestamp.getTime());

    // Calculate linear regression
    const { slope, r2 } = this.linearRegression(timestamps, values);

    // Determine direction
    let direction: "up" | "down" | "stable";
    const threshold = 0.01; // 1% change threshold

    if (Math.abs(slope) < threshold) {
      direction = "stable";
    } else if (slope > 0) {
      direction = "up";
    } else {
      direction = "down";
    }

    // Calculate change rate (per second)
    const timeSpan = timestamps[timestamps.length - 1] - timestamps[0];
    const changeRate = timeSpan > 0 ? (slope * 1000) / timeSpan : 0;

    return {
      type,
      direction,
      changeRate,
      confidence: r2, // R² as confidence measure
      startValue: values[0],
      endValue: values[values.length - 1],
      dataPoints: values.length,
    };
  }

  /**
   * Calculate linear regression
   */
  private linearRegression(
    x: number[],
    y: number[]
  ): { slope: number; intercept: number; r2: number } {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Calculate R²
    const yMean = sumY / n;
    const ssTotal = y.reduce((sum, yi) => sum + Math.pow(yi - yMean, 2), 0);
    const ssResidual = y.reduce(
      (sum, yi, i) => sum + Math.pow(yi - (slope * x[i] + intercept), 2),
      0
    );
    const r2 = ssTotal > 0 ? 1 - ssResidual / ssTotal : 0;

    return { slope, intercept, r2: Math.max(0, Math.min(1, r2)) };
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
   * Predict future value based on trend
   */
  predictValue(trend: Trend, timeAhead: number): number {
    return trend.endValue + trend.changeRate * timeAhead;
  }

  /**
   * Check if trend is significant
   */
  isSignificant(trend: Trend, threshold: number = 0.7): boolean {
    return trend.confidence >= threshold && trend.direction !== "stable";
  }
}
