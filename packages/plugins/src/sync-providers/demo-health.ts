/**
 * DemoHealthProvider — pushes simulated health scores to the dashboard.
 *
 * This is a reference implementation showing how to build a SyncProvider
 * that generates realistic health metrics. Replace fetchTickData() with
 * real API calls (e.g. Datadog, Grafana, AWS CloudWatch).
 */

import { BaseSyncProvider } from './base-provider';

export class DemoHealthProvider extends BaseSyncProvider {
  id = 'demo-health';
  name = 'Demo Health Monitor';
  type = 'health' as const;
  source = 'demo-health';

  private lastOverall = 95;

  protected async fetchSeedData() {
    return this.generateHealthData();
  }

  protected async fetchTickData() {
    // Slight random walk to simulate real fluctuations
    this.lastOverall += (Math.random() - 0.5) * 4;
    this.lastOverall = Math.max(60, Math.min(100, this.lastOverall));
    return this.generateHealthData();
  }

  private generateHealthData() {
    const o = this.lastOverall;
    return {
      overall: Math.round(o * 100) / 100,
      providers: Math.round(Math.min(100, o + Math.random() * 10 - 5) * 100) / 100,
      models: Math.round(Math.min(100, o + Math.random() * 8 - 4) * 100) / 100,
      storage: Math.round(Math.min(100, 50 + Math.random() * 40) * 100) / 100,
      errors: Math.round(Math.min(100, 85 + Math.random() * 15) * 100) / 100,
      latency: Math.round(Math.min(100, o + Math.random() * 12 - 6) * 100) / 100,
      timestamp: new Date().toISOString(),
    };
  }
}
