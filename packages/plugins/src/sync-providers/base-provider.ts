/**
 * @claude-status/plugins/sync-providers
 * BaseSyncProvider — template for implementing SyncProvider.
 *
 * Third-party integrators should extend this class and override:
 *   - fetchSeedData()  → called once on register
 *   - fetchTickData()  → called every `tickInterval` ms
 *
 * Usage:
 *   class MyProvider extends BaseSyncProvider {
 *     id = 'my-service';
 *     name = 'My Service';
 *     type = 'providers' as const;
 *     source = 'my-service';
 *     async fetchSeedData() { return getFromMyAPI(); }
 *     async fetchTickData() { return getFromMyAPI(); }
 *   }
 */

import type { SyncProvider, SyncPayload, SyncDataType } from '../auto-sync/types';

export abstract class BaseSyncProvider implements SyncProvider {
  /** Unique identifier. Override in subclass. */
  abstract readonly id: string;
  /** Human-readable name. Override in subclass. */
  abstract readonly name: string;
  /** The WS data type to push (e.g. 'providers', 'health'). Override in subclass. */
  abstract readonly type: SyncDataType;
  /** Source label for audit trail. Override or default to id. */
  abstract readonly source: string;

  /**
   * Called once on registration.
   * Override to return initial data. Return null to skip.
   */
  protected async fetchSeedData(): Promise<unknown | null> {
    return null;
  }

  /**
   * Called every tickInterval ms.
   * Override to return fresh data. Return null to skip tick.
   */
  protected abstract fetchTickData(): Promise<unknown | null>;

  /** Optional: Called on shutdown. Override to clean up. */
  async dispose(): Promise<void> {
    // no-op by default
  }

  /** Implements SyncProvider.seed() — wraps fetchSeedData(). */
  async seed(): Promise<SyncPayload> {
    const data = await this.fetchSeedData();
    return {
      type: this.type,
      data: data ?? {},
      source: this.source,
      timestamp: new Date().toISOString(),
    };
  }

  /** Implements SyncProvider.tick() — wraps fetchTickData(). */
  async tick(): Promise<SyncPayload> {
    const data = await this.fetchTickData();
    return {
      type: this.type,
      data: data ?? {},
      source: this.source,
      timestamp: new Date().toISOString(),
    };
  }
}
