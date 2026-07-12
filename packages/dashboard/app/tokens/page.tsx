"use client";

import { useEffect, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getTokenMetrics } from "@/lib/api";
import { TokenUsageCard } from "@/components/token-usage-card";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Coins, TrendingUp, DollarSign, Zap } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { formatCompactNumber } from "@/lib/utils";
import { PageSkeleton } from "@/components/page-skeleton";

export default function TokensPage() {
  const {
    tokens,
    selectedTimeRange,
    setTokens,
    setLoading,
    isLoading,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);

    try {
      const tokensData = await getTokenMetrics(selectedTimeRange);
      setTokens({
        totalTokens: tokensData.totalTokens,
        inputTokens: tokensData.inputTokens,
        outputTokens: tokensData.outputTokens,
        totalCost: tokensData.totalCost,
        avgCostPerRequest: tokensData.avgCostPerRequest,
        topModels: tokensData.topModels.map(m => ({
          name: m.model,
          tokens: m.tokens,
          cost: m.cost,
          percentage: m.percentage,
        })),
      });
    } catch (error) {
      console.error("Failed to fetch tokens:", error);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
    const interval = setInterval(() => { void fetchData(); }, 30000);
    return () => clearInterval(interval);
  }, [selectedTimeRange]);

  const totalTokens = tokens?.totalTokens ?? 0;
  const inputPercent = totalTokens > 0 ? ((tokens?.inputTokens ?? 0) / totalTokens) * 100 : 50;
  const outputPercent = totalTokens > 0 ? ((tokens?.outputTokens ?? 0) / totalTokens) * 100 : 50;
  const avgCostPerToken = totalTokens > 0 ? (tokens?.totalCost ?? 0) / totalTokens : 0;

  const showSkeleton = isLoading && tokens === null;

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

      <div className="p-5">
        {showSkeleton ? <PageSkeleton /> : (
        <>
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
                <div className="text-3xl font-bold text-success">
                  85%
                </div>
                <Badge variant="success" dot>Good</Badge>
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
        </>
        )}
      </div>
    </div>
  );
}
