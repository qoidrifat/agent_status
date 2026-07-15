"use client";

import { useEffect, useMemo, useState } from "react";
import { useDashboardStore } from "@/lib/store";
import { getPlugins } from "@/lib/api";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Puzzle, Plus, Settings, Power, Download, AlertCircle } from "lucide-react";

interface Plugin {
  id: string;
  name: string;
  version: string;
  description: string;
  status: "active" | "inactive" | "error";
  author: string;
  lastUpdated: Date;
  config?: Record<string, unknown>;
}

export default function PluginsPage() {
  const { setLoading, isLoading } = useDashboardStore();
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const fetchData = async () => {
    setIsRefreshing(true);
    setLoading(true);

    try {
      const pluginsData = await getPlugins();
      setPlugins(pluginsData.map(p => ({
        ...p,
        description: `Plugin for ${p.name}`,
        author: 'System',
        lastUpdated: new Date(p.lastChecked),
      })));
    } catch (error) {
      console.error("Failed to fetch plugins:", error);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const activePlugins = plugins.filter(p => p.status === "active");
  const inactivePlugins = plugins.filter(p => p.status === "inactive");
  const errorPlugins = plugins.filter(p => p.status === "error");

  // Filter plugins by status and search
  const filteredPlugins = useMemo(() => {
    let list = plugins;
    if (statusFilter !== "all") {
      list = list.filter((p) => p.status === statusFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.author.toLowerCase().includes(q)
      );
    }
    return list;
  }, [plugins, statusFilter, searchQuery]);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "active": return "success" as const;
      case "inactive": return "default" as const;
      case "error": return "danger" as const;
      default: return "default" as const;
    }
  };

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { setIsRefreshing(true); void fetchData(); setTimeout(() => setIsRefreshing(false), 2000); }} isRefreshing={isRefreshing} />

      <div className="p-5">
                {/* Page Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-h1 mb-2">Plugin Management</h1>
            <p className="text-body text-text-secondary">
              Extend functionality with custom plugins and integrations
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="gap-2">
              <Download aria-hidden="true" className="h-4 w-4" />
              Browse Marketplace
            </Button>
            <Button variant="primary" className="gap-2">
              <Plus aria-hidden="true" className="h-4 w-4" />
              Install Plugin
            </Button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Plugins
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {plugins.length}
                </div>
                <Puzzle aria-hidden="true" className="h-8 w-8 text-accent-primary" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Active
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-success">
                  {activePlugins.length}
                </div>
                <Power aria-hidden="true" className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Inactive
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-muted">
                  {inactivePlugins.length}
                </div>
                <Power aria-hidden="true" className="h-8 w-8 text-text-muted" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Errors
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-danger">
                  {errorPlugins.length}
                </div>
                <AlertCircle aria-hidden="true" className="h-8 w-8 text-danger" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="mb-6">
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search plugins..."
            filters={[
              { label: 'All', value: 'all' },
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
              { label: 'Error', value: 'error' },
            ]}
            activeFilter={statusFilter}
            onFilterChange={setStatusFilter}
            totalCount={plugins.length}
            filteredCount={filteredPlugins.length}
            compact
          />
        </div>

        {/* Plugin List */}
        <Card>
          <CardHeader>
            <CardTitle>Installed Plugins</CardTitle>
          </CardHeader>
          <CardContent>
            {plugins.length > 0 ? (
              <div className="space-y-3">
                {filteredPlugins.map((plugin) => (
                  <div
                    key={plugin.id}
                    className="flex items-start gap-4 rounded-md border border-border-subtle bg-slate-dark p-4 hover:border-accent-primary/50"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent-primary/10">
                      <Puzzle aria-hidden="true" className="h-6 w-6 text-accent-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="font-semibold text-text-primary">{plugin.name}</span>
                        <Badge variant="default">{plugin.version}</Badge>
                        <Badge variant={getStatusBadgeVariant(plugin.status)}>
                          {plugin.status}
                        </Badge>
                      </div>
                      <p className="mb-2 text-sm text-text-secondary">{plugin.description}</p>
                      <div className="flex items-center gap-4 text-xs text-text-muted">
                        <span>By {plugin.author}</span>
                        <span>•</span>
                        <span>Updated {plugin.lastUpdated.toLocaleDateString()}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" aria-label="Plugin settings">
                        <Settings aria-hidden="true" className="h-4 w-4" />
                      </Button>
                      <Button
                        variant={plugin.status === "active" ? "danger" : "success"}
                        size="sm"
                      >
                        {plugin.status === "active" ? "Disable" : "Enable"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Puzzle aria-hidden="true" className="mb-4 h-16 w-16 text-text-muted" />
                <h3 className="mb-2 text-lg font-semibold text-text-primary">
                  No Plugins Installed
                </h3>
                <p className="mb-6 max-w-md text-sm text-text-secondary">
                  Extend Agent-Status with custom plugins. Browse the marketplace to find
                  plugins for logging, metrics export, notifications, and more.
                </p>
                <div className="flex gap-2">
                  <Button variant="primary" className="gap-2">
                    <Download aria-hidden="true" className="h-4 w-4" />
                    Browse Marketplace
                  </Button>
                  <Button variant="secondary" className="gap-2">
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    Install from File
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
              </div>
    </div>
  );
}
