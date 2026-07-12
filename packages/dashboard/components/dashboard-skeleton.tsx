import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

/** KPI tile placeholder — mirrors the 6-up metric row. */
function KpiSkeleton() {
  return (
    <div className="glass rounded-xl p-3.5">
      <div className="flex items-center gap-2 mb-3">
        <Skeleton className="w-7 h-7 rounded-lg" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-7 w-16 mb-2" />
      <Skeleton className="h-3 w-24" />
    </div>
  );
}

/** Generic panel placeholder — header + a list of rows. */
function PanelSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("glass rounded-xl p-5 flex flex-col", className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <Skeleton className="w-7 h-7 rounded-lg" />
          <Skeleton className="h-3.5 w-32" />
        </div>
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-2.5">
            <Skeleton className="w-2 h-2 rounded-full" />
            <Skeleton className="h-3 flex-1" />
            <Skeleton className="h-3 w-10" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Full first-load placeholder for the dashboard, matching the real grid layout. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-3 animate-fade-in" aria-busy="true" aria-label="Loading dashboard">
      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {Array.from({ length: 6 }).map((_, i) => (
          <KpiSkeleton key={i} />
        ))}
      </div>

      {/* Provider Status + Model Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-3">
        <PanelSkeleton rows={5} />
        <PanelSkeleton rows={5} />
      </div>

      {/* Request Activity + Latency + System Resources */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <PanelSkeleton rows={4} className="min-h-[220px]" />
        <PanelSkeleton rows={4} className="min-h-[220px]" />
        <PanelSkeleton rows={4} className="min-h-[220px]" />
      </div>
    </div>
  );
}
