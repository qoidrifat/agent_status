"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Coins, TrendingUp, DollarSign, Activity, Zap } from "lucide-react";

interface TokenUsageCardProps {
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
  avgCostPerRequest: number;
  topModels: Array<{
    name: string;
    tokens: number;
    cost: number;
    percentage: number;
  }>;
}

export function TokenUsageCard({
  totalTokens,
  inputTokens,
  outputTokens,
  totalCost,
  avgCostPerRequest,
  topModels,
}: TokenUsageCardProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toString();
  };

  const formatCost = (cost: number) => {
    return `$${cost.toFixed(4)}`;
  };

  const inputPercentage = totalTokens > 0 ? (inputTokens / totalTokens) * 100 : 0;
  const outputPercentage = totalTokens > 0 ? (outputTokens / totalTokens) * 100 : 0;

  return (
    <Card className="card-elevated">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10">
              <Coins aria-hidden="true" className="h-5 w-5 text-warning" />
            </div>
            <span>Token Usage</span>
          </CardTitle>
          <Badge variant="warning" className="gap-1.5">
            <DollarSign aria-hidden="true" className="h-3 w-3" />
            {formatCost(totalCost)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Total Tokens Overview */}
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-sm text-text-muted">Total Tokens</div>
              <div className="mt-1 text-3xl font-bold text-text-primary">
                {formatNumber(totalTokens)}
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-text-muted">Avg Cost/Request</div>
              <div className="mt-1 text-2xl font-bold text-warning">
                {formatCost(avgCostPerRequest)}
              </div>
            </div>
          </div>
        </div>

        {/* Input/Output Breakdown */}
        <div className="space-y-3">
          <div className="text-sm font-medium text-text-secondary">
            Token Distribution
          </div>
          
          {/* Input Tokens */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Activity aria-hidden="true" className="h-4 w-4 text-info" />
                <span className="text-text-secondary">Input Tokens</span>
              </div>
              <span className="font-semibold text-text-primary">
                {formatNumber(inputTokens)} ({inputPercentage.toFixed(1)}%)
              </span>
            </div>
            <Progress value={inputPercentage} variant="info" className="h-2" />
          </div>

          {/* Output Tokens */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Zap aria-hidden="true" className="h-4 w-4 text-accent-primary" />
                <span className="text-text-secondary">Output Tokens</span>
              </div>
              <span className="font-semibold text-text-primary">
                {formatNumber(outputTokens)} ({outputPercentage.toFixed(1)}%)
              </span>
            </div>
            <Progress value={outputPercentage} variant="default" className="h-2" />
          </div>
        </div>

        {/* Top Models by Usage */}
        <div className="space-y-3">
          <div className="text-sm font-medium text-text-secondary">
            Top Models by Token Usage
          </div>
          
          <div className="space-y-2">
            {topModels.map((model, index) => (
              <div
                key={`${model.name}-${index}`}
                className="group rounded-lg border border-border-subtle bg-slate-card p-3 transition-all duration-250 interactive-card hover:shadow-md"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "flex h-6 w-6 items-center justify-center rounded text-xs font-bold",
                      index === 0 && "bg-warning/20 text-warning",
                      index === 1 && "bg-info/20 text-info",
                      index === 2 && "bg-accent-primary/20 text-accent-primary",
                      index > 2 && "bg-slate-dark text-text-muted"
                    )}>
                      {index + 1}
                    </div>
                    <span className="text-sm font-medium text-text-primary">
                      {model.name}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-text-primary">
                      {formatNumber(model.tokens)}
                    </div>
                    <div className="text-xs text-text-muted">
                      {formatCost(model.cost)}
                    </div>
                  </div>
                </div>
                <div className="space-y-1">
                  <Progress value={model.percentage} className="h-1.5" />
                  <div className="text-xs text-text-muted">
                    {model.percentage.toFixed(1)}% of total usage
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cost Trend */}
        <div className="rounded-lg border border-border-subtle bg-slate-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                <TrendingUp aria-hidden="true" className="h-5 w-5 text-success" />
              </div>
              <div>
                <div className="text-sm font-medium text-text-primary">
                  Cost Efficiency
                </div>
                <div className="text-xs text-text-muted">
                  Optimized token usage
                </div>
              </div>
            </div>
            <Badge variant="success" dot>
              Efficient
            </Badge>
          </div>
        </div>

        {/* Empty State */}
        {topModels.length === 0 && (
          <div className="empty-state py-8">
            <Coins aria-hidden="true" className="empty-state-icon" />
            <div className="empty-state-title">No token usage data</div>
            <div className="empty-state-description">
              Token usage metrics will appear here once API calls are made
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}