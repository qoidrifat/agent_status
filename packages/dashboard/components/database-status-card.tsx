"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DatabaseStatus } from "@/lib/api";
import {
  Database,
  Cloud,
  HardDrive,
  Plug,
  Activity,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

interface DatabaseStatusCardProps {
  status: DatabaseStatus;
}

export function DatabaseStatusCard({ status }: DatabaseStatusCardProps) {
  const formatBytes = (bytes: number | null) => {
    if (bytes === null || bytes === 0) return "—";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  };

  const formatLatency = (ms: number | null) =>
    ms === null ? "—" : `${ms} ms`;

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  const healthBadge = (() => {
    switch (status.health) {
      case "healthy":
        return { variant: "success" as const, label: "Healthy" };
      case "degraded":
        return { variant: "warning" as const, label: "Degraded" };
      default:
        return { variant: "danger" as const, label: "Down" };
    }
  })();

  const connected = status.connection === "connected";
  const queryOk = status.query === "ok";

  return (
    <Card className="card-elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
              <Database aria-hidden="true" className="h-5 w-5 text-info" />
            </div>
            <span>Database Status</span>
          </CardTitle>
          <Badge variant={healthBadge.variant} dot>
            {healthBadge.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Primary status row */}
        <div className="grid grid-cols-2 gap-3">
          {/* Connection */}
          <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-primary/10">
                <Plug aria-hidden="true" className="h-4 w-4 text-accent-primary" />
              </div>
              <div>
                <div className="text-sm font-medium text-text-primary">
                  Connection
                </div>
                <div className="text-xs text-text-muted capitalize">
                  {status.provider}
                </div>
              </div>
            </div>
            <Badge variant={connected ? "success" : "danger"} dot>
              {connected ? "Connected" : "Disconnected"}
            </Badge>
          </div>

          {/* Query */}
          <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/10">
                <Activity aria-hidden="true" className="h-4 w-4 text-info" />
              </div>
              <div>
                <div className="text-sm font-medium text-text-primary">
                  Query
                </div>
                <div className="text-xs text-text-muted">Probe SELECT</div>
              </div>
            </div>
            <Badge variant={queryOk ? "success" : "danger"} dot>
              {queryOk ? "OK" : "Error"}
            </Badge>
          </div>
        </div>

        {/* Last sync */}
        <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success/10">
              <RefreshCw aria-hidden="true" className="h-4 w-4 text-success" />
            </div>
            <div>
              <div className="text-sm font-medium text-text-primary">
                Last Sync
              </div>
              <div className="text-xs text-text-muted">
                Last reachability check
              </div>
            </div>
          </div>
          <div className="text-right text-sm font-medium text-text-secondary">
            {formatTime(status.lastSync)}
          </div>
        </div>

        {/* Backends */}
        <div className="space-y-3">
          <div className="text-sm font-medium text-text-secondary">
            Backends
          </div>

          {/* Local SQLite */}
          <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-info/10">
                <HardDrive aria-hidden="true" className="h-4 w-4 text-info" />
              </div>
              <div>
                <div className="text-sm font-medium text-text-primary">
                  Local SQLite
                </div>
                <div className="text-xs text-text-muted">
                  {formatBytes(status.local.sizeBytes)} ·{" "}
                  {formatLatency(status.local.latencyMs)}
                </div>
              </div>
            </div>
            <Badge variant={status.local.connected ? "success" : "danger"} dot>
              {status.local.connected ? "Online" : "Offline"}
            </Badge>
          </div>

          {/* Turso */}
          <div className="flex items-center justify-between rounded-lg border border-border-subtle bg-slate-card p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-primary/10">
                <Cloud aria-hidden="true" className="h-4 w-4 text-accent-primary" />
              </div>
              <div>
                <div className="text-sm font-medium text-text-primary">
                  Turso (Remote)
                </div>
                <div className="text-xs text-text-muted">
                  {status.turso.configured
                    ? formatLatency(status.turso.latencyMs)
                    : "Not configured"}
                </div>
              </div>
            </div>
            <Badge
              variant={
                !status.turso.configured
                  ? "default"
                  : status.turso.connected
                    ? "success"
                    : "danger"
              }
              dot
            >
              {!status.turso.configured
                ? "Disabled"
                : status.turso.connected
                  ? "Online"
                  : "Offline"}
            </Badge>
          </div>
        </div>

        {/* Error alert */}
        {(status.local.error ||
          (status.turso.configured && status.turso.error)) && (
          <div className="rounded-lg border border-danger/30 bg-danger-bg/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle aria-hidden="true" className="h-5 w-5 flex-shrink-0 text-danger" />
              <div className="flex-1 space-y-1">
                {status.local.error && (
                  <div
                    className={cn(
                      "text-xs text-danger/90 break-words"
                    )}
                  >
                    Local: {status.local.error}
                  </div>
                )}
                {status.turso.configured && status.turso.error && (
                  <div className="text-xs text-danger/90 break-words">
                    Turso: {status.turso.error}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
