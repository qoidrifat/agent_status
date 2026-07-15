"use client";
import { ErrorFallback } from "@/components/ui/error-fallback";
export default function Error(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorFallback {...props} title="Failed to load providers" description="Could not fetch provider data. The server may be temporarily unavailable." showHome />;
}
