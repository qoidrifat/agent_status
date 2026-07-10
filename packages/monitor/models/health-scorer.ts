/**
 * Health Scorer
 * Calculates comprehensive health scores for the monitoring system
 */

export interface HealthScore {
  overall: number; // 0-100
  components: {
    providers: number;
    models: number;
    storage: number;
    errors: number;
    latency: number;
    cost: number;
  };
  status: "healthy" | "degraded" | "critical";
  issues: Array<{
    component: string;
    severity: "low" | "medium" | "high" | "critical";
    description: string;
    impact: number; // 0-100
    recommendation: string;
  }>;
  timestamp: Date;
}

export interface HealthMetrics {
  providers: {
    totalProviders: number;
    healthyProviders: number;
    avgUptime: number;
    avgResponseTime: number;
  };
  models: {
    totalModels: number;
    activeModels: number;
    avgLatency: number;
    avgSuccessRate: number;
  };
  storage: {
    usedSpace: number;
    totalSpace: number;
    utilizationPercent: number;
    growthRate: number;
  };
  errors: {
    totalErrors: number;
    errorRate: number;
    criticalErrors: number;
    recentSpikes: number;
  };
  latency: {
    avgLatency: number;
    p95Latency: number;
    p99Latency: number;
    degradedModels: number;
  };
  cost: {
    totalCost: number;
    projectedCost: number;
    budgetUtilization: number;
    costTrend: "increasing" | "decreasing" | "stable";
  };
}

export class HealthScorer {
  private weights = {
    providers: 0.25,
    models: 0.20,
    storage: 0.10,
    errors: 0.25,
    latency: 0.15,
    cost: 0.05,
  };

  /**
   * Calculate comprehensive health score
   */
  calculateHealthScore(metrics: HealthMetrics): HealthScore {
    const components = {
      providers: this.scoreProviders(metrics.providers),
      models: this.scoreModels(metrics.models),
      storage: this.scoreStorage(metrics.storage),
      errors: this.scoreErrors(metrics.errors),
      latency: this.scoreLatency(metrics.latency),
      cost: this.scoreCost(metrics.cost),
    };

    // Calculate weighted overall score
    const overall =
      components.providers * this.weights.providers +
      components.models * this.weights.models +
      components.storage * this.weights.storage +
      components.errors * this.weights.errors +
      components.latency * this.weights.latency +
      components.cost * this.weights.cost;

    // Determine status
    let status: HealthScore["status"];
    if (overall >= 80) {
      status = "healthy";
    } else if (overall >= 50) {
      status = "degraded";
    } else {
      status = "critical";
    }

    // Identify issues
    const issues = this.identifyIssues(metrics, components);

    return {
      overall: Math.round(overall),
      components,
      status,
      issues,
      timestamp: new Date(),
    };
  }

  /**
   * Score provider health
   */
  private scoreProviders(metrics: HealthMetrics["providers"]): number {
    let score = 100;

    // Provider availability
    const availabilityRate =
      metrics.totalProviders > 0
        ? metrics.healthyProviders / metrics.totalProviders
        : 1;
    if (availabilityRate < 1) {
      score -= (1 - availabilityRate) * 50;
    }

    // Uptime
    if (metrics.avgUptime < 99) {
      score -= (99 - metrics.avgUptime) * 2;
    }

    // Response time
    if (metrics.avgResponseTime > 1000) {
      score -= Math.min(30, (metrics.avgResponseTime / 1000) * 5);
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Score model health
   */
  private scoreModels(metrics: HealthMetrics["models"]): number {
    let score = 100;

    // Model availability
    const availabilityRate =
      metrics.totalModels > 0
        ? metrics.activeModels / metrics.totalModels
        : 1;
    if (availabilityRate < 1) {
      score -= (1 - availabilityRate) * 40;
    }

    // Success rate
    if (metrics.avgSuccessRate < 1) {
      score -= (1 - metrics.avgSuccessRate) * 50;
    }

    // Latency
    if (metrics.avgLatency > 2000) {
      score -= Math.min(20, (metrics.avgLatency / 2000) * 10);
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Score storage health
   */
  private scoreStorage(metrics: HealthMetrics["storage"]): number {
    let score = 100;

    // Utilization
    if (metrics.utilizationPercent > 90) {
      score -= 40;
    } else if (metrics.utilizationPercent > 80) {
      score -= 20;
    } else if (metrics.utilizationPercent > 70) {
      score -= 10;
    }

    // Growth rate
    if (metrics.growthRate > 10) {
      // More than 10% growth
      score -= Math.min(20, metrics.growthRate);
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Score error health
   */
  private scoreErrors(metrics: HealthMetrics["errors"]): number {
    let score = 100;

    // Error rate
    if (metrics.errorRate > 0.01) {
      score -= Math.min(50, metrics.errorRate * 1000);
    }

    // Critical errors
    if (metrics.criticalErrors > 0) {
      score -= Math.min(30, metrics.criticalErrors * 5);
    }

    // Recent spikes
    if (metrics.recentSpikes > 0) {
      score -= Math.min(20, metrics.recentSpikes * 10);
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Score latency health
   */
  private scoreLatency(metrics: HealthMetrics["latency"]): number {
    let score = 100;

    // Average latency
    if (metrics.avgLatency > 2000) {
      score -= Math.min(40, (metrics.avgLatency / 2000) * 20);
    }

    // P95 latency
    if (metrics.p95Latency > 5000) {
      score -= Math.min(30, (metrics.p95Latency / 5000) * 15);
    }

    // Degraded models
    if (metrics.degradedModels > 0) {
      score -= Math.min(30, metrics.degradedModels * 10);
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Score cost health
   */
  private scoreCost(metrics: HealthMetrics["cost"]): number {
    let score = 100;

    // Budget utilization
    if (metrics.budgetUtilization > 100) {
      score -= 50;
    } else if (metrics.budgetUtilization > 90) {
      score -= 30;
    } else if (metrics.budgetUtilization > 80) {
      score -= 15;
    }

    // Cost trend
    if (metrics.costTrend === "increasing") {
      score -= 10;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Identify health issues
   */
  private identifyIssues(
    metrics: HealthMetrics,
    scores: HealthScore["components"]
  ): HealthScore["issues"] {
    const issues: HealthScore["issues"] = [];

    // Provider issues
    if (scores.providers < 80) {
      const unhealthyCount = metrics.providers.totalProviders - metrics.providers.healthyProviders;
      if (unhealthyCount > 0) {
        issues.push({
          component: "providers",
          severity: unhealthyCount > 1 ? "critical" : "high",
          description: `${unhealthyCount} provider(s) are unhealthy`,
          impact: (unhealthyCount / metrics.providers.totalProviders) * 100,
          recommendation: "Check provider status and implement failover strategies",
        });
      }

      if (metrics.providers.avgUptime < 99) {
        issues.push({
          component: "providers",
          severity: metrics.providers.avgUptime < 95 ? "high" : "medium",
          description: `Average uptime is ${metrics.providers.avgUptime.toFixed(1)}%`,
          impact: (99 - metrics.providers.avgUptime) * 5,
          recommendation: "Investigate provider reliability and consider redundancy",
        });
      }
    }

    // Model issues
    if (scores.models < 80) {
      if (metrics.models.avgSuccessRate < 0.95) {
        issues.push({
          component: "models",
          severity: metrics.models.avgSuccessRate < 0.9 ? "critical" : "high",
          description: `Model success rate is ${(metrics.models.avgSuccessRate * 100).toFixed(1)}%`,
          impact: (1 - metrics.models.avgSuccessRate) * 100,
          recommendation: "Review model configurations and error logs",
        });
      }
    }

    // Storage issues
    if (scores.storage < 80) {
      if (metrics.storage.utilizationPercent > 80) {
        issues.push({
          component: "storage",
          severity: metrics.storage.utilizationPercent > 90 ? "critical" : "high",
          description: `Storage utilization is ${metrics.storage.utilizationPercent.toFixed(1)}%`,
          impact: metrics.storage.utilizationPercent - 50,
          recommendation: "Clean up old data or increase storage capacity",
        });
      }
    }

    // Error issues
    if (scores.errors < 80) {
      if (metrics.errors.errorRate > 0.05) {
        issues.push({
          component: "errors",
          severity: "critical",
          description: `Error rate is ${(metrics.errors.errorRate * 100).toFixed(2)}%`,
          impact: metrics.errors.errorRate * 100,
          recommendation: "Investigate error causes and implement fixes",
        });
      }

      if (metrics.errors.criticalErrors > 0) {
        issues.push({
          component: "errors",
          severity: "critical",
          description: `${metrics.errors.criticalErrors} critical error(s) detected`,
          impact: Math.min(100, metrics.errors.criticalErrors * 20),
          recommendation: "Address critical errors immediately",
        });
      }
    }

    // Latency issues
    if (scores.latency < 80) {
      if (metrics.latency.avgLatency > 3000) {
        issues.push({
          component: "latency",
          severity: metrics.latency.avgLatency > 5000 ? "high" : "medium",
          description: `Average latency is ${metrics.latency.avgLatency.toFixed(0)}ms`,
          impact: Math.min(100, (metrics.latency.avgLatency / 5000) * 50),
          recommendation: "Optimize requests or use faster models",
        });
      }

      if (metrics.latency.degradedModels > 0) {
        issues.push({
          component: "latency",
          severity: "medium",
          description: `${metrics.latency.degradedModels} model(s) have degraded performance`,
          impact: metrics.latency.degradedModels * 15,
          recommendation: "Review model performance and consider alternatives",
        });
      }
    }

    // Cost issues
    if (scores.cost < 80) {
      if (metrics.cost.budgetUtilization > 90) {
        issues.push({
          component: "cost",
          severity: metrics.cost.budgetUtilization > 100 ? "critical" : "high",
          description: `Budget utilization is ${metrics.cost.budgetUtilization.toFixed(1)}%`,
          impact: Math.min(100, metrics.cost.budgetUtilization - 50),
          recommendation: "Review cost optimization strategies",
        });
      }
    }

    // Sort by impact (descending)
    return issues.sort((a, b) => b.impact - a.impact);
  }

  /**
   * Update scoring weights
   */
  updateWeights(weights: Partial<typeof this.weights>): void {
    this.weights = { ...this.weights, ...weights };

    // Normalize weights to sum to 1
    const sum = Object.values(this.weights).reduce((a, b) => a + b, 0);
    for (const key in this.weights) {
      this.weights[key as keyof typeof this.weights] /= sum;
    }
  }

  /**
   * Get current weights
   */
  getWeights(): typeof this.weights {
    return { ...this.weights };
  }

  /**
   * Generate health report
   */
  generateReport(score: HealthScore): string {
    let report = `Health Score Report\n`;
    report += `===================\n\n`;
    report += `Overall Score: ${score.overall}/100 (${score.status.toUpperCase()})\n`;
    report += `Timestamp: ${score.timestamp.toISOString()}\n\n`;

    report += `Component Scores:\n`;
    report += `  Providers: ${score.components.providers}/100\n`;
    report += `  Models: ${score.components.models}/100\n`;
    report += `  Storage: ${score.components.storage}/100\n`;
    report += `  Errors: ${score.components.errors}/100\n`;
    report += `  Latency: ${score.components.latency}/100\n`;
    report += `  Cost: ${score.components.cost}/100\n\n`;

    if (score.issues.length > 0) {
      report += `Issues (${score.issues.length}):\n`;
      for (const issue of score.issues) {
        report += `  [${issue.severity.toUpperCase()}] ${issue.component}: ${issue.description}\n`;
        report += `    Impact: ${issue.impact.toFixed(0)}%\n`;
        report += `    Recommendation: ${issue.recommendation}\n\n`;
      }
    } else {
      report += `No issues detected. System is healthy.\n`;
    }

    return report;
  }
}
