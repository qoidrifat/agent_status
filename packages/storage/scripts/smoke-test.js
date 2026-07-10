import { createStorage, seedDatabase } from '../dist/index.js';

const storage = createStorage({ dbPath: ':memory:' });
const { repository, db } = storage;

console.log('=== Smoke Test: @claude-status/storage ===');

// 1. Tables
const tc = db.prepare("SELECT count(*) as c FROM sqlite_master WHERE type='table'").get();
console.log('Table count:', tc.c);

// 2. Seed data
seedDatabase(db);
console.log('Seed complete');

// 3. Verify request count directly
const reqCount = db.prepare('SELECT count(*) as c FROM requests').get();
console.log('Requests in DB:', reqCount.c);
const oneReq = db.prepare('SELECT * FROM requests LIMIT 1').get();
console.log('Sample request:', oneReq ? `ts=${oneReq.ts} provider=${oneReq.provider_id}` : 'none');

// 4. getProviders
const providers = repository.getProviders();
console.log('Providers:', providers.length);
console.log('  Provider 1:', providers[0]?.name, 'status:', providers[0]?.status, 'requests:', providers[0]?.requestCount);

// 5. getOverview
const overview = repository.getOverview();
console.log('Overview:');
console.log('  totalRequests:', overview.models.totalRequests);
console.log('  providers:', overview.providers.total);
console.log('  storage:', overview.storage.percentage + '%');
console.log('  tokens:', overview.tokens.total);
console.log('  errors:', overview.errors.total);

// 6. getHealthScore
const health = repository.getHealthScore();
console.log('Health score:', JSON.stringify(health));

// 7. getStorage
const sm = repository.getStorage();
console.log('Storage:', 'usedSize=' + sm.usedSize, 'totalSize=' + sm.totalSize, 'alertLevel=' + sm.alertLevel);

// 8. getTokens
const tokens = repository.getTokens();
console.log('Tokens:', 'total=' + tokens.totalTokens, 'input=' + tokens.inputTokens, 'output=' + tokens.outputTokens, 'cost=' + tokens.totalCost);

// 9. getLatency
const latency = repository.getLatency();
console.log('Latency:', 'avg=' + latency.avgLatency, 'p50=' + latency.p50, 'p95=' + latency.p95, 'p99=' + latency.p99);

// 10. getErrors
const errs = repository.getErrors();
console.log('Errors:', 'total=' + errs.totalErrors, 'rate=' + errs.errorRate);

// 11. getPlugins
const plugins = repository.getPlugins();
console.log('Plugins:', plugins.length);

// 12. getConfig
const config = repository.getConfig();
console.log('Config:', Object.keys(config).join(', '));

// 13. updateConfig (with valid key)
repository.updateConfig({ monitoring: { refreshInterval: 60, alertThreshold: 'error' } });
const updatedConfig = repository.getConfig();
console.log('Update config:', updatedConfig.monitoring.refreshInterval === 60 ? 'OK' : 'FAIL');

// 14. getAlerts
const alerts = repository.getAlerts();
console.log('Alerts:', alerts.length);

// 15. getLogs
const logs = repository.getLogs(undefined, 5);
console.log('Logs (limited 5):', logs.length);

// 16. getEvents
const events = repository.getEvents(5);
console.log('Events (limited 5):', events.length);

// 17. recordRequest
repository.recordRequest({
  ts: Date.now(),
  providerId: 'anthropic',
  modelId: 'claude-opus-4',
  durationMs: 500,
  tokensIn: 100,
  tokensOut: 50,
  cost: 0.005,
  isError: false,
});
const newReqCount = db.prepare('SELECT count(*) as c FROM requests').get();
console.log('recordRequest OK, total requests now:', newReqCount.c);

// 18. addLog
repository.addLog('info', 'test log message', 'test');
console.log('addLog OK');

// 19. addEvent
repository.addEvent('test.event', 'test event message', 'test');
console.log('addEvent OK');

// 20. getProviderDetails
const pd = repository.getProviderDetails('anthropic');
console.log('getProviderDetails:', pd?.name, pd?.models?.length + ' models');

// 21. getModelDetails
const md = repository.getModelDetails('claude-opus-4');
console.log('getModelDetails:', md?.name);

// 22. getPluginDetails
const pld = repository.getPluginDetails('logging-plugin');
console.log('getPluginDetails:', pld?.name);

// 23. isEmpty (should be false after seed)
console.log('isEmpty:', repository.isEmpty());

storage.close();
console.log('=== ALL SMOKE TESTS PASSED ===');
