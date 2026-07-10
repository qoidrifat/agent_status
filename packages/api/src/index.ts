/**
 * @claude-status/api
 * REST + WebSocket server for the Claude Status dashboard.
 * Uses the storage layer for all persistence.
 */
import { createServer, type Server } from 'node:http';
import express, { type Request, type Response, type NextFunction } from 'express';
import { pathToFileURL } from 'node:url';
import cors from 'cors';
import helmet from 'helmet';
import { WebSocketServer, WebSocket } from 'ws';
import {
  createStorage,
  getDatabaseStatus,
  closeTursoClient,
  StorageError,
  type Repository,
  type Db,
} from '@claude-status/storage';
import { ApiError, ValidationError, NotFoundError, ConflictError, RateLimitError, NotImplementedError } from './errors';

// ---- helpers --------------------------------------------------------------

/** Translate a storage-layer error into the matching HTTP ApiError. */
function mapStorageError(err: unknown): ApiError | null {
  if (err instanceof StorageError) {
    if (err.code === 'NOT_FOUND') return new NotFoundError(err.message);
    if (err.code === 'CONFLICT') return new ConflictError(err.message);
  }
  return null;
}

function pick<T extends Record<string, unknown>>(
  obj: T,
  keys: (keyof T)[]
): Partial<T> {
  const out: Partial<T> = {};
  for (const k of keys) if (obj[k] !== undefined) out[k] = obj[k];
  return out;
}

// ---- rate limiter ---------------------------------------------------------

interface RateLimitEntry {
  count: number;
  resetAt: number; // epoch ms when the window resets
}

interface RateLimiterConfig {
  /** Max requests allowed within the window */
  maxRequests: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

const RATE_LIMITS: Record<string, RateLimiterConfig> = {
  // Sensitive endpoints — tighter limits
  ingest:  { maxRequests: 300, windowMs: 60_000 }, // 300 req/min (local collector, incl. backfill)
  sync:    { maxRequests: 20, windowMs: 60_000 },  // 20 req/min
  mutate:  { maxRequests: 15, windowMs: 60_000 },  // 15 req/min — providers, models, config, hooks
};

/**
 * Creates an Express middleware that rate-limits by client IP.
 * Uses a sliding window stored in memory.
 * Throws `RateLimitError` with `Retry-After` header when exceeded.
 */
function createRateLimiter(config: RateLimiterConfig) {
  const store = new Map<string, RateLimitEntry>();

  // Periodically purge expired entries (every 60s)
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (entry.resetAt <= now) store.delete(key);
    }
  }, 60_000);
  // Allow the timer to not keep the process alive
  cleanup.unref();

  return (req: Request, _res: Response, next: NextFunction) => {
    const key = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const now = Date.now();
    const entry = store.get(key);

    if (!entry || entry.resetAt <= now) {
      // First request or window expired — start a new window
      store.set(key, { count: 1, resetAt: now + config.windowMs });
      return next();
    }

    // Within the active window
    if (entry.count >= config.maxRequests) {
      const retryAfterMs = entry.resetAt - now;
      const err = new RateLimitError(retryAfterMs);
      return next(err);
    }

    entry.count++;
    next();
  };
}


// ---- storage init ---------------------------------------------------------

interface ServerDeps {
  db: Db;
  repository: Repository;
  close: () => void;
}

function initStorage(): ServerDeps {
  // Seeding is off by default (see createStorage); the dashboard shows only real
  // ingested data. Set CLAUDE_STATUS_SEED=1 to populate demo data instead.
  const storage = createStorage();
  return storage;
}

// ---- routes ---------------------------------------------------------------

function mountRoutes(app: express.Express, repo: Repository, db: Db) {
  // ---------- health / overview ----------

  app.get('/api/health/score', (_req: Request, res: Response) => {
    try {
      res.json(repo.getHealthScore());
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read health score',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- database status / health ----------

  app.get('/api/database/status', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const status = await getDatabaseStatus(db);
      res.json(status);
    } catch (err) {
      if (err instanceof ApiError) return next(err);
      res.status(500).json({
        error: 'Failed to read database status',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.get('/api/overview', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getOverview(range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read overview',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- providers ----------

  app.get('/api/providers', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getProviders(range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read providers',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- provider management ----------

  app.get('/api/providers/types', (_req: Request, res: Response) => {
    try {
      res.json(repo.getProviderTypes());
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read provider types',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.post('/api/providers', createRateLimiter(RATE_LIMITS.mutate), (req: Request, res: Response) => {
    try {
      const { name, type, apiKey, apiUrl } = req.body ?? {};
      if (!name || !type) {
        throw new ValidationError('name and type are required');
      }
      const provider = repo.addProvider({ name, type, apiKey, apiUrl });
      repo.addLog(
        'info',
        `Provider "${name}" (${type}) added`,
        'api',
        { providerId: provider.id, type }
      );
      repo.addEvent(
        'provider.added',
        `Provider "${name}" added`,
        'api',
        { providerId: provider.id, type }
      );

      // Notify WebSocket clients
      notifyAllClients(app, repo);

      res.status(201).json(provider);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to add provider',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.get('/api/providers/:id/models', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getProviderModels(req.params.id, range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read provider models',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.get('/api/providers/:id', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      const result = repo.getProviderDetails(req.params.id, range);
      if (!result) {
        throw new NotFoundError('Provider');
      }
      res.json(result);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read provider details',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- models ----------

  app.get('/api/models', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getModels(range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read models',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.post('/api/models', createRateLimiter(RATE_LIMITS.mutate), (req: Request, res: Response) => {
    try {
      const { name, providerId, inputCost, outputCost } = req.body ?? {};
      if (!name || !providerId) {
        throw new ValidationError('name and providerId are required');
      }
      const model = repo.addModel({
        name,
        providerId,
        inputCost: typeof inputCost === 'number' ? inputCost : undefined,
        outputCost: typeof outputCost === 'number' ? outputCost : undefined,
      });
      repo.addLog(
        'info',
        `Model "${name}" added to provider "${providerId}"`,
        'api',
        { modelId: model.id, providerId }
      );
      repo.addEvent(
        'model.added',
        `Model "${name}" added to provider "${providerId}"`,
        'api',
        { modelId: model.id, providerId }
      );

      // Notify WebSocket clients
      notifyAllClients(app, repo);

      res.status(201).json(model);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      const mapped = mapStorageError(err);
      if (mapped) throw mapped;
      res.status(500).json({
        error: 'Failed to add model',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.put('/api/models/:id', createRateLimiter(RATE_LIMITS.mutate), (req: Request, res: Response) => {
    try {
      const { name, inputCost, outputCost } = req.body ?? {};
      if (!name) {
        throw new ValidationError('name is required');
      }
      const model = repo.updateModel({
        id: req.params.id,
        name,
        inputCost: typeof inputCost === 'number' ? inputCost : undefined,
        outputCost: typeof outputCost === 'number' ? outputCost : undefined,
      });
      repo.addLog('info', `Model "${name}" updated`, 'api', { modelId: req.params.id });
      repo.addEvent('model.updated', `Model "${name}" updated`, 'api', { modelId: req.params.id });

      // Notify WebSocket clients
      notifyAllClients(app, repo);

      res.json(model);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      const mapped = mapStorageError(err);
      if (mapped) throw mapped;
      res.status(500).json({
        error: 'Failed to update model',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.delete('/api/providers/:id', createRateLimiter(RATE_LIMITS.mutate), (req: Request, res: Response) => {
    try {
      const deleted = repo.deleteProvider(req.params.id);
      if (!deleted) {
        throw new NotFoundError('Provider');
      }
      repo.addLog('info', `Provider "${req.params.id}" deleted with all associated models`, 'api');
      repo.addEvent('provider.deleted', `Provider "${req.params.id}" deleted`, 'api');

      // Notify WebSocket clients
      notifyAllClients(app, repo);

      res.json({ ok: true });
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to delete provider',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.get('/api/models/:id', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      const result = repo.getModelDetails(req.params.id, range);
      if (!result) {
        throw new NotFoundError('Model');
      }
      res.json(result);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read model details',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- storage ----------

  app.get('/api/storage', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getStorage(range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read storage',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- tokens ----------

  app.get('/api/tokens', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getTokens(range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read tokens',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- latency ----------

  app.get('/api/latency', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getLatency(range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read latency',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- errors ----------

  app.get('/api/errors', (req: Request, res: Response) => {
    try {
      const range = typeof req.query.timeRange === 'string' ? req.query.timeRange : undefined;
      res.json(repo.getErrors(range));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read errors',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- plugins ----------

  app.get('/api/plugins', (_req: Request, res: Response) => {
    try {
      res.json(repo.getPlugins());
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read plugins',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.get('/api/plugins/:id', (req: Request, res: Response) => {
    try {
      const result = repo.getPluginDetails(req.params.id);
      if (!result) {
        throw new NotFoundError('Plugin');
      }
      res.json(result);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read plugin details',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- config ----------

  app.get('/api/config', (_req: Request, res: Response) => {
    try {
      res.json(repo.getConfig());
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read config',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.put('/api/config', createRateLimiter(RATE_LIMITS.mutate), (req: Request, res: Response) => {
    try {
      const partial = pick(req.body ?? {}, ['providers', 'storage', 'monitoring', 'plugins']);
      const updated = repo.updateConfig(partial);

      // Notify WebSocket clients
      notifyAllClients(app, repo);

      res.json(updated);
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to update config',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- alerts ----------

  app.get('/api/alerts', (req: Request, res: Response) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      res.json(repo.getAlerts(status));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read alerts',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- logs ----------

  app.get('/api/logs', (req: Request, res: Response) => {
    try {
      const level = typeof req.query.level === 'string' ? req.query.level : undefined;
      const limit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) || 200 : 200;
      res.json(repo.getLogs(level, limit));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read logs',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- events ----------

  app.get('/api/events', (req: Request, res: Response) => {
    try {
      const limit = typeof req.query.limit === 'string' ? parseInt(req.query.limit, 10) || 200 : 200;
      res.json(repo.getEvents(limit));
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to read events',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- hooks (Claude Code integration) ----------

  app.post('/api/hooks/:event', createRateLimiter(RATE_LIMITS.mutate), (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      repo.addEvent(
        `hook.${req.params.event}`,
        `Hook event: ${req.params.event}`,
        'claude-code',
        body
      );

      // If the hook carries request telemetry, also record it as a request.
      if (req.params.event === 'post-tool-use' && body.providerId) {
        const resolvedModelId = repo.ensureModel(body.providerId, String(body.modelId ?? 'unknown'));
        repo.recordRequest({
          providerId: body.providerId,
          modelId: resolvedModelId,
          durationMs: body.durationMs ?? 0,
          tokensIn: body.tokensIn ?? 0,
          tokensOut: body.tokensOut ?? 0,
          cost: body.cost ?? 0,
          isError: body.status === 'error',
          errorType: body.errorType,
          errorMessage: body.errorMessage,
        });

        // Notify WebSocket clients: new request data available
        notifyAllClients(app, repo);
      }

      res.json({ ok: true });
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to process hook event',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- Claude Code ingest endpoint ----------

  // ---------- auto-sync (third-party data push via HTTP) ----------

  app.post('/api/sync', createRateLimiter(RATE_LIMITS.sync), (req: Request, res: Response) => {
    try {
      const { type, data, source } = req.body ?? {};

      if (!type || data === undefined) {
        throw new ValidationError('type and data are required');
      }

      // Validate known data types
      const validTypes = ['health', 'overview', 'providers', 'models', 'tokens', 'storage', 'latency', 'errors', 'events', 'logs', 'custom'];
      if (!validTypes.includes(type)) {
        throw new ValidationError(`Unknown type "${type}". Valid types: ${validTypes.join(', ')}`);
      }

      // Log the sync event
      repo.addLog(
        'info',
        `Sync: ${source ?? 'unknown'} pushed ${type}`,
        'sync',
        { type, source }
      );

      repo.addEvent(
        `sync.${type}`,
        `Data pushed via sync: ${type} from ${source ?? 'unknown'}`,
        'sync',
        { type, source: source ?? 'unknown', timestamp: new Date().toISOString() }
      );

      // Broadcast the raw payload via WebSocket to all clients.
      // The dashboard WS hook will route it by type (type === msg.type).
      const wss = (app as any).__wss as WebSocketServer | undefined;
      if (wss && wss.clients) {
        const msg = JSON.stringify({ type, data });
        wss.clients.forEach((client) => {
          if (client.readyState === WebSocket.OPEN) {
            try { client.send(msg); } catch { /* skip dead clients */ }
          }
        });
      }

      res.json({ ok: true, type, source: source ?? 'unknown', broadcast: true });
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to process sync payload',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.post('/api/ingest', createRateLimiter(RATE_LIMITS.ingest), (req: Request, res: Response) => {
    try {
      const { providerId, modelId, durationMs, tokensIn, tokensOut, cost, isError, errorType, errorMessage } = req.body ?? {};

      if (!providerId || !modelId) {
        throw new ValidationError('providerId and modelId are required');
      }

      // Ensure a model row exists so it shows up on the models page, and record
      // the request against that stable model id (not the raw model string).
      const resolvedModelId = repo.ensureModel(providerId, String(modelId));

      repo.recordRequest({
        providerId,
        modelId: resolvedModelId,
        durationMs: typeof durationMs === 'number' ? durationMs : 0,
        tokensIn: typeof tokensIn === 'number' ? tokensIn : 0,
        tokensOut: typeof tokensOut === 'number' ? tokensOut : 0,
        cost: typeof cost === 'number' ? cost : 0,
        isError: isError === true,
        errorType: errorType ?? undefined,
        errorMessage: errorMessage ?? undefined,
      });

      repo.addLog(
        'info',
        `Request ingested: ${providerId}/${modelId} (${durationMs}ms, ${tokensIn ?? 0}+${tokensOut ?? 0} tokens)`,
        'ingest',
        { providerId, modelId, durationMs, tokensIn, tokensOut, cost }
      );

      // Notify WebSocket clients: new data available
      notifyAllClients(app, repo);

      res.json({ ok: true });
    } catch (err) {
      if (err instanceof ApiError) throw err;
      res.status(500).json({
        error: 'Failed to ingest request',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // ---------- provider health checks ----------

  app.post(
    '/api/providers/:id/health',
    createRateLimiter(RATE_LIMITS.mutate),
    (req: Request, res: Response) => {
      try {
        const { id } = req.params;
        const { ok, latencyMs, statusCode, error } = req.body ?? {};

        if (typeof ok !== 'boolean') {
          throw new ValidationError('ok (boolean) is required');
        }

        repo.recordHealthCheck({
          providerId: id,
          ok,
          latencyMs: typeof latencyMs === 'number' ? latencyMs : null,
          statusCode: typeof statusCode === 'number' ? statusCode : null,
          error: error ?? null,
        });

        // Notify WebSocket clients: provider health updated
        notifyAllClients(app, repo);

        res.json({ ok: true });
      } catch (err) {
        if (err instanceof ApiError) throw err;
        res.status(500).json({
          error: 'Failed to record health check',
          message: err instanceof Error ? err.message : String(err),
        });
      }
    }
  );
}

// ---- websocket ------------------------------------------------------------

function mountWebSocket(httpServer: Server, repo: Repository) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Broadcast to all connected clients
  const broadcast = (type: string, data: unknown) => {
    const msg = JSON.stringify({ type, data });
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        try { client.send(msg); } catch { /* skip dead clients */ }
      }
    });
  };

  wss.on('connection', (ws: WebSocket) => {
    let closed = false;

    // Auto-discovery: if new provider/model data is available, broadcast it
    const pushAll = () => {
      if (closed) return;
      try {
        ws.send(JSON.stringify({ type: 'health', data: repo.getHealthScore() }));
        ws.send(JSON.stringify({ type: 'overview', data: repo.getOverview() }));
        ws.send(JSON.stringify({ type: 'providers', data: repo.getProviders() }));
        ws.send(JSON.stringify({ type: 'models', data: repo.getModels() }));
        ws.send(JSON.stringify({ type: 'tokens', data: repo.getTokens() }));
        ws.send(JSON.stringify({ type: 'storage', data: repo.getStorage() }));
        ws.send(JSON.stringify({ type: 'latency', data: repo.getLatency() }));
        ws.send(JSON.stringify({ type: 'errors', data: repo.getErrors() }));
        ws.send(JSON.stringify({ type: 'events', data: repo.getEvents() }));
        ws.send(JSON.stringify({ type: 'logs', data: repo.getLogs() }));
      } catch { /* client disconnected */ }
    };

    // Push full state on connect
    pushAll();

    // Periodic full-state push (every 10s for near-real-time)
    const interval = setInterval(pushAll, 10_000);

    // Handle client messages (pong, etc.)
    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
      } catch { /* ignore malformed messages */ }
    });

    ws.on('close', () => {
      closed = true;
      clearInterval(interval);
    });
  });

  // Expose broadcast so routes can push updates on data changes
  (wss as any)._broadcast = broadcast;

  return wss;
}

// ---- auto-sync helpers (used by routes after mutations) ----

function notifyClients(wss: WebSocketServer, repo: Repository) {
  const broadcast = (wss as any)._broadcast as (type: string, data: unknown) => void;
  if (!broadcast) return;
  try {
    broadcast('health', repo.getHealthScore());
    broadcast('providers', repo.getProviders());
    broadcast('models', repo.getModels());
    broadcast('tokens', repo.getTokens());
    broadcast('storage', repo.getStorage());
    broadcast('latency', repo.getLatency());
    broadcast('errors', repo.getErrors());
    broadcast('events', repo.getEvents());
    broadcast('logs', repo.getLogs());
  } catch { /* broadcast best-effort */ }
}

/** Convenience: resolve wss from app and notify all clients. */
function notifyAllClients(app: express.Express, repo: Repository) {
  const wss = (app as any).__wss as WebSocketServer | undefined;
  if (wss) notifyClients(wss, repo);
}

// ---- public API -----------------------------------------------------------

export interface ApiServer {
  app: express.Express;
  server: Server;
  wss: WebSocketServer;
  deps: ServerDeps;
  start(port?: number): Promise<number>;
  stop(): Promise<void>;
}

export function createApiServer(_opts?: { dbPath?: string }): ApiServer {
  const deps = initStorage();
  const app = express();

  // middleware
  app.use(helmet({ contentSecurityPolicy: false }));
  // Local-first tool: restrict CORS to loopback origins so arbitrary web pages
  // cannot read the local API (which may hold provider credentials).
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)) {
          cb(null, true);
        } else {
          cb(new Error('Not allowed by CORS'));
        }
      },
    })
  );
  app.use(express.json());

  mountRoutes(app, deps.repository, deps.db);

  // ── Specific error middleware ─────────────────────────────────-
  // Each middleware handles ONE error type and calls _next() if it doesn't match.
  // Order matters: more specific types first, catch-all last.

  /** 400 — ValidationError (invalid input, missing required fields) */
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof ValidationError)) return next(err);
    deps.repository.addLog('error', `[ValidationError] ${err.message}`, 'api', {
      statusCode: 400,
      path: req.path,
      method: req.method,
    });
    res.status(400).json(err.toJSON());
  });

  /** 404 — NotFoundError (resource does not exist) */
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof NotFoundError)) return next(err);
    deps.repository.addLog('error', `[NotFoundError] ${err.message}`, 'api', {
      statusCode: 404,
      path: req.path,
      method: req.method,
    });
    res.status(404).json(err.toJSON());
  });

  /** 409 — ConflictError (duplicate, state conflict) */
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof ConflictError)) return next(err);
    deps.repository.addLog('error', `[ConflictError] ${err.message}`, 'api', {
      statusCode: 409,
      path: req.path,
      method: req.method,
    });
    deps.repository.addEvent('error.conflict', `Conflict: ${err.message}`, 'api', {
      path: req.path,
      method: req.method,
    });
    res.status(409).json(err.toJSON());
  });

  /** 429 — RateLimitError (too many requests) */
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof RateLimitError)) return next(err);
    deps.repository.addLog('error', `[RateLimitError] ${err.message}`, 'api', {
      statusCode: 429,
      path: req.path,
      method: req.method,
      retryAfter: err.headers?.['Retry-After'],
    });
    deps.repository.addEvent('error.rate_limit', `Rate limit hit on ${req.method} ${req.path}`, 'api', {
      path: req.path,
      method: req.method,
      retryAfter: err.headers?.['Retry-After'],
    });
    // Set rate-limit headers
    if (err.headers) {
      for (const [key, val] of Object.entries(err.headers)) {
        res.setHeader(key, val);
      }
    }
    res.status(429).json(err.toJSON());
  });

  /** 501 — NotImplementedError */
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof NotImplementedError)) return next(err);
    deps.repository.addLog('error', `[NotImplementedError] ${err.message}`, 'api', {
      statusCode: 501,
      path: req.path,
      method: req.method,
    });
    deps.repository.addEvent('error.not_implemented', `Not implemented: ${err.message}`, 'api', {
      path: req.path,
      method: req.method,
    });
    res.status(501).json(err.toJSON());
  });

  /** Generic ApiError — fallback for any ApiError subclass not handled above */
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof ApiError)) return next(err);
    deps.repository.addLog('error', `[${err.errorCode ?? 'ApiError'}] ${err.message}`, 'api', {
      statusCode: err.statusCode,
      path: req.path,
      method: req.method,
    });
    if (err.headers) {
      for (const [key, val] of Object.entries(err.headers)) {
        res.setHeader(key, val);
      }
    }
    res.status(err.statusCode).json(err.toJSON());
  });

  /** 400 — body-parser SyntaxError (malformed JSON) */
  app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    if (!(err instanceof SyntaxError && 'body' in err)) return next(err);
    deps.repository.addLog('error', `Invalid JSON in request body`, 'api', {
      path: req.path,
      method: req.method,
    });
    deps.repository.addEvent('error.malformed_json', `Malformed JSON on ${req.method} ${req.path}`, 'api', {
      path: req.path,
      method: req.method,
    });
    res.status(400).json({
      error: 'Invalid JSON in request body',
      message: err.message,
    });
  });

  /** 500 — Catch-all for any other unhandled errors */
  app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
    deps.repository.addLog('error', `Unhandled error: ${err.message || String(err)}`, 'api', {
      path: req.path,
      method: req.method,
    });
    deps.repository.addEvent('error.internal', `Internal error on ${req.method} ${req.path}`, 'api', {
      path: req.path,
      method: req.method,
      error: err.message || String(err),
    });
    res.status(500).json({
      error: 'Internal server error',
      message: err.message || String(err),
    });
  });

  const server = createServer(app);
  const wss = mountWebSocket(server, deps.repository);
  // Store for access by routes
  (app as any).__wss = wss;

  let started = false;
  let boundPort = 0;

  return {
    app,
    server,
    wss,
    deps,
    start(port = 3001): Promise<number> {
      if (started) return Promise.resolve(boundPort || port);
      return new Promise((resolve, reject) => {
        server.listen(port, () => {
          started = true;
          // Reflect the actual bound port (e.g. when port 0 picks a free one).
          const addr = server.address();
          boundPort = typeof addr === 'object' && addr ? addr.port : port;
          resolve(boundPort);
        });
        server.once('error', reject);
      });
    },
    stop(): Promise<void> {
      return new Promise((resolve, reject) => {
        wss.close((err) => {
          if (err) return reject(err);
          server.close((sErr) => {
            closeTursoClient();
            deps.close();
            started = false;
            if (sErr) reject(sErr);
            else resolve();
          });
        });
      });
    },
  };
}

// ESM entry-point: start if this is the main module
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createApiServer();
  server.start(port).then((p) => {
    console.log(`[api] Claude Status API server listening on http://localhost:${p}`);
    console.log(`[api] WebSocket on ws://localhost:${p}/ws`);
  }).catch((err) => {
    console.error('[api] Failed to start:', err);
    process.exit(1);
  });
}
