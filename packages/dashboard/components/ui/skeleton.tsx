import { cn } from "@/lib/utils";

/** Shimmer placeholder block. Pulse is disabled under prefers-reduced-motion. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse motion-reduce:animate-none rounded-md bg-white/[0.06]", className)}
    />
  );
}
