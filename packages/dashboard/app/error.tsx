"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="flex h-full items-center justify-center p-5">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-danger/10">
          <AlertCircle aria-hidden="true" className="h-8 w-8 text-danger" />
        </div>
        <h2 className="mb-2 text-2xl font-bold text-text-primary">
          Something went wrong
        </h2>
        <p className="mb-2 text-text-secondary">
          An unexpected error occurred while loading this page.
        </p>
        {error.message && (
          <p className="mb-6 rounded-lg border border-danger/20 bg-danger-bg/10 p-3 font-mono text-xs text-danger">
            {error.message}
          </p>
        )}
        <Button variant="primary" onClick={reset} className="gap-2">
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          Try Again
        </Button>
      </div>
    </div>
  );
}
