"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Cpu, Zap, TrendingUp, DollarSign, Activity, Edit3, Coins } from "lucide-react";

export interface Model {
  id: string;
  name: string;
  provider: string;
  requestCount: number;
  avgLatency: number;
  successRate: number;
  tokenUsage: number;
  cost: number;
  inputCost?: number;
  outputCost?: number;
}

interface ModelPerformanceCardProps {
  models: Model[];
  onEdit?: (model: Model) => void;
}

export function ModelPerformanceCard({ models, onEdit }: ModelPerformanceCardProps) {
  const totalRequests = models.reduce((sum, m) => sum + m.requestCount, 0);
  const avgSuccessRate = models.length > 0
    ? models.reduce((sum, m) => sum + m.successRate, 0) / models.length
    : 0;

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatCost = (cost: number) => {
    if (cost === 0) return "$0";
    if (cost < 0.0001) return `$${cost.toExponential(2)}`;
    return `$${cost.toFixed(4)}`;
  };

  const getPerformanceColor = (latency: number) => {
    if (latency < 500) return "text-success";
    if (latency < 1000) return "text-info";
    if (latency < 2000) return "text-warning";
    return "text-danger";
  };

  return (
    <Card className="card-elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-primary/10">
              <Cpu aria-hidden="true" className="h-5 w-5 text-accent-primary" />
            </div>
            <span>Model Performance</span>
          </CardTitle>
          <span className="text-sm text-text-muted">
            {models.length} models
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-border-subtle bg-slate-card p-4">
            <div className="mb-1 flex items-center gap-2 text-xs text-text-muted">
              <Activity aria-hidden="true" className="h-3 w-3" />
              Total Requests
            </div>
            <div className="text-2xl font-bold text-text-primary">
              {formatNumber(totalRequests)}
            </div>
          </div>
          <div className="rounded-lg border border-border-subtle bg-slate-card p-4">
            <div className="mb-1 flex items-center gap-2 text-xs text-text-muted">
              <TrendingUp aria-hidden="true" className="h-3 w-3" />
              Avg Success Rate
            </div>
            <div className="text-2xl font-bold text-success">
              {avgSuccessRate.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Model List */}
        <div className="space-y-3">
          {models.map((model) => (
            <div
              key={model.id}
              className="group rounded-lg border border-border-subtle bg-slate-card p-4 transition-all duration-250 interactive-card hover:shadow-md"
            >
              {/* Model Header */}
              <div className="mb-3 flex items-center justify-between">
                <div className="space-y-1">
                  <div className="font-semibold text-text-primary">
                    {model.name}
                  </div>
                  <div className="text-xs text-text-muted">{model.provider}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent" className="text-xs">
                    {formatNumber(model.requestCount)} requests
                  </Badge>
                  {onEdit && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity duration-250"
                      onClick={() => onEdit(model)}
                      title="Edit model"
                      aria-label="Edit model"
                    >
                      <Edit3 aria-hidden="true" className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <div className="mb-1 flex items-center gap-1 text-xs text-text-muted">
                    <Zap aria-hidden="true" className="h-3 w-3" />
                    Latency
                  </div>
                  <div className={cn("text-sm font-semibold", getPerformanceColor(model.avgLatency))}>
                    {model.avgLatency}ms
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center gap-1 text-xs text-text-muted">
                    <TrendingUp aria-hidden="true" className="h-3 w-3" />
                    Success
                  </div>
                  <div className="text-sm font-semibold text-success">
                    {model.successRate.toFixed(1)}%
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center gap-1 text-xs text-text-muted">
                    <Activity aria-hidden="true" className="h-3 w-3" />
                    Tokens
                  </div>
                  <div className="text-sm font-semibold text-text-primary">
                    {formatNumber(model.tokenUsage)}
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex items-center gap-1 text-xs text-text-muted">
                    <DollarSign aria-hidden="true" className="h-3 w-3" />
                    Cost
                  </div>
                  <div className="text-sm font-semibold text-text-primary">
                    {formatCost(model.cost)}
                  </div>
                </div>
              </div>

              {/* Cost Estimation Row */}
              {(model.inputCost !== undefined || model.outputCost !== undefined || model.requestCount > 0) && (
                <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg bg-slate-dark/50 px-3 py-2">
                  <Coins aria-hidden="true" className="h-3.5 w-3.5 text-text-muted shrink-0" />

                  {/* Per-token pricing */}
                  {(model.inputCost !== undefined || model.outputCost !== undefined) && (
                    <>
                      <span className="text-xs text-text-muted">
                        Input: <span className="font-medium text-text-secondary">{formatCost(model.inputCost ?? 0)}/tok</span>
                      </span>
                      <span className="text-xs text-text-muted">
                        Output: <span className="font-medium text-text-secondary">{formatCost(model.outputCost ?? 0)}/tok</span>
                      </span>
                    </>
                  )}

                  {/* Estimated cost & tokens per request */}
                  {(model.requestCount > 0) && (
                    <>
                      <span className="hidden sm:inline text-text-muted">·</span>
                      <span className="text-xs text-text-muted whitespace-nowrap">
                        <span className="font-medium text-text-secondary">{formatCost(model.cost / model.requestCount)}</span>/req
                      </span>
                      <span className="text-xs text-text-muted whitespace-nowrap">
                        <span className="font-medium text-text-secondary">{formatNumber(Math.round(model.tokenUsage / model.requestCount))}</span> tok/req
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Success Rate Progress */}
              <div className="space-y-1.5">
                <Progress value={model.successRate} className="h-1.5" />
                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span>Success Rate</span>
                  <span>{model.successRate.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {models.length === 0 && (
          <div className="empty-state py-12">
            <Cpu aria-hidden="true" className="empty-state-icon" />
            <div className="empty-state-title">No model data available</div>
            <div className="empty-state-description">
              Model performance metrics will appear here once monitoring begins
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
