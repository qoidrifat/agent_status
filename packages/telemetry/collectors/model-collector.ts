/**
 * Model Collector
 * Collects metrics from AI models
 */

import { BaseCollector, MetricData, CollectorConfig } from "./base-collector";

export interface ModelMetrics {
  modelId: string;
  modelName: string;
  provider: string;
  requestCount: number;
  successCount: number;
  failureCount: number;
  totalLatency: number;
  avgLatency: number;
  minLatency: number;
  maxLatency: number;
  p50Latency: number;
  p95Latency: number;
  p99Latency: number;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
  errorRate: number;
  lastUsed: Date;
}

export class ModelCollector extends BaseCollector {
  private models: Map<string, ModelMetrics> = new Map();
  private latencyHistory: Map<string, number[]> = new Map();

  constructor(config: CollectorConfig) {
    super(config);
  }

  getName(): string {
    return "ModelCollector";
  }

  async collect(): Promise<MetricData[]> {
    const metrics: MetricData[] = [];
    const timestamp = new Date();

    for (const [modelId, modelMetrics] of this.models) {
      // Status metrics
      metrics.push({
        timestamp,
        type: "model.request_count",
        value: modelMetrics.requestCount,
        tags: {
          modelId,
          modelName: modelMetrics.modelName,
          provider: modelMetrics.provider,
        },
      });

      metrics.push({
        timestamp,
        type: "model.avg_latency",
        value: modelMetrics.avgLatency,
        tags: {
          modelId,
          modelName: modelMetrics.modelName,
          provider: modelMetrics.provider,
        },
      });

      metrics.push({
        timestamp,
        type: "model.error_rate",
        value: modelMetrics.errorRate,
        tags: {
          modelId,
          modelName: modelMetrics.modelName,
          provider: modelMetrics.provider,
        },
      });

      // Token metrics
      metrics.push({
        timestamp,
        type: "model.total_tokens",
        value: modelMetrics.totalTokens,
        tags: {
          modelId,
          modelName: modelMetrics.modelName,
          provider: modelMetrics.provider,
        },
      });

      metrics.push({
        timestamp,
        type: "model.cost",
        value: modelMetrics.totalCost,
        tags: {
          modelId,
          modelName: modelMetrics.modelName,
          provider: modelMetrics.provider,
        },
      });

      // Latency percentiles
      metrics.push({
        timestamp,
        type: "model.latency_percentiles",
        value: {
          p50: modelMetrics.p50Latency,
          p95: modelMetrics.p95Latency,
          p99: modelMetrics.p99Latency,
          min: modelMetrics.minLatency,
          max: modelMetrics.maxLatency,
        },
        tags: {
          modelId,
          modelName: modelMetrics.modelName,
          provider: modelMetrics.provider,
        },
      });
    }

    return metrics;
  }

  /**
   * Register a model for monitoring
   */
  registerModel(modelId: string, modelName: string, provider: string): void {
    this.models.set(modelId, {
      modelId,
      modelName,
      provider,
      requestCount: 0,
      successCount: 0,
      failureCount: 0,
      totalLatency: 0,
      avgLatency: 0,
      minLatency: Infinity,
      maxLatency: 0,
      p50Latency: 0,
      p95Latency: 0,
      p99Latency: 0,
      totalTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalCost: 0,
      errorRate: 0,
      lastUsed: new Date(),
    });
    this.latencyHistory.set(modelId, []);
  }

  /**
   * Record a model request
   */
  recordRequest(
    modelId: string,
    success: boolean,
    latency: number,
    inputTokens: number,
    outputTokens: number,
    cost: number
  ): void {
    const model = this.models.get(modelId);
    if (!model) return;

    model.requestCount++;
    if (success) {
      model.successCount++;
    } else {
      model.failureCount++;
    }

    // Update latency metrics
    model.totalLatency += latency;
    model.avgLatency = model.totalLatency / model.requestCount;
    model.minLatency = Math.min(model.minLatency, latency);
    model.maxLatency = Math.max(model.maxLatency, latency);

    // Update latency history for percentile calculation
    const history = this.latencyHistory.get(modelId) || [];
    history.push(latency);
    // Keep only last 1000 requests
    if (history.length > 1000) {
      history.shift();
    }
    this.latencyHistory.set(modelId, history);

    // Calculate percentiles
    const sorted = [...history].sort((a, b) => a - b);
    model.p50Latency = this.getPercentile(sorted, 50);
    model.p95Latency = this.getPercentile(sorted, 95);
    model.p99Latency = this.getPercentile(sorted, 99);

    // Update token metrics
    model.inputTokens += inputTokens;
    model.outputTokens += outputTokens;
    model.totalTokens += inputTokens + outputTokens;
    model.totalCost += cost;

    // Update error rate
    model.errorRate = model.failureCount / model.requestCount;

    model.lastUsed = new Date();
    this.models.set(modelId, model);
  }

  /**
   * Calculate percentile from sorted array
   */
  private getPercentile(sorted: number[], percentile: number): number {
    if (sorted.length === 0) return 0;
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  /**
   * Get model metrics
   */
  getModelMetrics(modelId: string): ModelMetrics | undefined {
    return this.models.get(modelId);
  }

  /**
   * Get all model metrics
   */
  getAllModelMetrics(): ModelMetrics[] {
    return Array.from(this.models.values());
  }

  /**
   * Remove a model
   */
  removeModel(modelId: string): void {
    this.models.delete(modelId);
    this.latencyHistory.delete(modelId);
  }

  /**
   * Clear all models
   */
  clearModels(): void {
    this.models.clear();
    this.latencyHistory.clear();
  }
}
