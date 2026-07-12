"use client";

import { useEffect, useState } from "react";
import { TopBar } from "@/components/layout/top-bar";
import { PageSkeleton } from "@/components/page-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileText, Search, Download, Filter, Play, Pause } from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import { getLogs } from "@/lib/api";

export default function LogsPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isStreaming, setIsStreaming] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [loaded, setLoaded] = useState(false);

  // Use store logs (fed by WebSocket) as source of truth
  const logs = useDashboardStore((s) => s.logs);

  // Fallback: fetch via HTTP if WS is down
  const fetchData = async () => {
    setIsRefreshing(true);
    try {
      const logsData = await getLogs(filter !== "all" ? filter : undefined, 200);
      useDashboardStore.getState().setLogs(logsData);
    } catch (error) {
      console.error("Failed to fetch logs:", error);
    } finally {
      setIsRefreshing(false);
      setLoaded(true);
    }
  };

  useEffect(() => {
    if (logs.length === 0) void fetchData();
    if (isStreaming) {
      const interval = setInterval(() => { void fetchData(); }, 5000);
      return () => clearInterval(interval);
    }
  }, [isStreaming, filter]);

  const getLevelBadgeVariant = (level: string) => {
    switch (level) {
      case "error": return "danger" as const;
      case "warning": return "warning" as const;
      case "info": return "info" as const;
      case "debug": return "default" as const;
      default: return "default" as const;
    }
  };

  const showSkeleton = !loaded;

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { void fetchData(); }} isRefreshing={isRefreshing} />

      <div className="p-5">
        {showSkeleton ? <PageSkeleton /> : (<>
        {/* Page Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-h1 mb-2">System Logs</h1>
            <p className="text-body text-text-secondary">
              Real-time log streaming and historical log analysis
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={isStreaming ? "danger" : "success"}
              className="gap-2"
              onClick={() => setIsStreaming(!isStreaming)}
            >
              {isStreaming ? (
                <>
                  <Pause aria-hidden="true" className="h-4 w-4" />
                  Pause Stream
                </>
              ) : (
                <>
                  <Play aria-hidden="true" className="h-4 w-4" />
                  Resume Stream
                </>
              )}
            </Button>
            <Button variant="secondary" className="gap-2">
              <Download aria-hidden="true" className="h-4 w-4" />
              Export
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Filter aria-hidden="true" className="h-4 w-4 text-text-muted" />
                  <span className="text-sm font-medium text-text-primary">Filter:</span>
                </div>
                <div className="flex gap-2">
                  {["all", "error", "warning", "info", "debug"].map((level) => (
                    <Button
                      key={level}
                      variant={filter === level ? "primary" : "ghost"}
                      size="sm"
                      onClick={() => setFilter(level)}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Button>
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <Search aria-hidden="true" className="h-4 w-4 text-text-muted" />
                  <input
                    type="text"
                    placeholder="Search logs..."
                    className="rounded-md border border-border-subtle bg-slate-dark px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none focus:ring-1 focus:ring-accent-primary"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Log Stream */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Log Stream</CardTitle>
              <Badge variant={isStreaming ? "success" : "default"} dot>
                {isStreaming ? "Live" : "Paused"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {logs.length > 0 ? (
              <div className="space-y-2 font-mono text-sm">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 rounded-md border border-border-subtle bg-slate-dark p-3 hover:border-accent-primary/50"
                  >
                    <Badge variant={getLevelBadgeVariant(log.level)} className="mt-0.5">
                      {log.level.toUpperCase()}
                    </Badge>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 text-xs text-text-muted">
                        <span>{new Date(log.timestamp).toISOString()}</span>
                        <span>•</span>
                        <span>{log.source}</span>
                      </div>
                      <div className="mt-1 text-text-primary">{log.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText aria-hidden="true" className="mb-4 h-16 w-16 text-text-muted" />
                <h3 className="mb-2 text-lg font-semibold text-text-primary">
                  No Logs Available
                </h3>
                <p className="mb-6 max-w-md text-sm text-text-secondary">
                  Log streaming is ready. Logs will appear here as they are generated by your
                  system. You can also search historical logs using the filters above.
                </p>
                <div className="flex gap-2">
                  <Button variant="primary" className="gap-2">
                    <Play aria-hidden="true" className="h-4 w-4" />
                    Start Monitoring
                  </Button>
                  <Button variant="secondary" className="gap-2">
                    <FileText aria-hidden="true" className="h-4 w-4" />
                    View Documentation
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
        </>)}
      </div>
    </div>
  );
}
