"use client";

import { useMemo, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { dedupeModelsByName } from "@/lib/models";
import { ModelPerformanceCard, type Model } from "@/components/model-performance-card";
import { EditModelModal } from "@/components/edit-model-modal";
import { TopBar } from "@/components/layout/top-bar";
import { AddModelModal } from "@/components/add-model-modal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Cpu, Activity, Zap, DollarSign, Plus } from "lucide-react";
import { formatCompactNumber } from "@/lib/utils";

export default function ModelsPage() {
  const {
    models,
    selectedTimeRange,
    setModels,
    setLoading,
    isLoading,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editModel, setEditModel] = useState<Model | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "requests" | "latency" | "cost">("name");
  const triggerRefresh = useDashboardStore((s) => s.triggerRefresh);

  const handleRefresh = () => {
    setIsRefreshing(true);
    triggerRefresh();
    setTimeout(() => setIsRefreshing(false), 2000);
  };

  // Collapse models sharing a display name (same model across providers) so each
  // appears once; used for the stats and the list. The skeleton gate below still
  // keys off the raw store length.
  const displayModels = useMemo(() => dedupeModelsByName(models), [models]);

  const totalRequests = displayModels.reduce((sum, m) => sum + m.requestCount, 0);
  const avgLatency = displayModels.length > 0
    ? displayModels.reduce((sum, m) => sum + m.avgLatency, 0) / displayModels.length
    : 0;
  const avgSuccessRate = displayModels.length > 0
    ? displayModels.reduce((sum, m) => sum + m.successRate, 0) / displayModels.length
    : 0;
  const totalCost = displayModels.reduce((sum, m) => sum + m.cost, 0);

  // Filter + sort display models
  const filteredModels = useMemo(() => {
    let list = displayModels;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.provider.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      switch (sortBy) {
        case "requests": return b.requestCount - a.requestCount;
        case "latency": return b.avgLatency - a.avgLatency;
        case "cost": return b.cost - a.cost;
        default: return a.name.localeCompare(b.name);
      }
    });
  }, [displayModels, searchQuery, sortBy]);

  return (
    <div className="h-full">
      <TopBar onRefresh={handleRefresh} isRefreshing={isRefreshing} />

      <div className="p-5">
                {/* Page Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-h1 mb-2">Model Performance</h1>
            <p className="text-body text-text-secondary">
              Monitor AI model usage, performance, and cost metrics
            </p>
          </div>
          <Button variant="primary" className="gap-2" onClick={() => setShowAddModal(true)}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add Model
          </Button>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Models
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {displayModels.length}
                </div>
                <Cpu aria-hidden="true" className="h-8 w-8 text-accent-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Requests
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {formatCompactNumber(totalRequests)}
                </div>
                <Activity aria-hidden="true" className="h-8 w-8 text-info" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Avg Latency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {avgLatency.toFixed(0)}ms
                </div>
                <Zap aria-hidden="true" className="h-8 w-8 text-warning" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Cost
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  ${totalCost.toFixed(2)}
                </div>
                <DollarSign aria-hidden="true" className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance Overview */}
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="space-y-2">
                  <div className="text-sm text-text-muted">Average Success Rate</div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-3xl font-bold text-success">
                      {avgSuccessRate.toFixed(1)}%
                    </div>
                    <Badge variant="success" dot>Excellent</Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-text-muted">Active Models</div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-3xl font-bold text-text-primary">
                      {displayModels.filter(m => m.requestCount > 0).length}
                    </div>
                    <span className="text-sm text-text-muted">of {displayModels.length}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm text-text-muted">Avg Cost per Request</div>
                  <div className="flex items-baseline gap-2">
                    <div className="text-3xl font-bold text-text-primary">
                      ${totalRequests > 0 ? (totalCost / totalRequests).toFixed(4) : '0.0000'}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="mb-6">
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
            sortLabel="Sort by"
            totalCount={displayModels.length}
            filteredCount={filteredModels.length}
          />
        </div>

        {/* Model List */}
        <ModelPerformanceCard models={filteredModels} onEdit={(model) => {
          setEditModel(model);
          setShowEditModal(true);
        }} />

        {/* Add Model Modal */}
        <AddModelModal
          open={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={handleRefresh}
        />

        {/* Edit Model Modal */}
        <EditModelModal
          open={showEditModal}
          onClose={() => setShowEditModal(false)}
          onSuccess={handleRefresh}
          model={editModel}
        />
              </div>
    </div>
  );
}
