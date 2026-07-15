"use client";

import { useCallback, useEffect, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getConfig, updateConfig } from "@/lib/api";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Save,
  RotateCcw,
  Database,
  Bell,
  Shield,
  Palette,
  Key,
  Globe,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SettingsFormState {
  // General
  systemName: string;
  timezone: string;
  refreshInterval: number;
  // Storage
  retentionDays: number;
  autoCleanup: boolean;
  // Notifications
  emailNotifications: boolean;
  slackNotifications: boolean;
  alertThreshold: string;
  // Security
  apiKeyRotation: boolean;
  // Appearance
  theme: string;
  compactMode: boolean;
}

const DEFAULTS: SettingsFormState = {
  systemName: "Agent Status",
  timezone: "UTC",
  refreshInterval: 30,
  retentionDays: 90,
  autoCleanup: true,
  emailNotifications: true,
  slackNotifications: false,
  alertThreshold: "All Alerts",
  apiKeyRotation: true,
  theme: "Dark (Default)",
  compactMode: false,
};

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

/**
 * Extract form state from the backend config object.
 * Falls back to DEFAULTS for any missing key.
 */
function formFromConfig(
  config: Record<string, unknown>,
  prev: SettingsFormState,
): SettingsFormState {
  const providers = (config.providers as Record<string, unknown>) ?? {};
  const storage = (config.storage as Record<string, unknown>) ?? {};
  const monitor = (config.monitoring as Record<string, unknown>) ?? {};
  const plugins = (config.plugins as Record<string, unknown>) ?? {};

  return {
    systemName: (providers.systemName as string) ?? prev.systemName,
    timezone: (providers.timezone as string) ?? prev.timezone,
    refreshInterval:
      (monitor.refreshInterval as number) ?? prev.refreshInterval,
    retentionDays: (storage.retentionDays as number) ?? prev.retentionDays,
    autoCleanup: (storage.autoCleanup as boolean) ?? prev.autoCleanup,
    emailNotifications:
      (providers.emailNotifications as boolean) ?? prev.emailNotifications,
    slackNotifications:
      (providers.slackNotifications as boolean) ?? prev.slackNotifications,
    alertThreshold:
      (monitor.alertThreshold as string) ?? prev.alertThreshold,
    apiKeyRotation:
      (providers.apiKeyRotation as boolean) ?? prev.apiKeyRotation,
    theme: (providers.theme as string) ?? prev.theme,
    compactMode: (providers.compactMode as boolean) ?? prev.compactMode,
  };
}

/**
 * Build the AppConfig payload (4 sections) from the flat form state.
 */
function formToConfig(form: SettingsFormState): Record<string, unknown> {
  return {
    providers: {
      systemName: form.systemName,
      timezone: form.timezone,
      emailNotifications: form.emailNotifications,
      slackNotifications: form.slackNotifications,
      apiKeyRotation: form.apiKeyRotation,
      theme: form.theme,
      compactMode: form.compactMode,
    },
    storage: {
      retentionDays: form.retentionDays,
      autoCleanup: form.autoCleanup,
    },
    monitoring: {
      refreshInterval: form.refreshInterval,
      alertThreshold: form.alertThreshold,
    },
    plugins: {},
  };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function SettingsPage() {
  const { setLoading } = useDashboardStore();
  const [form, setForm] = useState<SettingsFormState>(DEFAULTS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);

    try {
      const configData = await getConfig();
      setForm((prev) => formFromConfig(configData, prev));
    } catch (error) {
      console.error("Failed to fetch config:", error);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    void fetchData();
    setTimeout(() => setIsRefreshing(false), 2000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    setSaveStatus("saving");
    try {
      await updateConfig(formToConfig(form));
      setHasChanges(false);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2500);
    } catch (error) {
      console.error("Failed to save config:", error);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 4000);
    }
  };

  const handleReset = () => {
    void fetchData();
    setHasChanges(false);
  };

  /** Generic updater for any form field. */
  const update = <K extends keyof SettingsFormState>(
    key: K,
    value: SettingsFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  // Shared input class
  const inputCls =
    "w-full rounded-lg border border-border-subtle bg-slate-dark px-3 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-colors duration-150 focus:border-accent-primary focus:ring-1 focus:ring-accent-primary";
  const toggleCls =
    "peer h-6 w-11 rounded-full bg-slate-dark after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border-subtle after:bg-white after:transition-all after:content-[''] peer-checked:bg-accent-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-primary";

  return (
    <div className="h-full">
      <TopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <div className="p-5">
        {/* Page Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-h1 mb-2">Settings</h1>
            <p className="text-body text-text-secondary">
              Configure system preferences and integrations
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              className="gap-2"
              onClick={handleReset}
              disabled={!hasChanges}
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Reset
            </Button>
            <Button
              variant="primary"
              className="gap-2"
              onClick={() => {
                void handleSave();
              }}
              disabled={hasChanges === false || saveStatus === "saving"}
            >
              {saveStatus === "saving" ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-deep-space border-t-transparent motion-reduce:animate-none" />
                  Saving...
                </>
              ) : saveStatus === "saved" ? (
                <>
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  Saved
                </>
              ) : (
                <>
                  <Save aria-hidden="true" className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Status banners */}
        {hasChanges && (
          <div className="mb-6 animate-fade-in">
            <Card className="border-warning/30 bg-warning-bg/10">
              <CardContent className="flex items-center gap-2 py-3">
                <Bell aria-hidden="true" className="h-4 w-4 text-warning" />
                <span className="text-sm text-warning">
                  You have unsaved changes. Click &ldquo;Save Changes&rdquo; to
                  apply them.
                </span>
              </CardContent>
            </Card>
          </div>
        )}

        {saveStatus === "saved" && (
          <div className="mb-6 animate-fade-in">
            <Card className="border-success/30 bg-success-bg/10">
              <CardContent className="flex items-center gap-2 py-3">
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 text-success"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span className="text-sm text-success">
                  Settings saved successfully.
                </span>
              </CardContent>
            </Card>
          </div>
        )}

        {saveStatus === "error" && (
          <div className="mb-6 animate-fade-in">
            <Card className="border-danger/30 bg-danger-bg/10">
              <CardContent className="flex items-center gap-2 py-3">
                <Bell aria-hidden="true" className="h-4 w-4 text-danger" />
                <span className="text-sm text-danger">
                  Failed to save settings. Please try again.
                </span>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="space-y-6">
          {/* ===== General Settings ===== */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Globe aria-hidden="true" className="h-5 w-5 text-accent-primary" />
                <CardTitle>General Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-text-primary">
                    System Name
                  </label>
                  <input
                    type="text"
                    value={form.systemName}
                    onChange={(e) => update("systemName", e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-text-primary">
                    Time Zone
                  </label>
                  <select
                    value={form.timezone}
                    onChange={(e) => update("timezone", e.target.value)}
                    className={inputCls}
                  >
                    <option>UTC</option>
                    <option>America/New_York</option>
                    <option>Europe/London</option>
                    <option>Asia/Tokyo</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-primary">
                  Refresh Interval (seconds)
                </label>
                <input
                  type="number"
                  value={form.refreshInterval}
                  onChange={(e) =>
                    update("refreshInterval", Math.max(5, Number(e.target.value) || 30))
                  }
                  min={5}
                  max={300}
                  className={inputCls}
                />
              </div>
            </CardContent>
          </Card>

          {/* ===== Storage Settings ===== */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database aria-hidden="true" className="h-5 w-5 text-info" />
                <CardTitle>Storage Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-primary">
                  Data Retention Period (days)
                </label>
                <input
                  type="number"
                  value={form.retentionDays}
                  onChange={(e) =>
                    update("retentionDays", Math.max(1, Number(e.target.value) || 90))
                  }
                  min={1}
                  max={365}
                  className={inputCls}
                />
                <p className="text-xs text-text-muted">
                  Data older than this will be automatically archived.
                </p>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-text-primary">
                    Auto-cleanup
                  </div>
                  <p className="text-xs text-text-muted">
                    Automatically remove old data
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={form.autoCleanup}
                    onChange={(e) =>
                      update("autoCleanup", e.target.checked)
                    }
                  />
                  <div className={toggleCls} />
                </label>
              </div>
            </CardContent>
          </Card>

          {/* ===== Notification Settings ===== */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell aria-hidden="true" className="h-5 w-5 text-warning" />
                <CardTitle>Notification Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-text-primary">
                    Email Notifications
                  </div>
                  <p className="text-xs text-text-muted">
                    Receive alerts via email
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={form.emailNotifications}
                    onChange={(e) =>
                      update("emailNotifications", e.target.checked)
                    }
                  />
                  <div className={toggleCls} />
                </label>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-text-primary">
                    Slack Notifications
                  </div>
                  <p className="text-xs text-text-muted">
                    Send alerts to Slack
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={form.slackNotifications}
                    onChange={(e) =>
                      update("slackNotifications", e.target.checked)
                    }
                  />
                  <div className={toggleCls} />
                </label>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-primary">
                  Alert Threshold
                </label>
                <select
                  value={form.alertThreshold}
                  onChange={(e) => update("alertThreshold", e.target.value)}
                  className={inputCls}
                >
                  <option>All Alerts</option>
                  <option>Warning and Above</option>
                  <option>Critical Only</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* ===== Security Settings ===== */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield aria-hidden="true" className="h-5 w-5 text-success" />
                <CardTitle>Security Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-text-primary">
                    Two-Factor Authentication
                  </div>
                  <p className="text-xs text-text-muted">
                    Add an extra layer of security
                  </p>
                </div>
                <Badge variant="success">Enabled</Badge>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-text-primary">
                    API Key Rotation
                  </div>
                  <p className="text-xs text-text-muted">
                    Automatically rotate API keys
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={form.apiKeyRotation}
                    onChange={(e) =>
                      update("apiKeyRotation", e.target.checked)
                    }
                  />
                  <div className={toggleCls} />
                </label>
              </div>
            </CardContent>
          </Card>

          {/* ===== API Keys ===== */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Key aria-hidden="true" className="h-5 w-5 text-accent-primary" />
                  <CardTitle>API Keys</CardTitle>
                </div>
                <Button variant="secondary" size="sm" className="gap-2">
                  <Key aria-hidden="true" className="h-4 w-4" />
                  Generate New Key
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-dark p-3">
                  <div>
                    <div className="text-sm font-medium text-text-primary">
                      Production API Key
                    </div>
                    <div className="font-mono text-xs text-text-muted">
                      sk_prod_&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;
                    </div>
                  </div>
                  <Button variant="danger" size="sm">
                    Revoke
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ===== Appearance ===== */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Palette aria-hidden="true" className="h-5 w-5 text-accent-primary" />
                <CardTitle>Appearance</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-text-primary">
                  Theme
                </label>
                <select
                  value={form.theme}
                  onChange={(e) => update("theme", e.target.value)}
                  className={inputCls}
                >
                  <option>Dark (Default)</option>
                  <option>Light</option>
                  <option>Auto</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-text-primary">
                    Compact Mode
                  </div>
                  <p className="text-xs text-text-muted">
                    Reduce spacing for more content
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={form.compactMode}
                    onChange={(e) => update("compactMode", e.target.checked)}
                  />
                  <div className={toggleCls} />
                </label>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
