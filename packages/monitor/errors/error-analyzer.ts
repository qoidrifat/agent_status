/**
 * Error Analyzer
 * Analyzes errors to identify patterns, root causes, and provide insights
 */

export interface ErrorPattern {
  id: string;
  pattern: string;
  frequency: number;
  firstSeen: Date;
  lastSeen: Date;
  affectedProviders: string[];
  affectedModels: string[];
  severity: "low" | "medium" | "high" | "critical";
  category: string;
  suggestedFix?: string;
}

export interface ErrorInsight {
  type: "pattern" | "spike" | "correlation" | "trend";
  severity: "info" | "warning" | "critical";
  title: string;
  description: string;
  affectedComponents: string[];
  recommendation: string;
  confidence: number; // 0-1
}

export interface ErrorAnalysis {
  timestamp: Date;
  totalErrors: number;
  errorRate: number;
  patterns: ErrorPattern[];
  insights: ErrorInsight[];
  topErrors: Array<{
    message: string;
    count: number;
    percentage: number;
  }>;
  timeDistribution: Map<number, number>; // hour -> count
  providerDistribution: Map<string, number>;
  modelDistribution: Map<string, number>;
}

export class ErrorAnalyzer {
  private errorHistory: Array<{
    timestamp: Date;
    message: string;
    type: string;
    provider: string;
    model: string;
    stack?: string;
  }> = [];

  private patterns: Map<string, ErrorPattern> = new Map();
  private readonly maxHistorySize = 10000;

  /**
   * Record an error for analysis
   */
  recordError(error: {
    timestamp: Date;
    message: string;
    type: string;
    provider: string;
    model: string;
    stack?: string;
  }): void {
    this.errorHistory.push(error);

    // Maintain history size
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory.shift();
    }

    // Update patterns
    this.updatePatterns(error);
  }

  /**
   * Analyze errors and generate insights
   */
  analyze(timeWindow?: number): ErrorAnalysis {
    const now = Date.now();
    const windowStart = timeWindow ? now - timeWindow : 0;

    // Filter errors within time window
    const relevantErrors = this.errorHistory.filter(
      (e) => e.timestamp.getTime() >= windowStart
    );

    const totalErrors = relevantErrors.length;
    const firstTs = this.errorHistory[0]?.timestamp.getTime();
    const timeSpan = timeWindow ?? (firstTs ? now - firstTs : 1);
    const errorRate = (totalErrors / (timeSpan || 1)) * 1000; // per second

    // Identify patterns
    const patterns = this.identifyPatterns(relevantErrors);

    // Generate insights
    const insights = this.generateInsights(relevantErrors, patterns);

    // Calculate distributions
    const topErrors = this.calculateTopErrors(relevantErrors);
    const timeDistribution = this.calculateTimeDistribution(relevantErrors);
    const providerDistribution = this.calculateProviderDistribution(relevantErrors);
    const modelDistribution = this.calculateModelDistribution(relevantErrors);

    return {
      timestamp: new Date(),
      totalErrors,
      errorRate,
      patterns: Array.from(patterns.values()),
      insights,
      topErrors,
      timeDistribution,
      providerDistribution,
      modelDistribution,
    };
  }

  /**
   * Update error patterns
   */
  private updatePatterns(error: {
    message: string;
    type: string;
    provider: string;
    model: string;
    timestamp: Date;
  }): void {
    const patternKey = this.extractPatternKey(error.message);
    const existing = this.patterns.get(patternKey);

    if (existing) {
      existing.frequency++;
      existing.lastSeen = error.timestamp;
      if (!existing.affectedProviders.includes(error.provider)) {
        existing.affectedProviders.push(error.provider);
      }
      if (!existing.affectedModels.includes(error.model)) {
        existing.affectedModels.push(error.model);
      }
    } else {
      this.patterns.set(patternKey, {
        id: patternKey,
        pattern: patternKey,
        frequency: 1,
        firstSeen: error.timestamp,
        lastSeen: error.timestamp,
        affectedProviders: [error.provider],
        affectedModels: [error.model],
        severity: this.determineSeverity(error.type),
        category: this.categorizeError(error.type, error.message),
        suggestedFix: this.suggestFix(error.type, error.message),
      });
    }
  }

  /**
   * Extract pattern key from error message
   */
  private extractPatternKey(message: string): string {
    // Remove specific values (numbers, IDs, timestamps)
    return message
      .replace(/\d+/g, "N")
      .replace(/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/gi, "UUID")
      .replace(/\b\d{4}-\d{2}-\d{2}\b/g, "DATE")
      .replace(/\b\d{2}:\d{2}:\d{2}\b/g, "TIME")
      .toLowerCase()
      .trim();
  }

  /**
   * Identify error patterns
   */
  private identifyPatterns(errors: typeof this.errorHistory): Map<string, ErrorPattern> {
    const patterns = new Map<string, ErrorPattern>();

    for (const error of errors) {
      const key = this.extractPatternKey(error.message);
      const existing = patterns.get(key);

      if (existing) {
        existing.frequency++;
        existing.lastSeen = error.timestamp;
      } else {
        patterns.set(key, {
          id: key,
          pattern: key,
          frequency: 1,
          firstSeen: error.timestamp,
          lastSeen: error.timestamp,
          affectedProviders: [error.provider],
          affectedModels: [error.model],
          severity: this.determineSeverity(error.type),
          category: this.categorizeError(error.type, error.message),
          suggestedFix: this.suggestFix(error.type, error.message),
        });
      }
    }

    return patterns;
  }

  /**
   * Generate insights from error analysis
   */
  private generateInsights(
    errors: typeof this.errorHistory,
    patterns: Map<string, ErrorPattern>
  ): ErrorInsight[] {
    const insights: ErrorInsight[] = [];

    // Check for error spikes
    const spikeInsight = this.detectErrorSpike(errors);
    if (spikeInsight) insights.push(spikeInsight);

    // Check for recurring patterns
    const patternInsights = this.analyzePatterns(patterns);
    insights.push(...patternInsights);

    // Check for provider-specific issues
    const providerInsights = this.analyzeProviderErrors(errors);
    insights.push(...providerInsights);

    // Check for model-specific issues
    const modelInsights = this.analyzeModelErrors(errors);
    insights.push(...modelInsights);

    return insights;
  }

  /**
   * Detect error spikes
   */
  private detectErrorSpike(errors: typeof this.errorHistory): ErrorInsight | null {
    if (errors.length < 10) return null;

    // Calculate error rate for last hour vs previous hour
    const now = Date.now();
    const lastHour = errors.filter((e) => now - e.timestamp.getTime() < 3600000);
    const previousHour = errors.filter(
      (e) =>
        now - e.timestamp.getTime() >= 3600000 &&
        now - e.timestamp.getTime() < 7200000
    );

    if (previousHour.length === 0) return null;

    const currentRate = lastHour.length;
    const previousRate = previousHour.length;
    const increase = ((currentRate - previousRate) / previousRate) * 100;

    if (increase > 50) {
      return {
        type: "spike",
        severity: increase > 200 ? "critical" : "warning",
        title: "Error Spike Detected",
        description: `Error rate increased by ${increase.toFixed(0)}% in the last hour`,
        affectedComponents: ["system"],
        recommendation:
          "Investigate recent changes or external factors that may be causing increased errors",
        confidence: 0.9,
      };
    }

    return null;
  }

  /**
   * Analyze error patterns
   */
  private analyzePatterns(patterns: Map<string, ErrorPattern>): ErrorInsight[] {
    const insights: ErrorInsight[] = [];

    for (const pattern of patterns.values()) {
      if (pattern.frequency > 10 && pattern.severity === "critical") {
        insights.push({
          type: "pattern",
          severity: "critical",
          title: `Recurring Critical Error Pattern`,
          description: `Pattern "${pattern.pattern}" occurred ${pattern.frequency} times`,
          affectedComponents: [...pattern.affectedProviders, ...pattern.affectedModels],
          recommendation: pattern.suggestedFix || "Investigate and fix the root cause",
          confidence: 0.85,
        });
      }
    }

    return insights;
  }

  /**
   * Analyze provider-specific errors
   */
  private analyzeProviderErrors(errors: typeof this.errorHistory): ErrorInsight[] {
    const insights: ErrorInsight[] = [];
    const providerErrors = new Map<string, number>();

    for (const error of errors) {
      providerErrors.set(error.provider, (providerErrors.get(error.provider) || 0) + 1);
    }

    for (const [provider, count] of providerErrors) {
      const percentage = (count / errors.length) * 100;
      if (percentage > 50) {
        insights.push({
          type: "correlation",
          severity: "warning",
          title: `High Error Rate for Provider`,
          description: `${provider} accounts for ${percentage.toFixed(0)}% of all errors`,
          affectedComponents: [provider],
          recommendation: `Check ${provider} status and consider failover strategies`,
          confidence: 0.8,
        });
      }
    }

    return insights;
  }

  /**
   * Analyze model-specific errors
   */
  private analyzeModelErrors(errors: typeof this.errorHistory): ErrorInsight[] {
    const insights: ErrorInsight[] = [];
    const modelErrors = new Map<string, number>();

    for (const error of errors) {
      modelErrors.set(error.model, (modelErrors.get(error.model) || 0) + 1);
    }

    for (const [model, count] of modelErrors) {
      const percentage = (count / errors.length) * 100;
      if (percentage > 40) {
        insights.push({
          type: "correlation",
          severity: "warning",
          title: `High Error Rate for Model`,
          description: `${model} accounts for ${percentage.toFixed(0)}% of all errors`,
          affectedComponents: [model],
          recommendation: `Review ${model} configuration and consider using alternative models`,
          confidence: 0.75,
        });
      }
    }

    return insights;
  }

  /**
   * Calculate top errors
   */
  private calculateTopErrors(
    errors: typeof this.errorHistory
  ): Array<{ message: string; count: number; percentage: number }> {
    const errorCounts = new Map<string, number>();

    for (const error of errors) {
      const key = this.extractPatternKey(error.message);
      errorCounts.set(key, (errorCounts.get(key) || 0) + 1);
    }

    return Array.from(errorCounts.entries())
      .map(([message, count]) => ({
        message,
        count,
        percentage: (count / errors.length) * 100,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  /**
   * Calculate time distribution
   */
  private calculateTimeDistribution(errors: typeof this.errorHistory): Map<number, number> {
    const distribution = new Map<number, number>();

    for (const error of errors) {
      const hour = error.timestamp.getHours();
      distribution.set(hour, (distribution.get(hour) || 0) + 1);
    }

    return distribution;
  }

  /**
   * Calculate provider distribution
   */
  private calculateProviderDistribution(
    errors: typeof this.errorHistory
  ): Map<string, number> {
    const distribution = new Map<string, number>();

    for (const error of errors) {
      distribution.set(error.provider, (distribution.get(error.provider) || 0) + 1);
    }

    return distribution;
  }

  /**
   * Calculate model distribution
   */
  private calculateModelDistribution(errors: typeof this.errorHistory): Map<string, number> {
    const distribution = new Map<string, number>();

    for (const error of errors) {
      distribution.set(error.model, (distribution.get(error.model) || 0) + 1);
    }

    return distribution;
  }

  /**
   * Determine error severity
   */
  private determineSeverity(type: string): "low" | "medium" | "high" | "critical" {
    const lowerType = type.toLowerCase();

    if (lowerType.includes("critical") || lowerType.includes("fatal")) {
      return "critical";
    }
    if (lowerType.includes("error")) {
      return "high";
    }
    if (lowerType.includes("warning")) {
      return "medium";
    }
    return "low";
  }

  /**
   * Categorize error
   */
  private categorizeError(type: string, message: string): string {
    const lower = `${type} ${message}`.toLowerCase();

    if (lower.includes("timeout") || lower.includes("timed out")) return "timeout";
    if (lower.includes("rate limit") || lower.includes("quota")) return "rate-limit";
    if (lower.includes("auth") || lower.includes("unauthorized")) return "authentication";
    if (lower.includes("network") || lower.includes("connection")) return "network";
    if (lower.includes("validation") || lower.includes("invalid")) return "validation";
    if (lower.includes("not found") || lower.includes("404")) return "not-found";
    if (lower.includes("server") || lower.includes("500")) return "server-error";

    return "unknown";
  }

  /**
   * Suggest fix for error
   */
  private suggestFix(type: string, message: string): string | undefined {
    const category = this.categorizeError(type, message);

    const fixes: Record<string, string> = {
      timeout: "Increase timeout values or optimize request payload size",
      "rate-limit": "Implement request throttling or upgrade API plan",
      authentication: "Verify API credentials and token expiration",
      network: "Check network connectivity and firewall settings",
      validation: "Review request parameters and data format",
      "not-found": "Verify resource exists and endpoint URL is correct",
      "server-error": "Contact provider support or check service status",
    };

    return fixes[category];
  }

  /**
   * Clear error history
   */
  clearHistory(): void {
    this.errorHistory = [];
    this.patterns.clear();
  }

  /**
   * Get error statistics
   */
  getStatistics(): {
    totalErrors: number;
    uniquePatterns: number;
    oldestError?: Date;
    newestError?: Date;
  } {
    return {
      totalErrors: this.errorHistory.length,
      uniquePatterns: this.patterns.size,
      oldestError: this.errorHistory[0]?.timestamp,
      newestError: this.errorHistory[this.errorHistory.length - 1]?.timestamp,
    };
  }
}
