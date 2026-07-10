/**
 * Base Collector
 * Abstract base class for all telemetry collectors
 */

export interface CollectorConfig {
  enabled: boolean;
  interval?: number;
  batchSize?: number;
  retryAttempts?: number;
}

export interface MetricData {
  timestamp: Date;
  type: string;
  value: number | string | boolean | object;
  tags?: Record<string, string>;
  metadata?: Record<string, any>;
}

export abstract class BaseCollector {
  protected config: CollectorConfig;
  protected isRunning: boolean = false;
  protected intervalId?: NodeJS.Timeout;

  constructor(config: CollectorConfig) {
    this.config = {
      interval: 60000, // 1 minute default
      batchSize: 100,
      retryAttempts: 3,
      ...config,
    };
  }

  /**
   * Start collecting metrics
   */
  async start(): Promise<void> {
    if (!this.config.enabled) {
      console.log(`Collector ${this.getName()} is disabled`);
      return;
    }

    if (this.isRunning) {
      console.warn(`Collector ${this.getName()} is already running`);
      return;
    }

    this.isRunning = true;
    await this.initialize();

    if (this.config.interval) {
      this.intervalId = setInterval(async () => {
        try {
          await this.collect();
        } catch (error) {
          console.error(`Error in collector ${this.getName()}:`, error);
        }
      }, this.config.interval);
    }

    console.log(`Collector ${this.getName()} started`);
  }

  /**
   * Stop collecting metrics
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }

    await this.cleanup();
    console.log(`Collector ${this.getName()} stopped`);
  }

  /**
   * Collect metrics once
   */
  abstract collect(): Promise<MetricData[]>;

  /**
   * Get collector name
   */
  abstract getName(): string;

  /**
   * Initialize collector (optional)
   */
  protected async initialize(): Promise<void> {
    // Override in subclass if needed
  }

  /**
   * Cleanup resources (optional)
   */
  protected async cleanup(): Promise<void> {
    // Override in subclass if needed
  }

  /**
   * Check if collector is running
   */
  isActive(): boolean {
    return this.isRunning;
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<CollectorConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): CollectorConfig {
    return { ...this.config };
  }
}
