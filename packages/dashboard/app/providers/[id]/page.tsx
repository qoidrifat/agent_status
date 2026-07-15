"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getProviderDetails, getProviderModels } from "@/lib/api";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Server, Cpu, ArrowLeft, Clock, TrendingUp, AlertTriangle } from "lucide-react";

export default function ProviderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const providerId = params.id as string;

  const [provider, setProvider] = useState<{
    id: string;
    name: string;
    type: string;
    status: string;
    metrics: {
      responseTime: number[];
      uptime: number[];
      errorRate: number[];
      requestCount: number[];
      timestamps: string[];
    };
    models: Array<{ id: string; name: string; requestCount: number; avgLatency: number }>;
  } | null>(null);

  const [models, setModels] = useState<Array<{
    id: string;
    name: string;
    inputCost: number;
    outputCost: number;
    requestCount: number;
    avgLatency: number;
    errorCount: number;
    tokenUsage: number;
    cost: number;
  }>>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "requests" | "latency" | "cost">("name");

  const filteredModels = models
    .filter((m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case "requests": return b.requestCount - a.requestCount;
        case "latency": return b.avgLatency - a.avgLatency;
        case "cost": return b.cost - a.cost;
        default: return a.name.localeCompare(b.name);
      }
    });

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [providerData, modelsData] = await Promise.all([
        getProviderDetails(providerId),
        getProviderModels(providerId),
      ]);
      setProvider(providerData as typeof provider);
      setModels(modelsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load provider data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, [providerId]);

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "healthy": return <Badge variant="success" dot>Healthy</Badge>;
      case "degraded": return <Badge variant="warning" dot>Degraded</Badge>;
      case "down": return <Badge variant="danger" dot>Down</Badge>;
      default: return <Badge variant="default">Unknown</Badge>;
    }
  };

  const formatCost = (cost: number) => {
    if (cost === 0) return "$0";
    if (cost < 0.0001) return `$${cost.toExponential(2)}`;
    return `$${cost.toFixed(4)}`;
  };

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { setIsRefreshing(true); void fetchData(); setTimeout(() => setIsRefreshing(false), 2000); }} isRefreshing={isRefreshing} />

      <div className="p-5">
        {/* Back Button */}
        <button
          onClick={() => router.push("/providers")}
          className="mb-6 flex items-center gap-2 text-sm text-text-muted hover:text-text-primary transition-colors duration-150"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to Providers
        </button>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-text-muted">Loading provider details...</div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-danger">{error}</div>
          </div>
        ) : provider ? (
          <>
            {/* Provider Header */}
            <div className="mb-5">
              <div className="flex items-center gap-3 mb-2">
                <Server aria-hidden="true" className="h-6 w-6 text-info" />
                <h1 className="text-h1">{provider.name}</h1>
                {getStatusBadge(provider.status)}
              </div>
              <p className="text-body text-text-secondary">
                {provider.type} &middot; {provider.id}
              </p>
            </div>

            {/* Metrics */}
            <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-muted">Response Time</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Clock aria-hidden="true" className="h-5 w-5 text-accent-primary" />
                    <span className="text-2xl font-bold text-text-primary">
                      {formatDuration(provider.metrics.responseTime[provider.metrics.responseTime.length - 1] || 0)}
                    </span>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-muted">Uptime</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <TrendingUp aria-hidden="true" className="h-5 w-5 text-success" />
                    <span className="text-2xl font-bold text-success">
                      {provider.metrics.uptime[provider.metrics.uptime.length - 1]?.toFixed(1) || "100"}%
                    </span>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-text-muted">Error Rate</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <AlertTriangle aria-hidden="true" className="h-5 w-5 text-warning" />
                    <span className="text-2xl font-bold text-text-primary">
                      {provider.metrics.errorRate[provider.metrics.errorRate.length - 1]?.toFixed(1) || "0"}%
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Models Section */}
            <Card className="card-elevated">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-primary/10">
                      <Cpu aria-hidden="true" className="h-4 w-4 text-accent-primary" />
                    </div>
                    <span>Models ({filteredModels.length}/{models.length})</span>
                  </CardTitle>

                  <FilterBar
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search models..."
                    sortOptions={[
                      { value: "name", label: "Name" },
                      { value: "requests", label: "Requests" },
                      { value: "latency", label: "Latency" },
                      { value: "cost", label: "Cost" },
                    ]}
                    sortValue={sortBy}
                    onSortChange={(val) => setSortBy(val as "name" | "requests" | "latency" | "cost")}
                    totalCount={models.length}
                    filteredCount={filteredModels.length}
                  />
                </div>
              </CardHeader>
              <CardContent>
                {models.length === 0 ? (
                  <div className="py-8 text-center text-text-muted">
                    No models configured for this provider
                  </div>
                ) : filteredModels.length === 0 ? (
                  <div className="py-8 text-center text-text-muted">
                    No models match "{searchQuery}"
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredModels.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-lg border border-border-subtle bg-slate-card p-4 transition-all hover:border-border-muted"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-semibold text-text-primary">{m.name}</span>
                          <Badge variant="accent" className="text-xs">
                            {m.requestCount} requests
                          </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                          <div>
                            <div className="mb-0.5 text-xs text-text-muted">Latency</div>
                            <div className="text-sm font-semibold text-text-primary">{m.avgLatency}ms</div>
                          </div>
                          <div>
                            <div className="mb-0.5 text-xs text-text-muted">Errors</div>
                            <div className="text-sm font-semibold text-text-primary">{m.errorCount}</div>
                          </div>
                          <div>
                            <div className="mb-0.5 text-xs text-text-muted">Input Cost</div>
                            <div className="text-sm font-semibold text-text-primary">{m.inputCost ? formatCost(m.inputCost) : "-"}</div>
                          </div>
                          <div>
                            <div className="mb-0.5 text-xs text-text-muted">Output Cost</div>
                            <div className="text-sm font-semibold text-text-primary">{m.outputCost ? formatCost(m.outputCost) : "-"}</div>
                          </div>
                        </div>

                        <div className="mt-3 space-y-1">
                          <Progress value={m.avgLatency > 0 ? Math.max(0, 100 - m.avgLatency / 20) : 100} className="h-1" />
                          <div className="flex items-center justify-between text-xs text-text-muted">
                            <span>Request Count: {m.requestCount}</span>
                            <span>Tokens: {m.tokenUsage}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="flex items-center justify-center py-20">
            <div className="text-text-muted">Provider not found</div>
          </div>
        )}
      </div>
    </div>
  );
}
