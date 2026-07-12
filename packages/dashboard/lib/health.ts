/**
 * Shared tone helpers for health + realtime-connection UI.
 * Single source of truth so the sidebar, top bar, and footer stay consistent.
 */

export interface Tone {
  /** Tailwind background class for the status dot. */
  dot: string;
  /** Tailwind text-color class. */
  text: string;
  /** Human-readable status label. */
  label: string;
}

/** Map a 0–100 health score to a color tone + label. */
export function healthTone(overall: number): Tone {
  if (overall >= 90) return { dot: "bg-success", text: "text-success", label: "All systems operational" };
  if (overall >= 70) return { dot: "bg-info", text: "text-info", label: "Operational" };
  if (overall >= 50) return { dot: "bg-warning", text: "text-warning", label: "Degraded performance" };
  return { dot: "bg-danger", text: "text-danger", label: "Critical" };
}

/** Realtime WebSocket connection state → tone. */
export function connectionState(wsConnected: boolean, wsError: string | null): Tone {
  if (wsConnected) return { dot: "bg-success", text: "text-success", label: "Live" };
  if (wsError) return { dot: "bg-danger", text: "text-danger", label: "Disconnected" };
  return { dot: "bg-warning", text: "text-warning", label: "Connecting" };
}
