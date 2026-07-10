/**
 * Performance Profiler
 * Profiles and analyzes performance metrics for models and providers
 */

export interface PerformanceMetrics {
  modelId: string;
  provider: string;
  avgLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  minLatency: number;
  maxLatency: number;
  throughput: number; // requests per second
  successRate: number;
  errorRate: number;
  sampleSize: number;
  timestamp: Date;
}

export interface PerformanceProfile {
  modelId: string;
  provider: string;
  overall: PerformanceMetrics;
  byTimeOfDay: Map<number, PerformanceMetrics>; // hour -> metrics
  byPayloadSize: Map<string, PerformanceMetrics>; // size range -> metrics
  trends: {
    latencyTrend: "improving" | "degrading" | "stable";
    throughputTrend: "increasing" | "decreasing" | "stable";
    changeRate: number;
  };
  bottlenecks: Array<{
    type: string;
    description: string;
    impact: "low" | "medium" | "high";
    recommendation: string;
  }>;
  score: number; // 0-100
}

export interface PerformanceComparison {
  models: Array<{
    modelId: string;
    provider: string;
    score: number;
    avgLatency: number;
    throughput: number;
    costEfficiency: number;
  }>;
  recommendation: string;
  bestForLatency: string;
  bestForThroughput: string;
  bestForCost: string;
}

export class PerformanceProfiler {
  private measurements: Array<{
    timestamp: Date;
    modelId: string;
    provider: string;
    latency: number;
    payloadSize: number;
    success: boolean;
  }> = [];

  private readonly maxMeasurements = 50000;

  /**
   * Record a performance measurement
   */
  recordMeasurement(measurement: {
    timestamp: Date;
    modelId: string;
    provider: string;
    latency: number;
    payloadSize: number;
    success: boolean;
  }): void {
    this.measurements.push(measurement);

    // Maintain size limit
    if (this.measurements.length > this.maxMeasurements) {
      this.measurements.shift();
    }
  }

  /**
   * Generate performance profile for a model
   */
  profileModel(modelId: string, timeWindow?: number): PerformanceProfile {
    const now = Date.now();
    const windowStart = timeWindow ? now - timeWindow : 0;

    // Filter measurements
    const measurements = this.measurements.filter(
      (m) => m.modelId === modelId && m.timestamp.getTime() >= windowStart
    );

    if (measurements.length === 0) {
      throw new Error(`No measurements found for model ${modelId}`);
    }

    const provider = measurements[0].provider;

    // Calculate overall metrics
    const overall = this.calculateMetrics(measurements);

    // Calculate metrics by time of day
    const byTimeOfDay = this.calculateMetricsByTimeOfDay(measurements);

    // Calculate metrics by payload size
    const byPayloadSize = this.calculateMetricsByPayloadSize(measurements);

    // Analyze trends
    const trends = this.analyzeTrends(measurements);

    // Identify bottlenecks
    const bottlenecks = this.identifyBottlenecks(measurements, overall);

    // Calculate performance score
    const score = this.calculatePerformanceScore(overall, trends, bottlenecks);

    return {
      modelId,
      provider,
      overall,
      byTimeOfDay,
      byPayloadSize,
      trends,
      bottlenecks,
      score,
    };
  }

  /**
   * Compare performance across models
   */
  compareModels(modelIds: string[], timeWindow?: number): PerformanceComparison {
    const profiles = modelIds.map((id) => {
      try {
        return this.profileModel(id, timeWindow);
      } catch {
        return null;
      }
    }).filter((p): p is PerformanceProfile => p !== null);

    if (profiles.length === 0) {
      throw new Error("No valid profiles found for comparison");
    }

    const models = profiles.map((p) => ({
      modelId: p.modelId,
      provider: p.provider,
      score: p.score,
      avgLatency: p.overall.avgLatency,
      throughput: p.overall.throughput,
      costEfficiency: this.calculateCostEfficiency(p),
    }));

    // Find best performers
    const bestForLatency = models.reduce((best, current) =>
      current.avgLatency < best.avgLatency ? current : best
    ).modelId;

    const bestForThroughput = models.reduce((best, current) =>
      current.throughput > best.throughput ? current : best
    ).modelId;

    const bestForCost = models.reduce((best, current) =>
      current.costEfficiency > best.costEfficiency ? current : best
    ).modelId;

    // Generate recommendation
    const recommendation = this.generateRecommendation(models);

    return {
      models,
      recommendation,
      bestForLatency,
      bestForThroughput,
      bestForCost,
    };
  }

  /**
   * Calculate performance metrics
   */
  private calculateMetrics(
    measurements: typeof this.measurements
  ): PerformanceMetrics {
    const latencies = measurements.map((m) => m.latency);
    const sorted = [...latencies].sort((a, b) => a - b);

    const successCount = measurements.filter((m) => m.success).length;
    const timeSpan =
      measurements[measurements.length - 1].timestamp.getTime() -
      measurements[0].timestamp.getTime();

    return {
      modelId: measurements[0].modelId,
      provider: measurements[0].provider,
      avgLatency: latencies.reduce((sum, l) => sum + l, 0) / latencies.length,
      p50Latency: this.getPercentile(sorted, 50),
      p95Latency: this.getPercentile(sorted, 95),
      p99Latency: this.getPercentile(sorted, 99),
      minLatency: Math.min(...latencies),
      maxLatency: Math.max(...latencies),
      throughput: timeSpan > 0 ? (measurements.length / timeSpan) * 1000 : 0,
      successRate: successCount / measurements.length,
      errorRate: 1 - successCount / measurements.length,
      sampleSize: measurements.length,
      timestamp: new Date(),
    };
  }

  /**
   * Calculate metrics by time of day
   */
  private calculateMetricsByTimeOfDay(
    measurements: typeof this.measurements
  ): Map<number, PerformanceMetrics> {
    const byHour = new Map<number, typeof this.measurements>();

    for (const m of measurements) {
      const hour = m.timestamp.getHours();
      const existing = byHour.get(hour) || [];
      existing.push(m);
      byHour.set(hour, existing);
    }

    const result = new Map<number, PerformanceMetrics>();
    for (const [hour, hourMeasurements] of byHour) {
      if (hourMeasurements.length > 0) {
        result.set(hour, this.calculateMetrics(hourMeasurements));
      }
    }

    return result;
  }

  /**
   * Calculate metrics by payload size
   */
  private calculateMetricsByPayloadSize(
    measurements: typeof this.measurements
  ): Map<string, PerformanceMetrics> {
    const ranges = [
      { label: "small", min: 0, max: 1000 },
      { label: "medium", min: 1000, max: 10000 },
      { label: "large", min: 10000, max: 100000 },
      { label: "xlarge", min: 100000, max: Infinity },
    ];

    const bySize = new Map<string, typeof this.measurements>();

    for (const m of measurements) {
      const range = ranges.find((r) => m.payloadSize >= r.min && m.payloadSize < r.max);
      if (range) {
        const existing = bySize.get(range.label) || [];
        existing.push(m);
        bySize.set(range.label, existing);
      }
    }

    const result = new Map<string, PerformanceMetrics>();
    for (const [label, sizeMeasurements] of bySize) {
      if (sizeMeasurements.length > 0) {
        result.set(label, this.calculateMetrics(sizeMeasurements));
      }
    }

    return result;
  }

  /**
   * Analyze performance trends
   */
  private analyzeTrends(measurements: typeof this.measurements): PerformanceProfile["trends"] {
    if (measurements.length < 10) {
      return {
        latencyTrend: "stable",
        throughputTrend: "stable",
        changeRate: 0,
      };
    }

    // Split into two halves
    const mid = Math.floor(measurements.length / 2);
    const firstHalf = measurements.slice(0, mid);
    const secondHalf = measurements.slice(mid);

    const firstMetrics = this.calculateMetrics(firstHalf);
    const secondMetrics = this.calculateMetrics(secondHalf);

    // Analyze latency trend
    const latencyChange = secondMetrics.avgLatency - firstMetrics.avgLatency;
    const latencyChangePercent =
      firstMetrics.avgLatency > 0
        ? (latencyChange / firstMetrics.avgLatency) * 100
        : 0;

    let latencyTrend: "improving" | "degrading" | "stable";
    if (Math.abs(latencyChangePercent) < 5) {
      latencyTrend = "stable";
    } else if (latencyChange < 0) {
      latencyTrend = "improving";
    } else {
      latencyTrend = "degrading";
    }

    // Analyze throughput trend
    const throughputChange = secondMetrics.throughput - firstMetrics.throughput;
    const throughputChangePercent =
      firstMetrics.throughput > 0
        ? (throughputChange / firstMetrics.throughput) * 100
        : 0;

    let throughputTrend: "increasing" | "decreasing" | "stable";
    if (Math.abs(throughputChangePercent) < 5) {
      throughputTrend = "stable";
    } else if (throughputChange > 0) {
      throughputTrend = "increasing";
    } else {
      throughputTrend = "decreasing";
    }

    return {
      latencyTrend,
      throughputTrend,
      changeRate: latencyChangePercent,
    };
  }

  /**
   * Identify performance bottlenecks
   */
  private identifyBottlenecks(
    _measurements: typeof this.measurements,
    metrics: PerformanceMetrics
  ): PerformanceProfile["bottlenecks"] {
    const bottlenecks: PerformanceProfile["bottlenecks"] = [];

    // High latency
    if (metrics.avgLatency > 5000) {
      bottlenecks.push({
        type: "high-latency",
        description: `Average latency is ${metrics.avgLatency.toFixed(0)}ms`,
        impact: metrics.avgLatency > 10000 ? "high" : "medium",
        recommendation: "Consider using faster models or optimizing request payload",
      });
    }

    // High p99 latency
    if (metrics.p99Latency > metrics.avgLatency * 3) {
      bottlenecks.push({
        type: "latency-variance",
        description: `P99 latency (${metrics.p99Latency.toFixed(0)}ms) is significantly higher than average`,
        impact: "medium",
        recommendation: "Investigate outliers and consider implementing request timeouts",
      });
    }

    // Low throughput
    if (metrics.throughput < 1) {
      bottlenecks.push({
        type: "low-throughput",
        description: `Throughput is ${metrics.throughput.toFixed(2)} req/s`,
        impact: "medium",
        recommendation: "Consider implementing request batching or parallel processing",
      });
    }

    // High error rate
    if (metrics.errorRate > 0.05) {
      bottlenecks.push({
        type: "high-error-rate",
        description: `Error rate is ${(metrics.errorRate * 100).toFixed(1)}%`,
        impact: "high",
        recommendation: "Investigate error causes and implement retry logic",
      });
    }

    return bottlenecks;
  }

  /**
   * Calculate performance score
   */
  private calculatePerformanceScore(
    metrics: PerformanceMetrics,
    trends: PerformanceProfile["trends"],
    bottlenecks: PerformanceProfile["bottlenecks"]
  ): number {
    let score = 100;

    // Deduct for high latency
    if (metrics.avgLatency > 1000) {
      score -= Math.min(30, (metrics.avgLatency / 1000) * 5);
    }

    // Deduct for low success rate
    score -= (1 - metrics.successRate) * 50;

    // Deduct for bottlenecks
    const highImpact = bottlenecks.filter((b) => b.impact === "high").length;
    const mediumImpact = bottlenecks.filter((b) => b.impact === "medium").length;
    score -= highImpact * 15 + mediumImpact * 10;

    // Deduct for negative trends
    if (trends.latencyTrend === "degrading") {
      score -= 10;
    }
    if (trends.throughputTrend === "decreasing") {
      score -= 10;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Calculate cost efficiency
   */
  private calculateCostEfficiency(profile: PerformanceProfile): number {
    // Placeholder - would need actual cost data
    const latencyScore = Math.max(0, 100 - profile.overall.avgLatency / 100);
    const successScore = profile.overall.successRate * 100;
    return Math.max(0, Math.min(100, (latencyScore + successScore) / 2));
  }

  /**
   * Generate recommendation
   */
  private generateRecommendation(
    models: PerformanceComparison["models"]
  ): string {
    const best = models.reduce((best, current) =>
      current.score > best.score ? current : best
    );

    return `Recommended model: ${best.modelId} (score: ${best.score.toFixed(0)}/100, avg latency: ${best.avgLatency.toFixed(0)}ms)`;
  }

  /**
   * Get percentile from sorted array
   */
  private getPercentile(sorted: number[], percentile: number): number {
    if (sorted.length === 0) return 0;
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  /**
   * Clear measurements
   */
  clearMeasurements(): void {
    this.measurements = [];
  }

  /**
   * Get statistics
   */
  getStatistics(): {
    totalMeasurements: number;
    uniqueModels: number;
    oldestMeasurement?: Date;
    newestMeasurement?: Date;
  } {
    const uniqueModels = new Set(this.measurements.map((m) => m.modelId));

    return {
      totalMeasurements: this.measurements.length,
      uniqueModels: uniqueModels.size,
      oldestMeasurement: this.measurements[0]?.timestamp,
      newestMeasurement: this.measurements[this.measurements.length - 1]?.timestamp,
    };
  }
}
