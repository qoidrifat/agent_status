"use client";

import { useEffect, useState } from "react";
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
  Globe
} from "lucide-react";

export default function SettingsPage() {
  const { setLoading } = useDashboardStore();
  const [config, setConfig] = useState<Record<string, unknown> | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);

    try {
      const configData = await getConfig();
      setConfig(configData);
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

  const handleSave = async () => {
    if (!config) return;
    try {
      await updateConfig(config);
      setHasChanges(false);
    } catch (error) {
      console.error("Failed to save config:", error);
    }
  };

  const handleReset = () => {
    void fetchData();
    setHasChanges(false);
  };

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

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
              onClick={() => { void handleSave(); }}
              disabled={!hasChanges}
            >
              <Save aria-hidden="true" className="h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </div>

        {hasChanges && (
          <div className="mb-6">
            <Card className="border-warning bg-warning/5">
              <CardContent className="flex items-center gap-2 py-3">
                <Bell aria-hidden="true" className="h-4 w-4 text-warning" />
                <span className="text-sm text-warning">
                  You have unsaved changes. Click "Save Changes" to apply them.
                </span>
              </CardContent>
            </Card>
          </div>
        )}

        <div className="space-y-6">
          {/* General Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Globe aria-hidden="true" className="h-5 w-5 text-accent-primary" />
                <CardTitle>General Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-text-primary">
                    System Name
                  </label>
                  <input
                    type="text"
                    defaultValue="Agent Status"
                    className="w-full rounded-md border border-border-subtle bg-slate-dark px-3 py-2 text-sm text-text-primary focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                    onChange={() => setHasChanges(true)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-text-primary">
                    Time Zone
                  </label>
                  <select
                    className="w-full rounded-md border border-border-subtle bg-slate-dark px-3 py-2 text-sm text-text-primary focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                    onChange={() => setHasChanges(true)}
                  >
                    <option>UTC</option>
                    <option>America/New_York</option>
                    <option>Europe/London</option>
                    <option>Asia/Tokyo</option>
                  </select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-text-primary">
                  Refresh Interval (seconds)
                </label>
                <input
                  type="number"
                  defaultValue={30}
                  min={5}
                  max={300}
                  className="w-full rounded-md border border-border-subtle bg-slate-dark px-3 py-2 text-sm text-text-primary focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                  onChange={() => setHasChanges(true)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Storage Settings */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Database aria-hidden="true" className="h-5 w-5 text-info" />
                <CardTitle>Storage Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-text-primary">
                  Data Retention Period (days)
                </label>
                <input
                  type="number"
                  defaultValue={90}
                  min={1}
                  max={365}
                  className="w-full rounded-md border border-border-subtle bg-slate-dark px-3 py-2 text-sm text-text-primary focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                  onChange={() => setHasChanges(true)}
                />
                <p className="text-xs text-text-muted">
                  Data older than this will be automatically archived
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
                    defaultChecked
                    onChange={() => setHasChanges(true)}
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-dark after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border-subtle after:bg-white after:transition-all after:content-[''] peer-checked:bg-accent-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-primary"></div>
                </label>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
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
                    defaultChecked
                    onChange={() => setHasChanges(true)}
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-dark after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border-subtle after:bg-white after:transition-all after:content-[''] peer-checked:bg-accent-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-primary"></div>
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
                    onChange={() => setHasChanges(true)}
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-dark after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border-subtle after:bg-white after:transition-all after:content-[''] peer-checked:bg-accent-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-primary"></div>
                </label>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-text-primary">
                  Alert Threshold
                </label>
                <select
                  className="w-full rounded-md border border-border-subtle bg-slate-dark px-3 py-2 text-sm text-text-primary focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                  onChange={() => setHasChanges(true)}
                >
                  <option>All Alerts</option>
                  <option>Warning and Above</option>
                  <option>Critical Only</option>
                </select>
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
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
                    defaultChecked
                    onChange={() => setHasChanges(true)}
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-dark after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border-subtle after:bg-white after:transition-all after:content-[''] peer-checked:bg-accent-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-primary"></div>
                </label>
              </div>
            </CardContent>
          </Card>

          {/* API Keys */}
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
                <div className="flex items-center justify-between rounded-md border border-border-subtle bg-slate-dark p-3">
                  <div>
                    <div className="text-sm font-medium text-text-primary">
                      Production API Key
                    </div>
                    <div className="font-mono text-xs text-text-muted">
                      sk_prod_••••••••••••••••
                    </div>
                  </div>
                  <Button variant="danger" size="sm">
                    Revoke
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Palette aria-hidden="true" className="h-5 w-5 text-accent-primary" />
                <CardTitle>Appearance</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-text-primary">
                  Theme
                </label>
                <select
                  className="w-full rounded-md border border-border-subtle bg-slate-dark px-3 py-2 text-sm text-text-primary focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                  onChange={() => setHasChanges(true)}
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
                    onChange={() => setHasChanges(true)}
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-dark after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border-subtle after:bg-white after:transition-all after:content-[''] peer-checked:bg-accent-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-accent-primary"></div>
                </label>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
