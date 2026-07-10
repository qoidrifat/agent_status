/**
 * @claude-status/plugins/auto-sync
 * AutoSyncManager — manages registered SyncProvider instances
 * and integrates with the API server / WebSocket broadcast.
 */

import type { SyncProvider, SyncPayload, SyncResult } from './types';

export type SyncHandler = (payload: SyncPayload) => void | Promise<void>;

export interface AutoSyncManagerConfig {
  /** How often (ms) to call tick() on each provider. Default 10_000. */
  tickInterval?: number;
}

/**
 * Manages SyncProvider registration, periodic tick, and
 * lifecycle cleanup.
 */
export class AutoSyncManager {
  private providers = new Map<string, SyncProvider>();
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private onSyncHandlers: SyncHandler[] = [];
  private config: Required<AutoSyncManagerConfig>;
  private ticking = false;

  constructor(config?: AutoSyncManagerConfig) {
    this.config = {
      tickInterval: config?.tickInterval ?? 10_000,
    };
  }

  /** Register a sync provider and call its seed() immediately. */
  async register(provider: SyncProvider): Promise<void> {
    if (this.providers.has(provider.id)) {
      console.warn(`[auto-sync] Provider "${provider.id}" already registered, skipping`);
      return;
    }
    this.providers.set(provider.id, provider);

    try {
      const payload = await provider.seed();
      await this.emit(payload);
      console.log(`[auto-sync] Provider "${provider.id}" registered and seeded`);
    } catch (err) {
      console.error(`[auto-sync] Failed to seed provider "${provider.id}":`, err);
    }
  }

  /** Unregister a provider and call its dispose(). */
  async unregister(providerId: string): Promise<void> {
    const provider = this.providers.get(providerId);
    if (!provider) return;
    this.providers.delete(providerId);
    try {
      await provider.dispose();
    } catch { /* ignore */ }
    console.log(`[auto-sync] Provider "${providerId}" unregistered`);
  }

  /** Register a handler that processes sync payloads (e.g. WebSocket broadcast). */
  onSync(handler: SyncHandler): () => void {
    this.onSyncHandlers.push(handler);
    return () => {
      this.onSyncHandlers = this.onSyncHandlers.filter((h) => h !== handler);
    };
  }

  /** Start the periodic tick loop. */
  start(): void {
    if (this.tickTimer) return;
    this.tickTimer = setInterval(() => this.tickAll(), this.config.tickInterval);
    console.log(`[auto-sync] Started (tick every ${this.config.tickInterval}ms)`);
  }

  /** Stop the periodic tick loop. */
  stop(): void {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  /** Process a single sync payload — validates, emits to handlers. */
  async emit(payload: SyncPayload): Promise<SyncResult> {
    const errors: string[] = [];

    if (!payload.type) {
      errors.push('type is required');
    }
    if (payload.data === undefined || payload.data === null) {
      errors.push('data is required');
    }

    if (errors.length > 0) {
      return { ok: false, type: payload.type, broadcast: false, persisted: false, error: errors.join('; ') };
    }

    // Fire all registered handlers (broadcast, persist, etc.)
    const results = await Promise.allSettled(
      this.onSyncHandlers.map((h) => h(payload))
    );

    const broadcast = results.some((r) => r.status === 'fulfilled');
    const ok = results.every((r) => r.status === 'fulfilled');

    return { ok, type: payload.type, broadcast, persisted: false };
  }

  /** Call tick() on every registered provider. */
  private async tickAll(): Promise<void> {
    // Skip overlapping runs — a slow tick shouldn't stack on the next timer.
    if (this.ticking) return;
    this.ticking = true;
    try {
      const providers = Array.from(this.providers.values());
      await Promise.allSettled(
        providers.map(async (provider) => {
          try {
            const payload = await provider.tick();
            await this.emit(payload);
          } catch (err) {
            console.error(`[auto-sync] tick error for "${provider.id}":`, err);
          }
        })
      );
    } finally {
      this.ticking = false;
    }
  }

  /** Unregister all providers and stop the tick loop. */
  async destroy(): Promise<void> {
    this.stop();
    for (const id of this.providers.keys()) {
      await this.unregister(id);
    }
  }

  /** List registered provider IDs. */
  getProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /** Get config. */
  getConfig(): Required<AutoSyncManagerConfig> {
    return { ...this.config };
  }
}
