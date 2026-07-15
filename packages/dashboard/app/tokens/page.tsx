"use client";

import { useMemo, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getTokenMetrics } from "@/lib/api";
import { TokenUsageCard } from "@/components/token-usage-card";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Coins, TrendingUp, DollarSign, Zap } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { formatCompactNumber } from "@/lib/utils";

export default function TokensPage() {
  const {
    tokens,
    selectedTimeRange,
    setTokens,
    setLoading,
    isLoading,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const triggerRefresh = useDashboardStore((s) => s.triggerRefresh);

  const handleRefresh = () => {
    setIsRefreshing(true);
    triggerRefresh();
    setTimeout(() => setIsRefreshing(false), 2000);
  };

  const totalTokens = tokens?.totalTokens ?? 0;
  const inputPercent = totalTokens > 0 ? ((tokens?.inputTokens ?? 0) / totalTokens) * 100 : 50;
  const outputPercent = totalTokens > 0 ? ((tokens?.outputTokens ?? 0) / totalTokens) * 100 : 50;
  const avgCostPerToken = totalTokens > 0 ? (tokens?.totalCost ?? 0) / totalTokens : 0;

  // Efficiency Score: output-to-total token ratio tells us how much
  // generation we get per input prompt. 30%+ output = excellent, <10% = poor.
  const efficiencyScore = useMemo(() => {
    if (!tokens || tokens.totalTokens === 0) return null;
    const outputRatio = tokens.outputTokens / tokens.totalTokens;
    // Normalize so 30% output = 100%, 15% = 50%, 5% ≈ 17%
    return Math.round(Math.min(100, (outputRatio / 0.3) * 100));
  }, [tokens]);

  const efficiencyGrade = useMemo(() => {
    if (efficiencyScore === null) return { variant: 'default' as const, label: '—' };
    if (efficiencyScore >= 80) return { variant: 'success' as const, label: 'Excellent' };
    if (efficiencyScore >= 60) return { variant: 'info' as const, label: 'Good' };
    if (efficiencyScore >= 40) return { variant: 'warning' as const, label: 'Fair' };
    return { variant: 'danger' as const, label: 'Poor' };
  }, [efficiencyScore]);

  return (
    <div className="h-full">
      <TopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <div className="p-5">
                {/* Page Header */}
        <div className="mb-5">
          <h1 className="text-h1 mb-2">Token Usage & Cost</h1>
          <p className="text-body text-text-secondary">
            Track token consumption and optimize AI model costs
          </p>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Tokens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {formatCompactNumber(totalTokens)}
                </div>
                <Coins aria-hidden="true" className="h-8 w-8 text-accent-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Cost
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  ${tokens?.totalCost.toFixed(2) || "0.00"}
                </div>
                <DollarSign aria-hidden="true" className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Cost per 1K Tokens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  ${(avgCostPerToken * 1000).toFixed(4)}
                </div>
                <Zap aria-hidden="true" className="h-8 w-8 text-warning" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Efficiency Score
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className={`text-3xl font-bold ${efficiencyGrade.variant === 'success' ? 'text-success' : efficiencyGrade.variant === 'info' ? 'text-info' : efficiencyGrade.variant === 'warning' ? 'text-warning' : 'text-text-muted'}`}>
                  {efficiencyScore !== null ? `${efficiencyScore}%` : '—'}
                </div>
                <Badge variant={efficiencyGrade.variant} dot>{efficiencyGrade.label}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Token Distribution */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Token Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-text-primary">
                        Input Tokens
                      </span>
                      <Badge variant="info">{formatCompactNumber(tokens?.inputTokens || 0)}</Badge>
                    </div>
                    <span className="text-sm text-text-muted">
                      {inputPercent.toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={inputPercent} className="h-2" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-text-primary">
                        Output Tokens
                      </span>
                      <Badge variant="accent">{formatCompactNumber(tokens?.outputTokens || 0)}</Badge>
                    </div>
                    <span className="text-sm text-text-muted">
                      {outputPercent.toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={outputPercent} className="h-2" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cost Breakdown */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Cost Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="space-y-2">
                  <div className="text-sm text-text-muted">Input Cost</div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-2xl font-bold text-text-primary">
                      ${tokens && totalTokens > 0 ? ((tokens.inputTokens / totalTokens) * tokens.totalCost).toFixed(2) : "0.00"}
                    </div>
                    <span className="text-sm text-text-muted">
                      ({inputPercent.toFixed(0)}%)
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-text-muted">Output Cost</div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-2xl font-bold text-text-primary">
                      ${tokens && totalTokens > 0 ? ((tokens.outputTokens / totalTokens) * tokens.totalCost).toFixed(2) : "0.00"}
                    </div>
                    <span className="text-sm text-text-muted">
                      ({outputPercent.toFixed(0)}%)
                    </span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-text-muted">Projected Monthly</div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-2xl font-bold text-warning">
                      ${tokens ? (tokens.totalCost * 30).toFixed(2) : "0.00"}
                    </div>
                    <TrendingUp aria-hidden="true" className="h-4 w-4 text-warning" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Models by Usage */}
        {tokens && (
          <TokenUsageCard
            totalTokens={tokens.totalTokens}
            inputTokens={tokens.inputTokens}
            outputTokens={tokens.outputTokens}
            totalCost={tokens.totalCost}
            avgCostPerRequest={tokens.avgCostPerRequest}
            topModels={tokens.topModels}
          />
        )}
              </div>
    </div>
  );
}
