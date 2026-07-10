/**
 * Analytics Engine
 * Main engine for analyzing telemetry data
 */

import { AggregatedMetric } from "../aggregators/base-aggregator";
import { TrendAnalyzer } from "./trend-analyzer";
import { AnomalyDetector } from "./anomaly-detector";
import { CostAnalyzer } from "./cost-analyzer";

export interface AnalyticsConfig {
  trendWindow: number; // Time window for trend analysis
  anomalyThreshold: number; // Threshold for anomaly detection
  costThreshold: number; // Cost alert threshold
}

export interface AnalyticsReport {
  timestamp: Date;
  trends: {
    type: string;
    direction: "up" | "down" | "stable";
    changeRate: number;
    confidence: number;
  }[];
  anomalies: {
    type: string;
    severity: "low" | "medium" | "high";
    value: number;
    expected: number;
    deviation: number;
  }[];
  costInsights: {
    totalCost: number;
    projectedCost: number;
    topCostDrivers: Array<{
      name: string;
      cost: number;
      percentage: number;
    }>;
    recommendations: string[];
  };
  summary: {
    healthScore: number;
    criticalIssues: number;
    warnings: number;
    recommendations: string[];
  };
}

export class AnalyticsEngine {
  private config: AnalyticsConfig;
  private trendAnalyzer: TrendAnalyzer;
  private anomalyDetector: AnomalyDetector;
  private costAnalyzer: CostAnalyzer;

  constructor(config: AnalyticsConfig) {
    this.config = {
      ...config,
      trendWindow: config.trendWindow ?? 3600000, // 1 hour default
      anomalyThreshold: config.anomalyThreshold ?? 2.0, // 2 standard deviations
      costThreshold: config.costThreshold ?? 100, // $100 default
    };

    this.trendAnalyzer = new TrendAnalyzer({
      windowSize: this.config.trendWindow,
    });

    this.anomalyDetector = new AnomalyDetector({
      threshold: this.config.anomalyThreshold,
    });

    this.costAnalyzer = new CostAnalyzer({
      threshold: this.config.costThreshold,
    });
  }

  /**
   * Analyze metrics and generate report
   */
  async analyze(metrics: AggregatedMetric[]): Promise<AnalyticsReport> {
    const timestamp = new Date();

    // Analyze trends
    const trends = await this.trendAnalyzer.analyzeTrends(metrics);

    // Detect anomalies
    const anomalies = await this.anomalyDetector.detectAnomalies(metrics);

    // Analyze costs
    const costInsights = await this.costAnalyzer.analyzeCosts(metrics);

    // Calculate health score
    const healthScore = this.calculateHealthScore(trends, anomalies, costInsights);

    // Count issues
    const criticalIssues = anomalies.filter((a) => a.severity === "high").length;
    const warnings = anomalies.filter((a) => a.severity === "medium").length;

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      trends,
      anomalies,
      costInsights
    );

    return {
      timestamp,
      trends,
      anomalies,
      costInsights,
      summary: {
        healthScore,
        criticalIssues,
        warnings,
        recommendations,
      },
    };
  }

  /**
   * Calculate overall health score
   */
  private calculateHealthScore(
    trends: any[],
    anomalies: any[],
    costInsights: any
  ): number {
    let score = 100;

    // Deduct for anomalies
    const highSeverityCount = anomalies.filter((a) => a.severity === "high").length;
    const mediumSeverityCount = anomalies.filter((a) => a.severity === "medium").length;
    const lowSeverityCount = anomalies.filter((a) => a.severity === "low").length;

    score -= highSeverityCount * 15;
    score -= mediumSeverityCount * 10;
    score -= lowSeverityCount * 5;

    // Deduct for negative trends
    const negativeTrends = trends.filter(
      (t) => t.direction === "down" && t.type.includes("uptime")
    );
    score -= negativeTrends.length * 5;

    // Deduct for cost overruns
    if (costInsights.projectedCost > this.config.costThreshold) {
      const overrun = costInsights.projectedCost / this.config.costThreshold;
      score -= Math.min(20, overrun * 10);
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Generate recommendations based on analysis
   */
  private generateRecommendations(
    trends: any[],
    anomalies: any[],
    costInsights: any
  ): string[] {
    const recommendations: string[] = [];

    // Anomaly recommendations
    const highSeverityAnomalies = anomalies.filter((a) => a.severity === "high");
    if (highSeverityAnomalies.length > 0) {
      recommendations.push(
        `Critical: ${highSeverityAnomalies.length} high-severity anomalies detected. Immediate investigation required.`
      );
    }

    // Trend recommendations
    const uptimeTrends = trends.filter(
      (t) => t.type.includes("uptime") && t.direction === "down"
    );
    if (uptimeTrends.length > 0) {
      recommendations.push(
        "Provider uptime is declining. Check provider status and consider failover strategies."
      );
    }

    const errorTrends = trends.filter(
      (t) => t.type.includes("error") && t.direction === "up"
    );
    if (errorTrends.length > 0) {
      recommendations.push(
        "Error rate is increasing. Review recent changes and error logs."
      );
    }

    // Cost recommendations
    if (costInsights.recommendations.length > 0) {
      recommendations.push(...costInsights.recommendations);
    }

    // Performance recommendations
    const latencyTrends = trends.filter(
      (t) => t.type.includes("latency") && t.direction === "up"
    );
    if (latencyTrends.length > 0) {
      recommendations.push(
        "Latency is increasing. Consider optimizing requests or switching to faster models."
      );
    }

    return recommendations;
  }

  /**
   * Get trend analyzer
   */
  getTrendAnalyzer(): TrendAnalyzer {
    return this.trendAnalyzer;
  }

  /**
   * Get anomaly detector
   */
  getAnomalyDetector(): AnomalyDetector {
    return this.anomalyDetector;
  }

  /**
   * Get cost analyzer
   */
  getCostAnalyzer(): CostAnalyzer {
    return this.costAnalyzer;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<AnalyticsConfig>): void {
    this.config = { ...this.config, ...config };
  }
}
