/**
 * @agent-status/collector
 * Claude Code data collector — pipes hook events into the storage layer
 * via the API ingestion endpoint.
 *
 * Usage:
 *   node dist/index.js              # starts the collector daemon
 *   node dist/index.js --install    # print Claude Code hook install script
 *   node dist/index.js --once       # record a single request and exit
 */

import { createStorage, purgeSeedData } from '@agent-status/storage';
import { startTranscriptWatcher, defaultProjectsDir } from './transcript-watcher.js';
import { startProviderProber } from './provider-prober.js';
import { startModelSyncer } from './model-syncer.js';

const API_URL = process.env.AGENT_STATUS_API_URL || 'http://localhost:3001';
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
  import('@agent-status/integrations').then(({ hookManager }) => {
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
    console.log(`  Install: ~/.claude/agent_status_hooks.sh`);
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
async function startDaemon(backfill: boolean): Promise<void> {
  console.log('[collector] Starting Agent Status data collector...');
  console.log(`[collector] API endpoint: ${API_URL}`);
  console.log(`[collector] Ingest URL: ${INGEST_URL}`);
  console.log('');

  const storage = createStorage();
  const repo = storage.repository;

  const projectsDir = process.env.AGENT_STATUS_PROJECTS_DIR || defaultProjectsDir();
  const providerName = process.env.AGENT_STATUS_PROVIDER_NAME || 'Claude Code';
  const providerType = process.env.AGENT_STATUS_PROVIDER_TYPE || 'anthropic';
  const pollMs = Number(process.env.AGENT_STATUS_POLL_MS) || 3000;

  console.log('[collector] Connected to local storage');
  console.log(`[collector] Watching transcripts: ${projectsDir}`);
  console.log(`[collector] Attributing to provider: "${providerName}" (${providerType})`);
  console.log(`[collector] Poll interval: ${pollMs}ms${backfill ? '  [BACKFILL enabled]' : ''}`);
  console.log('');

  const stopWatcher = startTranscriptWatcher({
    projectsDir,
    apiUrl: API_URL,
    providerName,
    providerType,
    pollMs,
    backfill,
    onIngest: ({ model, tokensIn, tokensOut, durationMs, cost }) => {
      const shortModel = model.split('-').slice(-2).join('-') || model;
      console.log(
        `[collector] ✓ ${shortModel} ${durationMs}ms ${tokensIn}+${tokensOut}t $${cost.toFixed(6)}`
      );
    },
    onError: (msg) => console.error(`[collector] ${msg}`),
  });

  // Provider prober: ping each provider's api_url so uptime/latency/status stay
  // live even for providers with no traffic yet.
  const healthIntervalMs = Number(process.env.AGENT_STATUS_HEALTH_MS) || 30_000;
  console.log(`[collector] Probing provider health every ${healthIntervalMs}ms`);
  const stopProber = startProviderProber({
    apiUrl: API_URL,
    db: storage.db,
    intervalMs: healthIntervalMs,
    onProbe: ({ name, ok, latencyMs, statusCode, statusClass }) => {
      const emoji =
        statusClass === 'serving' ? '✅' :
        statusClass === 'auth' ? '🔑' :
        statusClass === 'broken' ? '⚠️' :
        '❌';
      const state = ok
        ? `up ${latencyMs}ms (HTTP ${statusCode}) [${statusClass}]`
        : 'DOWN';
      console.log(`[collector] ${emoji} ${name}: ${state}`);
    },
    onError: (msg) => console.error(`[collector] ${msg}`),
  });

  // Model syncer: auto-discover models from provider APIs every hour.
  const modelSyncIntervalMs = Number(process.env.AGENT_STATUS_MODEL_SYNC_MS) || 3_600_000;
  const stopModelSyncer = startModelSyncer(storage.db, repo, {
    intervalMs: modelSyncIntervalMs,
    onLog: (msg) => console.log(msg),
  });
  console.log(`[collector] Model sync every ${(modelSyncIntervalMs / 60000).toFixed(0)}min`);

  // Heartbeat every 5 minutes (liveness marker in the logs table).
  const heartbeat = () => {
    repo.addLog('debug', 'Collector heartbeat', 'collector', { timestamp: new Date().toISOString() });
  };
  heartbeat();
  const heartbeatTimer = setInterval(heartbeat, 5 * 60 * 1000);

  const shutdown = () => {
    console.log('\n[collector] Shutting down...');
    stopWatcher();
    stopProber();
    stopModelSyncer();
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
} else if (args.includes('--purge-seed')) {
  // Remove demo/seed providers and their data from an existing database.
  const storage = createStorage();
  const removed = purgeSeedData(storage.db);
  storage.close();
  console.log(`[collector] ✓ Purged ${removed} seed provider(s) and their demo data.`);
  console.log('[collector]   Real providers (e.g. AgentRouter) were left untouched.');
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
  const backfill = args.includes('--backfill');
  startDaemon(backfill).catch((err) => {
    console.error('[collector] Fatal error:', err);
    process.exit(1);
  });
}
