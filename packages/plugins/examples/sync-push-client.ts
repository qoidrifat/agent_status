/**
 * Example: Third-party auto-sync push client.
 *
 * ⚠️ IMPORTANT: Sync vs Persist
 *
 *   POST /api/sync is for REAL-TIME DISPLAY only.
 *   Data pushed via sync is BROADCAST to WebSocket clients (updating the dashboard
 *   instantly) but is NOT persisted to the database. On page reload, the data
 *   will be gone unless you also use the normal REST endpoints.
 *
 *   For persistent data, use the standard endpoints instead:
 *     - POST /api/providers  → persists provider
 *     - POST /api/models     → persists model
 *     - POST /api/ingest     → persists request metrics
 *     - PUT /api/config      → persists configuration
 *
 *   This script shows how ANY external service (monitoring, CI, custom tooling)
 *   can push data to the Claude Status dashboard in real-time via the HTTP sync endpoint.
 *
 * Usage:
 *   npx tsx examples/sync-push-client.ts
 */

const API_SYNC_URL = 'http://localhost:3001/api/sync';

/** Push provider status data. */
async function pushProviders() {
  const res = await fetch(API_SYNC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'providers',
      source: 'external-monitor',
      data: [
        {
          id: 'ext-openai',
          name: 'OpenAI (External)',
          status: 'healthy',
          responseTime: 320,
          uptime: 99.8,
          lastChecked: new Date().toISOString(),
          errorRate: 0.5,
        },
        {
          id: 'ext-anthropic',
          name: 'Anthropic (External)',
          status: 'degraded',
          responseTime: 1250,
          uptime: 97.2,
          lastChecked: new Date().toISOString(),
          errorRate: 2.1,
        },
      ],
    }),
  });
  console.log('pushProviders:', await res.json());
}

/** Push model performance data. */
async function pushModels() {
  const res = await fetch(API_SYNC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'models',
      source: 'ci-pipeline',
      data: [
        {
          id: 'ext-gpt-5',
          name: 'GPT-5',
          provider: 'ext-openai',
          requestCount: 1500,
          avgLatency: 480,
          successRate: 98.5,
          cost: 12.5,
        },
        {
          id: 'ext-claude-4',
          name: 'Claude Opus 4',
          provider: 'ext-anthropic',
          requestCount: 850,
          avgLatency: 920,
          successRate: 96.3,
          cost: 8.75,
        },
      ],
    }),
  });
  console.log('pushModels:', await res.json());
}

/** Push custom event data (e.g. from a deployment pipeline). */
async function pushCustomEvent() {
  const res = await fetch(API_SYNC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'events',
      source: 'github-actions',
      data: [
        {
          id: `deploy-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: 'deploy.completed',
          source: 'github-actions',
          message: 'Production deployment v2.4.1 completed successfully',
          metadata: {
            commit: 'a1b2c3d',
            environment: 'production',
            duration: '142s',
          },
        },
      ],
    }),
  });
  console.log('pushCustomEvent:', await res.json());
}

/** Push custom untyped data (for plugin-specific use). */
async function pushCustomData() {
  const res = await fetch(API_SYNC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'custom',
      source: 'my-plugin',
      data: {
        temperature: 42.5,
        memoryUsage: '68%',
        lastScan: new Date().toISOString(),
      },
    }),
  });
  console.log('pushCustomData:', await res.json());
}

/** Push latency data from an external APM tool. */
async function pushLatency() {
  const res = await fetch(API_SYNC_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'latency',
      source: 'datadog-webhook',
      data: {
        avgLatency: 340,
        p50: 280,
        p95: 720,
        p99: 1200,
        slowestRequests: [
          {
            timestamp: new Date().toISOString(),
            duration: 1850,
            provider: 'ext-openai',
            model: 'gpt-5',
          },
        ],
      },
    }),
  });
  console.log('pushLatency:', await res.json());
}

// Run all examples
async function main() {
  console.log('=== Auto-Sync Push Examples ===\n');
  await pushProviders();
  await pushModels();
  await pushCustomEvent();
  await pushLatency();
  await pushCustomData();
  console.log('\n=== Done ===');
}

main().catch(console.error);
