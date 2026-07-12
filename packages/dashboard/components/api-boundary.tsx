"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ApiErrorState, type ApiErrorData } from "@/components/ui/api-error-state";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type QueryState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; error: ApiErrorData }
  | { status: "success" };

export type QueryStatus = QueryState["status"];

export interface ApiBoundaryProps {
  /** Current query state */
  state: QueryState;
  /** Content to render when status is "success" */
  children: ReactNode;
  /** Optional content to render while loading (e.g. skeleton) */
  loadingFallback?: ReactNode;
  /** Called when user clicks retry */
  onRetry?: () => void;
  /** Use compact error display mode */
  compact?: boolean;
  /** Additional className */
  className?: string;
  /** Show loading state even if children are already visible (for refresh scenarios) */
  showLoadingOverChildren?: boolean;
}

// ---------------------------------------------------------------------------
// Default loading skeleton
// ---------------------------------------------------------------------------

function DefaultSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4 animate-pulse motion-reduce:animate-none">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-6">
            <div className="space-y-3">
              <div className="h-4 w-3/4 rounded bg-slate-dark" />
              <div className="h-3 w-1/2 rounded bg-slate-dark" />
              <div className="h-3 w-2/3 rounded bg-slate-dark" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Skeleton row — lightweight inline skeleton for KPI cards or small sections
// ---------------------------------------------------------------------------

export function SkeletonRow({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 animate-pulse motion-reduce:animate-none">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass rounded-xl p-3.5 space-y-3">
          <div className="h-3 w-16 rounded bg-slate-dark" />
          <div className="h-6 w-12 rounded bg-slate-dark" />
          <div className="h-3 w-20 rounded bg-slate-dark" />
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ApiBoundary
// ---------------------------------------------------------------------------

/**
 * Wraps data-fetching content with consistent loading, error, and empty states.
 *
 * Usage:
 * ```tsx
 * <ApiBoundary state={queryState} onRetry={refetch}>
 *   <DataComponent data={data} />
 * </ApiBoundary>
 * ```
 *
 * Combine with useApiError:
 * ```tsx
 * const [queryState, setQueryState] = useState<QueryState>({ status: "idle" });
 * ```
 */
export function ApiBoundary({
  state,
  children,
  loadingFallback,
  onRetry,
  compact = false,
  className,
  showLoadingOverChildren = false,
}: ApiBoundaryProps) {
  // --- Loading ---
  if (state.status === "loading") {
    // If we want to show loading over existing children (refresh scenario),
    // render children underneath with a loading overlay
    if (showLoadingOverChildren) {
      return (
        <div className={cn("relative", className)}>
          <div className="opacity-40 pointer-events-none">
            {children}
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="rounded-lg bg-slate-card/90 px-4 py-3 flex items-center gap-3 shadow-lg border border-border-subtle">
              <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin motion-reduce:animate-none text-accent-primary" />
              <span className="text-sm text-text-secondary">Refreshing...</span>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={cn("animate-fade-in", className)}>
        {loadingFallback ?? <DefaultSkeleton />}
      </div>
    );
  }

  // --- Error ---
  if (state.status === "error") {
    return (
      <div className={cn("animate-fade-in", className)}>
        <ApiErrorState
          error={state.error}
          onRetry={onRetry}
          compact={compact}
        />
      </div>
    );
  }

  // --- Idle ---
  if (state.status === "idle") {
    return null;
  }

  // --- Success ---
  return <div className={cn("animate-fade-in", className)}>{children}</div>;
}
