"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TopBar } from "@/components/layout/top-bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FilterBar } from "@/components/ui/filter-bar";
import { Badge } from "@/components/ui/badge";
import { Activity, Zap, RefreshCw, Globe, Cpu } from "lucide-react";
import { useDashboardStore } from "@/lib/store";
import { getEvents } from "@/lib/api";

export default function EventsPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");


  // Use store events (fed by WebSocket) as source of truth
  const events = useDashboardStore((s) => s.events);

  // Fallback: ensure data is loaded even if WS is down
  const fetchData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const eventsData = await getEvents(200);
      useDashboardStore.getState().setEvents(eventsData);
    } catch (error) {
      console.error("Failed to fetch events:", error);
    } finally {
      setIsRefreshing(false);

    }
  }, []);

  // Initial fetch on mount
  useEffect(() => {
    void fetchData();
  }, []);

  const filteredEvents = useMemo(() => {
    let list = events;
    if (filter !== "all") {
      list = list.filter((e) => e.type.startsWith(filter));
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (e) =>
          e.message.toLowerCase().includes(q) ||
          e.source.toLowerCase().includes(q) ||
          e.type.toLowerCase().includes(q)
      );
    }
    return list;
  }, [events, filter, searchQuery]);

  const eventTypes = [...new Set(events.map((e) => e.type.split(".")[0]))];


  const getEventIcon = (type: string) => {
    if (type.startsWith("session")) return <Zap aria-hidden="true" className="h-5 w-5 text-accent-primary" />;
    if (type.startsWith("provider")) return <Globe aria-hidden="true" className="h-5 w-5 text-warning" />;
    if (type.startsWith("tool")) return <Activity aria-hidden="true" className="h-5 w-5 text-info" />;
    if (type.startsWith("config")) return <RefreshCw aria-hidden="true" className="h-5 w-5 text-success" />;
    if (type.startsWith("plugin")) return <Cpu aria-hidden="true" className="h-5 w-5 text-accent-primary" />;
    return <Activity aria-hidden="true" className="h-5 w-5 text-text-muted" />;
  };

  const getTypeBadgeVariant = (type: string) => {
    if (type.startsWith("session")) return "info" as const;
    if (type.startsWith("provider")) return "warning" as const;
    if (type.startsWith("tool")) return "default" as const;
    if (type.startsWith("config")) return "success" as const;
    if (type.startsWith("plugin")) return "info" as const;
    return "default" as const;
  };

  return (
    <div className="h-full">
      <TopBar onRefresh={() => { setIsRefreshing(true); void fetchData(); setTimeout(() => setIsRefreshing(false), 2000); }} isRefreshing={isRefreshing} />

      <div className="p-5">
        {/* Page Header */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-h1 mb-2">System Events</h1>
            <p className="text-body text-text-secondary">
              Track and analyze system events and activities
            </p>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
          <Card className="animate-fade-in" style={{ animationDelay: '0ms' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-text-muted">
                Total Events
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="text-3xl font-bold text-text-primary">
                  {events.length}
                </div>
                <Activity aria-hidden="true" className="h-8 w-8 text-accent-primary" />
              </div>
            </CardContent>
          </Card>

          {eventTypes.slice(0, 3).map((type, idx) => (
            <Card key={type} className="animate-fade-in" style={{ animationDelay: `${(idx + 1) * 80}ms` }}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-text-muted capitalize">
                  {type}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-text-primary">
                    {events.filter((e) => e.type.startsWith(type)).length}
                  </div>
                  {getEventIcon(`${type}.`)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filter Bar */}
        <div className="mb-6">
          <FilterBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search events..."
            filters={[
              { label: 'All', value: 'all' },
              ...eventTypes.map((t) => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t })),
            ]}
            activeFilter={filter}
            onFilterChange={setFilter}
            totalCount={events.length}
            filteredCount={filteredEvents.length}
          />
        </div>

        {/* Event List */}
        <Card>
          <CardHeader>
            <CardTitle>Event Stream</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredEvents.length > 0 ? (
              <div className="space-y-2 font-mono text-sm">
                {filteredEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-3 rounded-md border border-border-subtle bg-slate-dark p-3 hover:border-accent-primary/50"
                  >
                    <div className="mt-0.5">
                      {getEventIcon(event.type)}
                    </div>
                    <div className="flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <Badge variant={getTypeBadgeVariant(event.type)}>
                          {event.type}
                        </Badge>
                        <span className="text-xs text-text-muted">
                          {event.source}
                        </span>
                        <span className="text-xs text-text-muted">-</span>
                        <span className="text-xs text-text-muted">
                          {new Date(event.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-text-primary">{event.message}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Activity aria-hidden="true" className="mb-4 h-16 w-16 text-text-muted" />
                <h3 className="mb-2 text-lg font-semibold text-text-primary">
                  No Events Recorded
                </h3>
                <p className="text-sm text-text-secondary">
                  System events will appear here as they occur.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
              </div>
    </div>
  );
}
