"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Activity,
  Server,
  Database,
  AlertCircle,
  Zap,
  Cpu,
  TrendingUp,
} from "lucide-react";

interface HealthScoreCardProps {
  overall: number;
  providers: number;
  models: number;
  storage: number;
  errors: number;
  latency: number;
}

export function HealthScoreCard({
  overall,
  providers,
  models,
  storage,
  errors,
  latency,
}: HealthScoreCardProps) {
  const [lastUpdated, setLastUpdated] = useState<string>("");

  useEffect(() => {
    setLastUpdated(new Date().toLocaleTimeString());
  }, [overall, providers, models, storage, errors, latency]);

  const getHealthStatus = (score: number) => {
    if (score >= 90) return { label: "Excellent", variant: "success" as const };
    if (score >= 70) return { label: "Healthy", variant: "info" as const };
    if (score >= 50) return { label: "Warning", variant: "warning" as const };
    return { label: "Critical", variant: "danger" as const };
  };

  const getHealthColor = (score: number) => {
    if (score >= 90) return "text-success";
    if (score >= 70) return "text-info";
    if (score >= 50) return "text-warning";
    return "text-danger";
  };

  const status = getHealthStatus(overall);

  const metrics = [
    {
      label: "Providers",
      score: providers,
      icon: Server,
    },
    {
      label: "Models",
      score: models,
      icon: Cpu,
    },
    {
      label: "Storage",
      score: storage,
      icon: Database,
    },
    {
      label: "Errors",
      score: errors,
      icon: AlertCircle,
    },
    {
      label: "Latency",
      score: latency,
      icon: Zap,
    },
  ];

  return (
    <Card className="card-elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-primary/10">
              <Activity aria-hidden="true" className="h-5 w-5 text-accent-primary" />
            </div>
            <span>System Health</span>
          </CardTitle>
          <Badge variant={status.variant} dot>
            {status.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* Overall Health Score */}
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div className="flex items-center gap-3">
              <TrendingUp aria-hidden="true" className={cn("h-5 w-5", getHealthColor(overall))} />
              <span className="text-sm font-medium text-text-secondary">
                Overall Health Score
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className={cn("text-5xl font-bold", getHealthColor(overall))}>
                {overall}
              </span>
              <span className="text-lg text-text-muted">/100</span>
            </div>
          </div>
          <Progress value={overall} className="h-3" />
        </div>

        {/* Individual Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            const metricStatus = getHealthStatus(metric.score);
            
            return (
              <div
                key={metric.label}
                className="group relative overflow-hidden rounded-lg border border-border-subtle bg-slate-card p-4 transition-all duration-250 interactive-card hover:shadow-md"
              >
                <div className="space-y-3">
                  {/* Icon & Label */}
                  <div className="flex items-center justify-between">
                    <Icon aria-hidden="true" className={cn("h-4 w-4", getHealthColor(metric.score))} />
                    <Badge variant={metricStatus.variant} className="text-[10px] px-1.5 py-0">
                      {metricStatus.label}
                    </Badge>
                  </div>
                  
                  {/* Score */}
                  <div className="space-y-1">
                    <div className={cn("text-2xl font-bold", getHealthColor(metric.score))}>
                      {metric.score}
                    </div>
                    <div className="text-xs font-medium text-text-muted">
                      {metric.label}
                    </div>
                  </div>
                  
                  {/* Mini Progress */}
                  <Progress value={metric.score} className="h-1" />
                </div>

                {/* Hover Gradient */}
                <div className="absolute inset-0 -z-10 opacity-0 transition-opacity duration-250 group-hover:opacity-100">
                  <div className="gradient-subtle h-full w-full" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-success" />
              <span className="text-text-muted">Excellent (90+)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-info" />
              <span className="text-text-muted">Healthy (70-89)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-warning" />
              <span className="text-text-muted">Warning (50-69)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-danger" />
              <span className="text-text-muted">Critical (&lt;50)</span>
            </div>
          </div>
          <span className="text-text-muted">
            Last updated: {lastUpdated}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}