/**
 * Demo: Run all built-in SyncProviders against a live API.
 *
 * This script registers DemoHealthProvider, DemoProvidersSyncProvider,
 * DemoTokensLatencyProvider, DemoLatencyProvider, and DemoErrorsProvider
 * with the AutoSyncManager, which calls POST /api/sync every 10 seconds.
 *
 * Usage:
 *   npx tsx examples/run-demo-sync-providers.ts
 *
 * The dashboard must be open (localhost:3001) to see real-time updates.
 */

import { AutoSyncManager } from '../src/auto-sync/manager';
import { DemoHealthProvider } from '../src/sync-providers/demo-health';
import { DemoProvidersSyncProvider } from '../src/sync-providers/demo-providers';
import { DemoTokensLatencyProvider, DemoLatencyProvider, DemoErrorsProvider } from '../src/sync-providers/demo-metrics';

const API_URL = 'http://localhost:3001/api/sync';

async function main() {
  console.log('=== Demo Sync Providers ===\n');

  // Create the manager
  const manager = new AutoSyncManager({ tickInterval: 10_000 });

  // Register an HTTP handler that posts to the API
  manager.onSync(async (payload) => {
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: payload.type,
          data: payload.data,
          source: payload.source ?? 'demo',
        }),
      });
      const result = await res.json() as { ok: boolean; error?: string };
      if (result.ok) {
        console.log(`  ✓ ${payload.type} pushed`);
      } else {
        console.warn(`  ✗ ${payload.type} failed:`, result.error);
      }
    } catch (err) {
      console.error(`  ✗ ${payload.type} error:`, err);
    }
  });

  // Register demo providers
  await manager.register(new DemoHealthProvider());
  await manager.register(new DemoProvidersSyncProvider());
  await manager.register(new DemoTokensLatencyProvider());
  await manager.register(new DemoLatencyProvider());
  await manager.register(new DemoErrorsProvider());

  // Start the tick loop
  manager.start();

  console.log('\n✓ 5 demo providers registered and running');
  console.log('  Pushing data to', API_URL);
  console.log('  Tick interval: 10s');
  console.log('  Press Ctrl+C to stop.\n');

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\nShutting down...');
    try {
      await manager.destroy();
    } catch (err) {
      console.error('Error during shutdown:', err);
    }
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\nShutting down...');
    try {
      await manager.destroy();
    } catch (err) {
      console.error('Error during shutdown:', err);
    }
    process.exit(0);
  });
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
