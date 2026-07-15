"use client";
import { ErrorFallback } from "@/components/ui/error-fallback";
export default function Error(props: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorFallback {...props} title="Failed to load provider" description="Could not load provider details. The provider may have been removed or the server is unreachable." showHome />;
}
