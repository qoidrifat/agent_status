"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCcw, Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface ErrorFallbackProps {
  error: Error & { digest?: string };
  reset: () => void;
  /** Optional title override — defaults to "Something went wrong" */
  title?: string;
  /** Optional description override */
  description?: string;
  /** Show a "Go Home" button instead of/in addition to "Try Again" */
  showHome?: boolean;
}

export function ErrorFallback({
  error,
  reset,
  title = "Something went wrong",
  description = "An unexpected error occurred while loading this page.",
  showHome = false,
}: ErrorFallbackProps) {
  const router = useRouter();

  useEffect(() => {
    console.error(`[ErrorBoundary] ${title}:`, error);
  }, [error, title]);

  return (
    <div className="flex h-full min-h-[400px] items-center justify-center p-5">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-danger/10">
          <AlertCircle aria-hidden="true" className="h-8 w-8 text-danger" />
        </div>
        <h2 className="mb-2 text-2xl font-bold text-text-primary">
          {title}
        </h2>
        <p className="mb-4 text-text-secondary">
          {description}
        </p>
        {error.message && (
          <p className="mb-6 rounded-lg border border-danger/20 bg-danger/5 p-3 font-mono text-xs text-danger break-all">
            {error.message}
          </p>
        )}
        <div className="flex items-center justify-center gap-3">
          <Button variant="primary" onClick={reset} className="gap-2">
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Try Again
          </Button>
          {showHome && (
            <Button
              variant="secondary"
              onClick={() => router.push("/")}
              className="gap-2"
            >
              <Home aria-hidden="true" className="h-4 w-4" />
              Go Home
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
