/**
 * Notification Plugin Example
 * Sends notifications when certain events occur
 */

import { BasePlugin, PluginContext, PluginMetadata, PluginConfig } from "../core/plugin-interface";

interface NotificationConfig extends PluginConfig {
  settings?: {
    webhookUrl?: string;
    email?: string;
    slackChannel?: string;
    discordWebhook?: string;
    thresholds?: {
      errorRate?: number;
      latency?: number;
      cost?: number;
    };
  };
}

export class NotificationPlugin extends BasePlugin {
  private notificationCount = 0;

  // Stored bound handlers so on()/off() use the same references
  private boundErrorRate = this.handleErrorRateExceeded.bind(this);
  private boundLatency = this.handleLatencyExceeded.bind(this);
  private boundCost = this.handleCostExceeded.bind(this);
  private boundProviderDown = this.handleProviderDown.bind(this);

  constructor() {
    const metadata: PluginMetadata = {
      id: "notification-plugin",
      name: "Notification Plugin",
      version: "1.0.0",
      description: "Sends notifications when monitoring thresholds are exceeded",
      author: "Claude Status Team",
      homepage: "https://github.com/claude-status/plugins/notification",
      license: "MIT",
      tags: ["notifications", "alerts", "monitoring"],
    };

    const config: NotificationConfig = {
      enabled: true,
      settings: {
        thresholds: {
          errorRate: 0.05, // 5%
          latency: 5000, // 5 seconds
          cost: 100, // $100
        },
      },
    };

    super(metadata, config);
  }

  async onLoad(context: PluginContext): Promise<void> {
    context.logger.info("Notification plugin loaded");

    // Subscribe to monitoring events
    context.events.on("error:rate-exceeded", this.boundErrorRate);
    context.events.on("latency:threshold-exceeded", this.boundLatency);
    context.events.on("cost:threshold-exceeded", this.boundCost);
    context.events.on("provider:down", this.boundProviderDown);
  }

  async onUnload(context: PluginContext): Promise<void> {
    context.logger.info("Notification plugin unloaded");

    // Unsubscribe from events
    context.events.off("error:rate-exceeded", this.boundErrorRate);
    context.events.off("latency:threshold-exceeded", this.boundLatency);
    context.events.off("cost:threshold-exceeded", this.boundCost);
    context.events.off("provider:down", this.boundProviderDown);
  }

  async onEnable(context: PluginContext): Promise<void> {
    context.logger.info("Notification plugin enabled");
  }

  async onDisable(context: PluginContext): Promise<void> {
    context.logger.info("Notification plugin disabled");
  }

  async onConfigChange(context: PluginContext, config: PluginConfig): Promise<void> {
    context.logger.info("Notification plugin configuration updated");
    this.config = config;
  }

  private async handleErrorRateExceeded(data: { rate: number; threshold: number }): Promise<void> {
    if (!this.context) return;

    const message = `⚠️ Error rate exceeded: ${(data.rate * 100).toFixed(2)}% (threshold: ${(data.threshold * 100).toFixed(2)}%)`;
    await this.sendNotification(message, "error");
  }

  private async handleLatencyExceeded(data: { latency: number; threshold: number; model: string }): Promise<void> {
    if (!this.context) return;

    const message = `⚠️ High latency detected on ${data.model}: ${data.latency}ms (threshold: ${data.threshold}ms)`;
    await this.sendNotification(message, "warning");
  }

  private async handleCostExceeded(data: { cost: number; threshold: number }): Promise<void> {
    if (!this.context) return;

    const message = `💰 Cost threshold exceeded: $${data.cost.toFixed(2)} (threshold: $${data.threshold.toFixed(2)})`;
    await this.sendNotification(message, "warning");
  }

  private async handleProviderDown(data: { provider: string }): Promise<void> {
    if (!this.context) return;

    const message = `🔴 Provider down: ${data.provider}`;
    await this.sendNotification(message, "critical");
  }

  private async sendNotification(message: string, severity: "info" | "warning" | "error" | "critical"): Promise<void> {
    if (!this.context) return;

    this.notificationCount++;
    this.context.logger.info(`Sending notification: ${message}`);

    const config = this.config as NotificationConfig;

    // Send to webhook
    if (config.settings?.webhookUrl) {
      await this.sendWebhook(config.settings.webhookUrl, message, severity);
    }

    // Send to Slack
    if (config.settings?.slackChannel) {
      await this.sendSlack(config.settings.slackChannel, message, severity);
    }

    // Send to Discord
    if (config.settings?.discordWebhook) {
      await this.sendDiscord(config.settings.discordWebhook, message, severity);
    }

    // Send email (placeholder)
    if (config.settings?.email) {
      this.context.logger.info(`Would send email to: ${config.settings.email}`);
    }
  }

  private async sendWebhook(url: string, message: string, severity: string): Promise<void> {
    try {
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          severity,
          timestamp: new Date().toISOString(),
          source: "claude-status",
        }),
      });
    } catch (error) {
      this.context?.logger.error(`Failed to send webhook: ${error}`);
    }
  }

  private async sendSlack(channel: string, message: string, severity: string): Promise<void> {
    const color = {
      info: "#36a64f",
      warning: "#ff9900",
      error: "#ff0000",
      critical: "#8b0000",
    }[severity];

    try {
      // Placeholder for Slack API call
      this.context?.logger.info(
        `Would send to Slack channel ${channel} [${color}]: ${message}`
      );
    } catch (error) {
      this.context?.logger.error(`Failed to send Slack notification: ${error}`);
    }
  }

  private async sendDiscord(webhookUrl: string, message: string, severity: string): Promise<void> {
    const color = {
      info: 3066993,
      warning: 16776960,
      error: 16711680,
      critical: 9109504,
    }[severity];

    try {
      await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          embeds: [
            {
              title: "Claude Status Alert",
              description: message,
              color,
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      });
    } catch (error) {
      this.context?.logger.error(`Failed to send Discord notification: ${error}`);
    }
  }

  async initialize(context: PluginContext): Promise<void> {
    await super.initialize(context);
  }

  async cleanup(): Promise<void> {
    await super.cleanup();
  }

  getStatus() {
    const status = super.getStatus();
    return {
      ...status,
      metrics: {
        uptime: Date.now() - status.lastUpdated.getTime(),
        memoryUsage: process.memoryUsage().heapUsed,
        eventCount: this.notificationCount,
      },
    };
  }

  validateConfig(config: PluginConfig): boolean {
    if (!super.validateConfig(config)) return false;

    const notifConfig = config as NotificationConfig;
    if (notifConfig.settings?.thresholds) {
      const { errorRate, latency, cost } = notifConfig.settings.thresholds;
      if (errorRate !== undefined && (errorRate < 0 || errorRate > 1)) return false;
      if (latency !== undefined && latency < 0) return false;
      if (cost !== undefined && cost < 0) return false;
    }

    return true;
  }
}

export default NotificationPlugin;
