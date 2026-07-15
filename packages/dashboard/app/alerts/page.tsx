"use client";

import { useEffect, useMemo, useState } from "react";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, Plus, Settings, AlertTriangle, CheckCircle, Clock } from "lucide-react";
import { getAlerts } from "@/lib/api";

interface Alert {
  id: string;
  title: string;
  description: string;
  severity: "critical" | "warning" | "info";
  status: "active" | "acknowledged" | "resolved";
  timestamp: string;
  source: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
}

export default function AlertsPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<string>("active");
  const [searchQuery, setSearchQuery] = useState("");


  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      const alertsData = await getAlerts(filter !== "all" ? filter : undefined);
      setAlerts(alertsData);
    } catch (error) {
      console.error("Failed to fetch alerts:", error);
    } finally {
      setIsRefreshing(false);

    }
  };

  useEffect(() => {
    void fetchData();
  }, [filter]);

  const activeAlerts = alerts.filter(a => a.status === "active");
  const criticalAlerts = activeAlerts.filter(a => a.severity === "critical");
  const warningAlerts = activeAlerts.filter(a => a.severity === "warning");

  // Filter alerts by status and search
  const filteredAlerts = useMemo(() => {
    let list = alerts;
    if (filter !== "all") {
      list = list.filter((a) => a.status === filter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.source.toLowerCase().includes(q)
      );
    }
    return list;
  }, [alerts, filter, searchQuery]);

  const getSeverityBadgeVariant = (severity: string) => {
    switch (severity) {
      case "critical": return "danger" as const;
      case "warning": return "warning" as const;
      case "info": return "info" as const;
      default: return "default" as const;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "active": return "danger" as const;
      case "acknowledged": return "warning" as const;
      case "resolved": return "success" as const;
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
            <h1 className="text-h1 mb-2">Alert Management</h1>
            <p className="text-body text-text-secondary">
              Monitor and manage system alerts and notifications
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="gap-2">
              <Settings aria-hidden="true" className="h-4 w-4" />
              Configure Rules
            </Button>
            <Button variant="primary" className="gap-2">
              <Plus aria-hidden="true" className="h-4 w-4" />
              Create Alert
            </Button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Active Alerts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {activeAlerts.length}
                </div>
                <Bell aria-hidden="true" className="h-8 w-8 text-danger" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '80ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Critical
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-danger">
                  {criticalAlerts.length}
                </div>
                <AlertTriangle aria-hidden="true" className="h-8 w-8 text-danger" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '160ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Warnings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-warning">
                  {warningAlerts.length}
                </div>
                <Clock aria-hidden="true" className="h-8 w-8 text-warning" />
              </div>
            </CardContent>
          </Card>

          <Card className="animate-fade-in" style={{ animationDelay: '240ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Resolved Today
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-success">
                  {alerts.filter(a => a.status === "resolved").length}
                </div>
                <CheckCircle aria-hidden="true" className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filter Bar */}
        <div className="mb-6">
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search alerts..."
            filters={[
              { label: 'Active', value: 'active' },
              { label: 'Acknowledged', value: 'acknowledged' },
              { label: 'Resolved', value: 'resolved' },
              { label: 'All', value: 'all' },
            ]}
            activeFilter={filter}
            onFilterChange={setFilter}
            totalCount={alerts.length}
            filteredCount={filteredAlerts.length}
          />
        </div>

        {/* Alert List */}
        <Card>
          <CardHeader>
            <CardTitle>Alerts</CardTitle>
          </CardHeader>
          <CardContent>              {alerts.length > 0 ? (
              <div className="space-y-3">
                {filteredAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-start gap-4 rounded-md border border-border-subtle bg-slate-dark p-4 hover:border-accent-primary/50"
                    >
                      <div className="mt-1">
                        {alert.severity === "critical" && (
                          <AlertTriangle aria-hidden="true" className="h-5 w-5 text-danger" />
                        )}
                        {alert.severity === "warning" && (
                          <Clock aria-hidden="true" className="h-5 w-5 text-warning" />
                        )}
                        {alert.severity === "info" && (
                          <Bell aria-hidden="true" className="h-5 w-5 text-info" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="mb-2 flex items-center gap-2">
                          <Badge variant={getSeverityBadgeVariant(alert.severity)}>
                            {alert.severity}
                          </Badge>
                          <Badge variant={getStatusBadgeVariant(alert.status)}>
                            {alert.status}
                          </Badge>
                          <span className="text-xs text-text-muted">
                            {alert.source}
                          </span>
                          <span className="text-xs text-text-muted">•</span>
                          <span className="text-xs text-text-muted">
                            {new Date(alert.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <div className="mb-1 font-semibold text-text-primary">
                          {alert.title}
                        </div>
                        <div className="text-sm text-text-secondary">
                          {alert.description}
                        </div>
                        {alert.status === "active" && (
                          <div className="mt-3 flex gap-2">
                            <Button variant="secondary" size="sm">
                              Acknowledge
                            </Button>
                            <Button variant="success" size="sm">
                              Resolve
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <CheckCircle aria-hidden="true" className="mb-4 h-16 w-16 text-success" />
                <h3 className="mb-2 text-lg font-semibold text-text-primary">
                  All Clear!
                </h3>
                <p className="mb-6 max-w-md text-sm text-text-secondary">
                  No active alerts at the moment. Your system is running smoothly. Configure
                  alert rules to get notified about important events.
                </p>
                <div className="flex gap-2">
                  <Button variant="primary" className="gap-2">
                    <Settings aria-hidden="true" className="h-4 w-4" />
                    Configure Alert Rules
                  </Button>
                  <Button variant="secondary" className="gap-2">
                    <Plus aria-hidden="true" className="h-4 w-4" />
                    Create Test Alert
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
