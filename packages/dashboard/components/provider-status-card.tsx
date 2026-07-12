"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Server, CheckCircle2, AlertTriangle, XCircle, Clock, TrendingUp, ExternalLink, Trash2 } from "lucide-react";

interface Provider {
  id: string;
  name: string;
  status: "healthy" | "degraded" | "down";
  responseTime: number;
  uptime: number;
  lastChecked: Date;
  errorRate: number;
}

interface ProviderStatusCardProps {
  providers: Provider[];
  onDelete?: (providerId: string, providerName: string) => void;
}

export function ProviderStatusCard({ providers, onDelete }: ProviderStatusCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const healthyCount = providers.filter((p) => p.status === "healthy").length;
  const degradedCount = providers.filter((p) => p.status === "degraded").length;
  const downCount = providers.filter((p) => p.status === "down").length;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-success" />;
      case "degraded":
        return <AlertTriangle aria-hidden="true" className="h-4 w-4 text-warning" />;
      case "down":
        return <XCircle aria-hidden="true" className="h-4 w-4 text-danger" />;
      default:
        return <Server aria-hidden="true" className="h-4 w-4 text-text-muted" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "healthy":
        return <Badge variant="success" dot>Healthy</Badge>;
      case "degraded":
        return <Badge variant="warning" dot>Degraded</Badge>;
      case "down":
        return <Badge variant="danger" dot>Down</Badge>;
      default:
        return <Badge variant="default">Unknown</Badge>;
    }
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  return (
    <Card className="card-elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
              <Server aria-hidden="true" className="h-5 w-5 text-info" />
            </div>
            <span>API Providers</span>
          </CardTitle>
          <span className="text-sm text-text-muted">
            {providers.length} total
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-success/20 bg-success-bg/10 p-4 text-center">
            <div className="text-3xl font-bold text-success">{healthyCount}</div>
            <div className="mt-1 text-xs font-medium text-success/80">Healthy</div>
          </div>
          <div className="rounded-lg border border-warning/20 bg-warning-bg/10 p-4 text-center">
            <div className="text-3xl font-bold text-warning">{degradedCount}</div>
            <div className="mt-1 text-xs font-medium text-warning/80">Degraded</div>
          </div>
          <div className="rounded-lg border border-danger/20 bg-danger-bg/10 p-4 text-center">
            <div className="text-3xl font-bold text-danger">{downCount}</div>
            <div className="mt-1 text-xs font-medium text-danger/80">Down</div>
          </div>
        </div>

        {/* Provider List */}
        <div className="space-y-3">
          {providers.map((provider) => (
            <div
              key={provider.id}
              className="group rounded-lg border border-border-subtle bg-slate-card p-4 transition-all duration-250 interactive-card hover:shadow-md"
            >
              {/* Provider Header */}
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getStatusIcon(provider.status)}
                  <Link
                    href={`/providers/${provider.id}`}
                    className="font-semibold text-text-primary hover:text-accent-primary transition-colors duration-150 flex items-center gap-1.5"
                  >
                    {provider.name}
                    <ExternalLink aria-hidden="true" className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity duration-250" />
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(provider.status)}
                  {onDelete && (
                    <>
                      {confirmingDelete === provider.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="danger"
                            size="sm"
                            className="h-7 text-xs px-2"
                            onClick={() => {
                              onDelete(provider.id, provider.name);
                              setConfirmingDelete(null);
                            }}
                          >
                            Confirm
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs px-2"
                            onClick={() => setConfirmingDelete(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity duration-250 text-text-muted hover:text-danger"
                          onClick={() => setConfirmingDelete(provider.id)}
                          title="Delete provider"
                          aria-label="Delete provider"
                        >
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="mb-3 grid grid-cols-3 gap-4">
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-text-muted">
                    <Clock aria-hidden="true" className="h-3 w-3" />
                    Response Time
                  </div>
                  <div className="text-sm font-semibold text-text-primary">
                    {formatDuration(provider.responseTime)}
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-text-muted">
                    <TrendingUp aria-hidden="true" className="h-3 w-3" />
                    Uptime
                  </div>
                  <div className="text-sm font-semibold text-text-primary">
                    {provider.uptime.toFixed(2)}%
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-text-muted">
                    <AlertTriangle aria-hidden="true" className="h-3 w-3" />
                    Error Rate
                  </div>
                  <div className="text-sm font-semibold text-text-primary">
                    {(provider.errorRate * 100).toFixed(2)}%
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1.5">
                <Progress value={provider.uptime} className="h-1.5" />
                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span>Availability</span>
                  <span>{provider.uptime.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {providers.length === 0 && (
          <div className="empty-state py-12">
            <Server aria-hidden="true" className="empty-state-icon" />
            <div className="empty-state-title">No providers configured</div>
            <div className="empty-state-description">
              Add your first API provider to start monitoring activity
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
