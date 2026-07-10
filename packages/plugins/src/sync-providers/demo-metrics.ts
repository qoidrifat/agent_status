/**
 * DemoMetricsSyncProvider — pushes simulated tokens, latency, and errors data.
 *
 * Replace fetchTickData() with real API calls (e.g. Datadog APM, Grafana Loki).
 */

import { BaseSyncProvider } from './base-provider';

export class DemoTokensLatencyProvider extends BaseSyncProvider {
  id = 'demo-metrics';
  name = 'Demo Metrics Monitor';
  type = 'tokens' as const;
  source = 'demo-metrics';

  private tokens = {
    totalTokens: 142500,
    inputTokens: 82500,
    outputTokens: 60000,
    totalCost: 3.85,
    avgCostPerRequest: 0.0042,
    reqCount: 0,
  };

  protected async fetchSeedData() {
    return this.generateTokensData();
  }

  protected async fetchTickData() {
    // Simulate 5-20 new requests per tick
    const newReqs = Math.floor(Math.random() * 16) + 5;
    const inTokens = Math.floor(Math.random() * 8000) + 2000;
    const outTokens = Math.floor(Math.random() * 4000) + 500;
    this.tokens.totalTokens += inTokens + outTokens;
    this.tokens.inputTokens += inTokens;
    this.tokens.outputTokens += outTokens;
    this.tokens.reqCount += newReqs;
    this.tokens.totalCost += ((inTokens + outTokens) * 0.000002) + (Math.random() * 0.002);
    this.tokens.avgCostPerRequest = this.tokens.totalCost / this.tokens.reqCount;
    return this.generateTokensData();
  }

  private generateTokensData() {
    return {
      totalTokens: this.tokens.totalTokens,
      inputTokens: this.tokens.inputTokens,
      outputTokens: this.tokens.outputTokens,
      totalCost: Math.round(this.tokens.totalCost * 100000) / 100000,
      avgCostPerRequest: Math.round(this.tokens.avgCostPerRequest * 100000) / 100000,
      topModels: [
        { name: 'GPT-5', tokens: Math.round(this.tokens.totalTokens * 0.45), cost: Math.round(this.tokens.totalCost * 0.48 * 1000) / 1000, percentage: 45 },
        { name: 'Claude Opus 4', tokens: Math.round(this.tokens.totalTokens * 0.30), cost: Math.round(this.tokens.totalCost * 0.32 * 1000) / 1000, percentage: 30 },
        { name: 'Gemini Ultra', tokens: Math.round(this.tokens.totalTokens * 0.15), cost: Math.round(this.tokens.totalCost * 0.14 * 1000) / 1000, percentage: 15 },
        { name: 'Llama 4', tokens: Math.round(this.tokens.totalTokens * 0.10), cost: Math.round(this.tokens.totalCost * 0.06 * 1000) / 1000, percentage: 10 },
      ],
    };
  }
}

export class DemoLatencyProvider extends BaseSyncProvider {
  id = 'demo-latency';
  name = 'Demo Latency Monitor';
  type = 'latency' as const;
  source = 'demo-latency';

  private baseLatency = 320;

  protected async fetchSeedData() {
    return this.generateLatencyData();
  }

  protected async fetchTickData() {
    this.baseLatency += (Math.random() - 0.5) * 40;
    this.baseLatency = Math.max(100, Math.min(800, this.baseLatency));
    return this.generateLatencyData();
  }

  private generateLatencyData() {
    const b = this.baseLatency;
    return {
      avgLatency: Math.round(b),
      p50: Math.round(b * 0.85),
      p95: Math.round(b * 2.2),
      p99: Math.round(b * 3.8),
      slowestRequests: [
        {
          timestamp: new Date().toISOString(),
          duration: Math.round(b * 3.8),
          provider: 'demo-openai',
          model: 'gpt-5',
        },
        {
          timestamp: new Date(Date.now() - 60000).toISOString(),
          duration: Math.round(b * 3.2),
          provider: 'demo-anthropic',
          model: 'claude-opus-4',
        },
      ],
    };
  }
}

export class DemoErrorsProvider extends BaseSyncProvider {
  id = 'demo-errors';
  name = 'Demo Error Monitor';
  type = 'errors' as const;
  source = 'demo-errors';

  private errorCount = 12;

  protected async fetchSeedData() {
    return this.generateErrorsData();
  }

  protected async fetchTickData() {
    this.errorCount += Math.random() < 0.3 ? 1 : 0; // 30% chance of new error per tick
    return this.generateErrorsData();
  }

  private generateErrorsData() {
    const errors = [
      { message: 'Rate limit exceeded for demo-openai', count: Math.floor(this.errorCount * 0.4), lastOccurred: new Date().toISOString() },
      { message: 'Connection timeout: demo-anthropic', count: Math.floor(this.errorCount * 0.3), lastOccurred: new Date().toISOString() },
      { message: 'Invalid API key for demo-meta', count: Math.floor(this.errorCount * 0.2), lastOccurred: new Date(Date.now() - 120000).toISOString() },
    ];

    return {
      totalErrors: this.errorCount,
      errorRate: Math.round((this.errorCount / 1500) * 10000) / 100,
      topErrors: errors,
      recentErrors: [
        { message: errors[0].message, timestamp: new Date().toISOString(), severity: 'high' as const },
        { message: errors[1].message, timestamp: new Date(Date.now() - 30000).toISOString(), severity: 'medium' as const },
      ],
    };
  }
}
