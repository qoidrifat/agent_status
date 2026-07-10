/**
 * Provider Collector
 * Collects metrics from API providers
 */

import { BaseCollector, MetricData, CollectorConfig } from "./base-collector";

export interface ProviderMetrics {
  providerId: string;
  providerName: string;
  status: "healthy" | "degraded" | "down";
  responseTime: number;
  uptime: number;
  errorRate: number;
  requestCount: number;
  successCount: number;
  failureCount: number;
  lastChecked: Date;
}

export class ProviderCollector extends BaseCollector {
  private providers: Map<string, ProviderMetrics> = new Map();

  constructor(config: CollectorConfig) {
    super(config);
  }

  getName(): string {
    return "ProviderCollector";
  }

  async collect(): Promise<MetricData[]> {
    const metrics: MetricData[] = [];
    const timestamp = new Date();

    // Collect metrics from all registered providers
    for (const [providerId, providerMetrics] of this.providers) {
      metrics.push({
        timestamp,
        type: "provider.status",
        value: providerMetrics.status,
        tags: {
          providerId,
          providerName: providerMetrics.providerName,
        },
        metadata: {
          responseTime: providerMetrics.responseTime,
          uptime: providerMetrics.uptime,
          errorRate: providerMetrics.errorRate,
        },
      });

      metrics.push({
        timestamp,
        type: "provider.response_time",
        value: providerMetrics.responseTime,
        tags: {
          providerId,
          providerName: providerMetrics.providerName,
        },
      });

      metrics.push({
        timestamp,
        type: "provider.uptime",
        value: providerMetrics.uptime,
        tags: {
          providerId,
          providerName: providerMetrics.providerName,
        },
      });

      metrics.push({
        timestamp,
        type: "provider.error_rate",
        value: providerMetrics.errorRate,
        tags: {
          providerId,
          providerName: providerMetrics.providerName,
        },
      });

      metrics.push({
        timestamp,
        type: "provider.request_count",
        value: providerMetrics.requestCount,
        tags: {
          providerId,
          providerName: providerMetrics.providerName,
        },
      });
    }

    return metrics;
  }

  /**
   * Register a provider for monitoring
   */
  registerProvider(providerId: string, providerName: string): void {
    this.providers.set(providerId, {
      providerId,
      providerName,
      status: "healthy",
      responseTime: 0,
      uptime: 100,
      errorRate: 0,
      requestCount: 0,
      successCount: 0,
      failureCount: 0,
      lastChecked: new Date(),
    });
  }

  /**
   * Update provider metrics
   */
  updateProviderMetrics(providerId: string, metrics: Partial<ProviderMetrics>): void {
    const existing = this.providers.get(providerId);
    if (existing) {
      this.providers.set(providerId, {
        ...existing,
        ...metrics,
        lastChecked: new Date(),
      });
    }
  }

  /**
   * Record a provider request
   */
  recordRequest(providerId: string, success: boolean, responseTime: number): void {
    const provider = this.providers.get(providerId);
    if (!provider) return;

    provider.requestCount++;
    if (success) {
      provider.successCount++;
    } else {
      provider.failureCount++;
    }

    // Update error rate
    provider.errorRate = provider.failureCount / provider.requestCount;

    // Update response time (moving average)
    provider.responseTime =
      (provider.responseTime * (provider.requestCount - 1) + responseTime) /
      provider.requestCount;

    // Update uptime (approximated by request success rate; no true
    // time-availability signal is collected).
    provider.uptime = (provider.successCount / provider.requestCount) * 100;

    // Update status based on metrics
    if (provider.uptime < 50) {
      provider.status = "down";
    } else if (provider.uptime < 90 || provider.errorRate > 0.1) {
      provider.status = "degraded";
    } else {
      provider.status = "healthy";
    }

    this.providers.set(providerId, provider);
  }

  /**
   * Get provider metrics
   */
  getProviderMetrics(providerId: string): ProviderMetrics | undefined {
    return this.providers.get(providerId);
  }

  /**
   * Get all provider metrics
   */
  getAllProviderMetrics(): ProviderMetrics[] {
    return Array.from(this.providers.values());
  }

  /**
   * Remove a provider
   */
  removeProvider(providerId: string): void {
    this.providers.delete(providerId);
  }

  /**
   * Clear all providers
   */
  clearProviders(): void {
    this.providers.clear();
  }
}
