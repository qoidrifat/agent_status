/**
 * Cost Analyzer
 * Analyzes cost patterns and provides optimization recommendations
 */

import { AggregatedMetric } from "../aggregators/base-aggregator";

export interface CostConfig {
  threshold: number; // Cost alert threshold
  projectionWindow?: number; // Time window for cost projection (ms)
}

export interface CostInsights {
  totalCost: number;
  projectedCost: number;
  topCostDrivers: Array<{
    name: string;
    cost: number;
    percentage: number;
  }>;
  recommendations: string[];
  breakdown: {
    byProvider: Map<string, number>;
    byModel: Map<string, number>;
    byTimeOfDay: Map<number, number>;
  };
}

export class CostAnalyzer {
  private config: CostConfig;

  constructor(config: CostConfig) {
    this.config = {
      projectionWindow: 86400000, // 24 hours default
      ...config,
    };
  }

  /**
   * Analyze costs from metrics
   */
  async analyzeCosts(metrics: AggregatedMetric[]): Promise<CostInsights> {
    // Extract cost metrics
    const costMetrics = metrics.filter((m) => m.type.includes("cost"));

    // Calculate total cost
    const totalCost = costMetrics.reduce((sum, m) => sum + m.sum, 0);

    // Project future costs
    const projectedCost = this.projectCost(costMetrics);

    // Identify top cost drivers
    const topCostDrivers = this.identifyTopCostDrivers(costMetrics);

    // Generate breakdown
    const breakdown = this.generateBreakdown(costMetrics);

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      totalCost,
      projectedCost,
      topCostDrivers,
      breakdown
    );

    return {
      totalCost,
      projectedCost,
      topCostDrivers,
      recommendations,
      breakdown,
    };
  }

  /**
   * Project future costs based on historical data
   */
  private projectCost(metrics: AggregatedMetric[]): number {
    if (metrics.length === 0) return 0;

    // Sort by timestamp
    const sorted = [...metrics].sort(
      (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
    );

    // Calculate average cost per time unit
    const timeSpan =
      sorted[sorted.length - 1].timestamp.getTime() - sorted[0].timestamp.getTime();
    const totalCost = sorted.reduce((sum, m) => sum + m.sum, 0);

    if (timeSpan === 0) return totalCost;

    // Project for the configured window
    const costPerMs = totalCost / timeSpan;
    return costPerMs * (this.config.projectionWindow || 86400000);
  }

  /**
   * Identify top cost drivers
   */
  private identifyTopCostDrivers(
    metrics: AggregatedMetric[]
  ): Array<{ name: string; cost: number; percentage: number }> {
    const costBySource = new Map<string, number>();
    let totalCost = 0;

    for (const metric of metrics) {
      const source = this.extractSource(metric);
      const cost = metric.sum;
      costBySource.set(source, (costBySource.get(source) || 0) + cost);
      totalCost += cost;
    }

    // Convert to array and sort
    const drivers = Array.from(costBySource.entries())
      .map(([name, cost]) => ({
        name,
        cost,
        percentage: totalCost > 0 ? (cost / totalCost) * 100 : 0,
      }))
      .sort((a, b) => b.cost - a.cost);

    return drivers.slice(0, 10); // Top 10
  }

  /**
   * Extract source (provider/model) from metric
   */
  private extractSource(metric: AggregatedMetric): string {
    if (!metric.tags) return "unknown";

    if (metric.tags.modelName) {
      return metric.tags.modelName;
    }

    if (metric.tags.providerName) {
      return metric.tags.providerName;
    }

    return "unknown";
  }

  /**
   * Generate cost breakdown
   */
  private generateBreakdown(metrics: AggregatedMetric[]): {
    byProvider: Map<string, number>;
    byModel: Map<string, number>;
    byTimeOfDay: Map<number, number>;
  } {
    const byProvider = new Map<string, number>();
    const byModel = new Map<string, number>();
    const byTimeOfDay = new Map<number, number>();

    for (const metric of metrics) {
      const cost = metric.sum;

      // By provider
      if (metric.tags?.providerName) {
        const provider = metric.tags.providerName;
        byProvider.set(provider, (byProvider.get(provider) || 0) + cost);
      }

      // By model
      if (metric.tags?.modelName) {
        const model = metric.tags.modelName;
        byModel.set(model, (byModel.get(model) || 0) + cost);
      }

      // By time of day (hour)
      const hour = metric.timestamp.getHours();
      byTimeOfDay.set(hour, (byTimeOfDay.get(hour) || 0) + cost);
    }

    return { byProvider, byModel, byTimeOfDay };
  }

  /**
   * Generate cost optimization recommendations
   */
  private generateRecommendations(
    totalCost: number,
    projectedCost: number,
    topDrivers: Array<{ name: string; cost: number; percentage: number }>,
    breakdown: CostInsights["breakdown"]
  ): string[] {
    const recommendations: string[] = [];

    // Check if projected cost exceeds threshold
    if (projectedCost > this.config.threshold) {
      const excess = projectedCost - this.config.threshold;
      recommendations.push(
        `Projected cost ($${projectedCost.toFixed(2)}) exceeds threshold by $${excess.toFixed(2)}. Consider cost optimization strategies.`
      );
    }

    // Check for high-cost drivers
    if (topDrivers.length > 0 && topDrivers[0].percentage > 50) {
      recommendations.push(
        `${topDrivers[0].name} accounts for ${topDrivers[0].percentage.toFixed(1)}% of total costs. Consider using more cost-effective alternatives for non-critical tasks.`
      );
    }

    // Check for expensive cost drivers (excluding the top driver already
    // reported above to avoid duplicate recommendations).
    const expensiveDrivers = topDrivers
      .slice(1)
      .filter((d) => d.percentage > 20);
    if (expensiveDrivers.length > 0) {
      recommendations.push(
        `Consider using smaller or more efficient models for simple tasks. Top cost drivers: ${expensiveDrivers.map((m) => m.name).join(", ")}`
      );
    }

    // Check time-of-day patterns
    const peakHours = this.findPeakHours(breakdown.byTimeOfDay);
    if (peakHours.length > 0) {
      recommendations.push(
        `Peak usage hours: ${peakHours.join(", ")}:00. Consider scheduling non-urgent tasks during off-peak hours.`
      );
    }

    // General recommendations
    if (totalCost > 0) {
      recommendations.push(
        "Implement caching strategies to reduce redundant API calls and lower costs."
      );
      recommendations.push(
        "Monitor token usage and optimize prompts to reduce input/output token counts."
      );
    }

    return recommendations;
  }

  /**
   * Find peak usage hours
   */
  private findPeakHours(byTimeOfDay: Map<number, number>): number[] {
    if (byTimeOfDay.size === 0) return [];

    const costs = Array.from(byTimeOfDay.values());
    const avgCost = costs.reduce((sum, c) => sum + c, 0) / costs.length;
    const threshold = avgCost * 1.5; // 50% above average

    return Array.from(byTimeOfDay.entries())
      .filter(([_, cost]) => cost > threshold)
      .map(([hour, _]) => hour)
      .sort((a, b) => a - b);
  }

  /**
   * Calculate cost efficiency score
   */
  calculateEfficiencyScore(
    totalCost: number,
    totalRequests: number,
    successRate: number
  ): number {
    if (totalRequests === 0) return 0;

    const costPerRequest = totalCost / totalRequests;
    const efficiency = successRate / (1 + costPerRequest);

    return Math.min(100, efficiency * 100);
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<CostConfig>): void {
    this.config = { ...this.config, ...config };
  }
}
