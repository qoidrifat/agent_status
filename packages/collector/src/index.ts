/**
 * @claude-status/collector
 * Claude Code data collector — pipes hook events into the storage layer
 * via the API ingestion endpoint.
 *
 * Usage:
 *   node dist/index.js              # starts the collector daemon
 *   node dist/index.js --install    # print Claude Code hook install script
 *   node dist/index.js --once       # record a single request and exit
 */

import { createStorage } from '@claude-status/storage';

const API_URL = process.env.CLAUDE_STATUS_API_URL || 'http://localhost:3001';
const INGEST_URL = `${API_URL}/api/ingest`;

interface RecordRequestInput {
  providerId: string;
  modelId: string;
  durationMs: number;
  tokensIn: number;
  tokensOut: number;
  cost: number;
  isError?: boolean;
  errorType?: string;
  errorMessage?: string;
}

/**
 * Record a request to the API ingestion endpoint.
 */
async function ingestRequest(data: RecordRequestInput): Promise<boolean> {
  try {
    const res = await fetch(INGEST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.text().catch(() => 'unknown');
      console.error(`[collector] ingest failed (${res.status}): ${err}`);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[collector] ingest error:`, err);
    return false;
  }
}

/**
 * Print Claude Code hook install script to stdout.
 */
function installHooks(): void {
  // Dynamic import for ESM compatibility
  import('@claude-status/integrations').then(({ hookManager }) => {
    const script = hookManager.getInstallScript();
    console.log('[collector] Claude Code hook install script:');
    console.log('');
    console.log(script);
    console.log('');
  }).catch((err) => {
    console.error('[collector] Failed to load integrations:', err.message);
    console.log('');
    console.log('Manual hook setup:');
    console.log(`  Claude Code hooks endpoint: ${API_URL}/api/hooks`);
    console.log(`  Install: ~/.claude/claude_status_hooks.sh`);
  });
}

/**
 * Direct storage ingestion (bypasses API).
 */
function ingestDirect(
  repo: ReturnType<typeof createStorage>['repository'],
  data: RecordRequestInput,
): void {
  repo.recordRequest({
    ts: Date.now(),
    providerId: data.providerId,
    modelId: data.modelId,
    durationMs: data.durationMs,
    tokensIn: data.tokensIn,
    tokensOut: data.tokensOut,
    cost: data.cost,
    isError: data.isError,
    errorType: data.errorType,
    errorMessage: data.errorMessage,
  });
  const shortModel = data.modelId.split('-').slice(-1)[0] || data.modelId;
  console.log(`[collector] ✓ recorded: ${data.providerId}/${shortModel} ${data.durationMs}ms ${data.tokensIn}+${data.tokensOut}t $${data.cost.toFixed(6)}`);
}

/**
 * Start the collector daemon.
 */
async function startDaemon(): Promise<void> {
  console.log('[collector] Starting Claude Status data collector...');
  console.log(`[collector] API endpoint: ${API_URL}`);
  console.log(`[collector] Ingest URL: ${INGEST_URL}`);
  console.log('');

  const storage = createStorage();
  const repo = storage.repository;

  console.log('[collector] Connected to local storage');
  console.log('[collector] Watching for Claude Code activity...');
  console.log('');

  // Heartbeat every 5 minutes
  const heartbeat = () => {
    repo.addLog('debug', 'Collector heartbeat', 'collector', { timestamp: new Date().toISOString() });
  };
  heartbeat();
  const heartbeatTimer = setInterval(heartbeat, 5 * 60 * 1000);

  const shutdown = () => {
    console.log('\n[collector] Shutting down...');
    clearInterval(heartbeatTimer);
    storage.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  console.log('[collector] ✓ Ready. Press Ctrl+C to stop.');
}

// ---- CLI entry point ----
const args = process.argv.slice(2);

if (args.includes('--install')) {
  installHooks();
} else if (args.includes('--once')) {
  const idx = args.indexOf('--once') + 1;
  const [providerId, modelId, durationMs, tokensIn, tokensOut, cost, isError] = args.slice(idx);
  if (!providerId || !modelId) {
    console.error('Usage: node index.js --once <providerId> <modelId> <durationMs> <tokensIn> <tokensOut> <cost> [isError]');
    process.exit(1);
  }
  const storage = createStorage();
  ingestDirect(storage.repository, {
    providerId,
    modelId,
    durationMs: parseInt(durationMs || '0', 10),
    tokensIn: parseInt(tokensIn || '0', 10),
    tokensOut: parseInt(tokensOut || '0', 10),
    cost: parseFloat(cost || '0'),
    isError: isError === 'true',
  });
  storage.close();
} else {
  startDaemon().catch((err) => {
    console.error('[collector] Fatal error:', err);
    process.exit(1);
  });
}
