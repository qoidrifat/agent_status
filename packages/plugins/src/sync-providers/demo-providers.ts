/**
 * DemoProvidersSyncProvider — pushes simulated AI provider status.
 *
 * Replace fetchTickData() with real API health-check calls.
 */

import { BaseSyncProvider } from './base-provider';

interface ProviderEntry {
  id: string;
  name: string;
  status: 'healthy' | 'degraded' | 'down';
  responseTime: number;
  uptime: number;
  lastChecked: string;
  errorRate: number;
}

const BASE_PROVIDERS: ProviderEntry[] = [
  { id: 'demo-openai', name: 'OpenAI', status: 'healthy', responseTime: 340, uptime: 99.8, lastChecked: '', errorRate: 0.3 },
  { id: 'demo-anthropic', name: 'Anthropic', status: 'healthy', responseTime: 520, uptime: 99.5, lastChecked: '', errorRate: 0.6 },
  { id: 'demo-google', name: 'Google AI', status: 'healthy', responseTime: 410, uptime: 99.7, lastChecked: '', errorRate: 0.4 },
  { id: 'demo-meta', name: 'Meta Llama', status: 'degraded', responseTime: 890, uptime: 97.2, lastChecked: '', errorRate: 2.1 },
  { id: 'demo-cohere', name: 'Cohere', status: 'healthy', responseTime: 290, uptime: 99.9, lastChecked: '', errorRate: 0.1 },
];

export class DemoProvidersSyncProvider extends BaseSyncProvider {
  id = 'demo-providers';
  name = 'Demo Provider Monitor';
  type = 'providers' as const;
  source = 'demo-providers';

  private providers = BASE_PROVIDERS.map((p) => ({ ...p }));

  protected async fetchSeedData() {
    return this.tickProviders();
  }

  protected async fetchTickData() {
    return this.tickProviders();
  }

  private tickProviders() {
    const now = new Date().toISOString();
    return this.providers.map((p) => {
      // Random walk response time
      const delta = Math.round((Math.random() - 0.5) * 80);
      p.responseTime = Math.max(50, p.responseTime + delta);
      // Slight uptime drift
      p.uptime = Math.round(Math.min(100, Math.max(95, p.uptime + (Math.random() - 0.5) * 0.4)) * 10) / 10;
      // Random status flip (rare)
      if (Math.random() < 0.05) {
        p.status = p.status === 'healthy' ? 'degraded' : 'healthy';
      }
      p.errorRate = Math.round(Math.max(0, p.errorRate + (Math.random() - 0.5) * 0.6) * 100) / 100;
      p.lastChecked = now;
      return { ...p };
    });
  }
}
