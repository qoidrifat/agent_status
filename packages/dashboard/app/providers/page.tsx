"use client";

import { useEffect, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getProviders, deleteProvider } from "@/lib/api";
import { ProviderStatusCard } from "@/components/provider-status-card";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AddProviderModal } from "@/components/add-provider-modal";
import { PageSkeleton } from "@/components/page-skeleton";
import { Server, Plus, TrendingUp, Clock } from "lucide-react";

export default function ProvidersPage() {
  const {
    providers,
    selectedTimeRange,
    setProviders,
    setLoading,
    isLoading,
  } = useDashboardStore();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);

    try {
      const providersData = await getProviders(selectedTimeRange);
      setProviders(
        providersData.map((p) => ({
          ...p,
          lastChecked: new Date(p.lastChecked),
        }))
      );
    } catch (error) {
      console.error("Failed to fetch providers:", error);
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

  const healthyCount = providers.filter((p) => p.status === "healthy").length;
  const degradedCount = providers.filter((p) => p.status === "degraded").length;
  const downCount = providers.filter((p) => p.status === "down").length;
  const avgResponseTime = providers.length > 0
    ? providers.reduce((sum, p) => sum + p.responseTime, 0) / providers.length
    : 0;
  const avgUptime = providers.length > 0
    ? providers.reduce((sum, p) => sum + p.uptime, 0) / providers.length
    : 0;

  const showSkeleton = isLoading && providers.length === 0;

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

      <div className="p-5">
        {showSkeleton ? <PageSkeleton /> : (<>
        {/* Page Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-h1 mb-2">API Providers</h1>
            <p className="text-body text-text-secondary">
              Monitor and manage your API provider connections
            </p>
          </div>
          <Button variant="primary" className="gap-2" onClick={() => setShowAddModal(true)}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add Provider
          </Button>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Providers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {providers.length}
                </div>
                <Server aria-hidden="true" className="h-8 w-8 text-info" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Avg Response Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {avgResponseTime.toFixed(0)}ms
                </div>
                <Clock aria-hidden="true" className="h-8 w-8 text-accent-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Avg Uptime
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-success">
                  {avgUptime.toFixed(1)}%
                </div>
                <TrendingUp aria-hidden="true" className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Health Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Badge variant="success" dot>
                  {healthyCount} Healthy
                </Badge>
                {degradedCount > 0 && (
                  <Badge variant="warning" dot>
                    {degradedCount}
                  </Badge>
                )}
                {downCount > 0 && (
                  <Badge variant="danger" dot>
                    {downCount}
                  </Badge>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Provider List */}
        <ProviderStatusCard
          providers={providers}
          onDelete={(id) => {
            void deleteProvider(id).then(() => { void fetchData(); });
          }}
        />

        {/* Add Provider Modal */}
        <AddProviderModal
          open={showAddModal}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            void fetchData();
          }}
        />
        </>)}
      </div>
    </div>
  );
}
