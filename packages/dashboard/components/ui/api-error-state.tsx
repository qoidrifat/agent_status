"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  AlertCircle,
  XCircle,
  RefreshCw,
  WifiOff,
  Clock,
  Server,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ApiErrorData {
  /** Human-readable error message */
  message: string;
  /** HTTP status code (0 = network error) */
  status: number;
  /** Raw error data from the API response body, if any */
  data?: Record<string, unknown>;
  /** Timestamp when the error occurred */
  timestamp?: Date;
  /** Endpoint path that failed */
  path?: string;
  /** HTTP method that was used */
  method?: string;
}

export interface ApiErrorStateProps {
  error: ApiErrorData;
  /** Called when the user clicks "Retry" */
  onRetry?: () => void;
  /** Shows a more compact variant suitable for embedding in cards */
  compact?: boolean;
  /** Additional className for the outer wrapper */
  className?: string;
  /** Whether to show the retry button. Default true when onRetry is provided */
  showRetry?: boolean;
  /** Custom title override. Auto-derived from status code if omitted */
  title?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

type Severity = "danger" | "warning" | "info" | "default";

function getSeverity(status: number): Severity {
  if (status === 0) return "danger";       // network error
  if (status >= 500) return "danger";      // server error
  if (status === 429) return "warning";    // rate limit
  if (status >= 400) return "warning";     // client error
  return "info";
}

function getTitle(status: number, fallback?: string): string {
  if (fallback) return fallback;
  if (status === 0) return "Network Error";
  if (status === 400) return "Bad Request";
  if (status === 401) return "Unauthorized";
  if (status === 403) return "Forbidden";
  if (status === 404) return "Not Found";
  if (status === 422) return "Validation Error";
  if (status === 429) return "Rate Limit Exceeded";
  if (status >= 500) return "Server Error";
  if (status >= 400) return "Request Error";
  return "Unknown Error";
}

function getIcon(severity: Severity) {
  switch (severity) {
    case "danger":
      return { icon: XCircle, className: "text-danger" };
    case "warning":
      return { icon: AlertTriangle, className: "text-warning" };
    case "info":
      return { icon: AlertCircle, className: "text-info" };
    default:
      return { icon: AlertCircle, className: "text-text-muted" };
  }
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ApiErrorState({
  error,
  onRetry,
  compact = false,
  className,
  showRetry = true,
  title,
}: ApiErrorStateProps) {
  const severity = getSeverity(error.status);
  const resolvedTitle = getTitle(error.status, title);
  const { icon: Icon, className: iconColor } = getIcon(severity);
  const isNetworkError = error.status === 0;
  const isServerError = error.status >= 500;
  const isRateLimit = error.status === 429;
  const timestamp = error.timestamp ?? new Date();

  const content = (
    <div className="flex flex-col gap-3">
      {/* Error Header */}
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
            severity === "danger" && "bg-danger-bg/20",
            severity === "warning" && "bg-warning-bg/20",
            severity === "info" && "bg-info-bg/20",
            severity === "default" && "bg-slate-dark"
          )}
        >
          <Icon aria-hidden="true" className={cn("h-5 w-5", iconColor)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-text-primary">
              {resolvedTitle}
            </span>
            {!compact && error.status > 0 && (
              <Badge
                variant={
                  severity === "danger"
                    ? "danger"
                    : severity === "warning"
                      ? "warning"
                      : "info"
                }
              >
                HTTP {error.status}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary leading-relaxed">
            {error.message}
          </p>
        </div>
      </div>

      {/* Context metadata row */}
      {!compact && (error.path || error.method || isNetworkError || isServerError || isRateLimit) && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border-subtle bg-slate-card/50 px-3 py-2 text-xs text-text-muted">
          {error.method && (
            <span className="flex items-center gap-1.5">
              <Server aria-hidden="true" className="h-3 w-3" />
              <span className="font-mono font-medium uppercase">{error.method}</span>
            </span>
          )}
          {error.path && (
            <span className="font-mono truncate max-w-[200px]">{error.path}</span>
          )}
          {isNetworkError && (
            <span className="flex items-center gap-1.5 text-danger">
              <WifiOff aria-hidden="true" className="h-3 w-3" />
              Cannot reach server
            </span>
          )}
          {isServerError && (
            <span className="flex items-center gap-1.5 text-danger">
              <Server aria-hidden="true" className="h-3 w-3" />
              Internal server error
            </span>
          )}
          {isRateLimit && (
            <span className="flex items-center gap-1.5 text-warning">
              <Clock aria-hidden="true" className="h-3 w-3" />
              Too many requests
            </span>
          )}
          <span className="ml-auto flex items-center gap-1.5 text-text-muted">
            <Clock aria-hidden="true" className="h-3 w-3" />
            {formatTime(timestamp)}
          </span>
        </div>
      )}

      {/* Action: Retry */}
      {onRetry && showRetry && (
        <div className="flex items-center gap-2">
          <Button
            variant={severity === "danger" ? "danger" : "secondary"}
            size="sm"
            className="gap-1.5"
            onClick={onRetry}
          >
            <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
            Retry
          </Button>
          {!compact && isNetworkError && (
            <span className="text-xs text-text-muted">
              Check your connection and try again
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (compact) {
    return (
      <div
        className={cn(
          "rounded-lg border p-3 transition-all duration-250",
          severity === "danger" && "border-danger/30 bg-danger-bg/10",
          severity === "warning" && "border-warning/30 bg-warning-bg/10",
          severity === "info" && "border-info/30 bg-info-bg/10",
          severity === "default" && "border-border-subtle bg-slate-dark",
          className
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <Card
      className={cn(
        "border-2 transition-all duration-250",
        severity === "danger" && "border-danger/30 bg-danger-bg/5",
        severity === "warning" && "border-warning/30 bg-warning-bg/5",
        severity === "info" && "border-info/30 bg-info-bg/5",
        severity === "default" && "",
        className
      )}
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon aria-hidden="true" className={cn("h-5 w-5", iconColor)} />
          <span>API Error</span>
        </CardTitle>
      </CardHeader>
      <CardContent>{content}</CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// useApiError hook
// ---------------------------------------------------------------------------

interface UseApiErrorOptions {
  /** Show errors for a limited duration (ms). After expiry, the error auto-clears. */
  autoClearMs?: number;
}

interface UseApiErrorReturn {
  error: ApiErrorData | null;
  setError: (err: ApiErrorData) => void;
  clearError: () => void;
}

/**
 * Lightweight hook to manage a single API error state with optional auto-clear.
 *
 * Usage:
 * ```ts
 * const { error, setError, clearError } = useApiError({ autoClearMs: 8000 });
 *
 * try {
 *   const data = await fetchApi(...);
 * } catch (err) {
 *   if (err instanceof ApiError) {
 *     setError({ message: err.message, status: err.status, data: err.data });
 *   }
 * }
 * ```
 */
export function useApiError(opts?: UseApiErrorOptions): UseApiErrorReturn {
  const [error, setErrorState] = useState<ApiErrorData | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setError = useCallback(
    (err: ApiErrorData) => {
      setErrorState(err);
      if (opts?.autoClearMs && opts.autoClearMs > 0) {
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setErrorState(null);
        }, opts.autoClearMs);
      }
    },
    [opts?.autoClearMs]
  );

  const clearError = useCallback(() => {
    setErrorState(null);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { error, setError, clearError };
}
