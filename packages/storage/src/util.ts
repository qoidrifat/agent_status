import type { TimeRange, ProbeClass, ProviderStatus } from './types.js';

export const RANGE_MS: Record<TimeRange, number> = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
};

export function rangeToMs(range?: string): number {
  return RANGE_MS[(range as TimeRange) ?? '24h'] ?? RANGE_MS['24h'];
}

export const BUCKET_COUNT = 24;

/** Percentile (0-100) of an unsorted numeric array, nearest-rank. */
export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return round(sorted[idx]);
}

export function avg(values: number[]): number {
  if (values.length === 0) return 0;
  return round(values.reduce((s, v) => s + v, 0) / values.length);
}

export function round(n: number, decimals = 2): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}

export function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, n));
}

/** Build evenly spaced time buckets covering [start, now]. */
export function buildBuckets(start: number, now: number, count = BUCKET_COUNT): number[] {
  const width = (now - start) / count;
  const edges: number[] = [];
  for (let i = 0; i < count; i++) edges.push(start + width * i);
  return edges;
}

export function bucketIndex(ts: number, start: number, now: number, count = BUCKET_COUNT): number {
  // Guard the zero-span case (now === start) to avoid division by zero.
  const span = now - start;
  const width = span > 0 ? span / count : 1;
  return Math.min(count - 1, Math.max(0, Math.floor((ts - start) / width)));
}

/**
 * Classify a reachability probe from its result. Any HTTP response means the
 * host is up; we split "up" further by what the status code implies about
 * whether the provider is actually serving requests.
 *
 * See {@link ProbeClass} for the meaning of each bucket.
 */
export function classifyProbeStatus(ok: boolean, statusCode: number | null): ProbeClass {
  if (!ok || statusCode == null) return 'down';
  if (statusCode >= 200 && statusCode < 400) return 'serving';
  if (statusCode === 401 || statusCode === 403 || statusCode === 429) return 'auth';
  // 404 and every 5xx (plus any other 4xx) — answered, but not usefully.
  return 'broken';
}

/**
 * Map a probe class + rolling uptime to a provider status.
 *
 * - 'serving' respects uptime (a flapping-but-serving host can still degrade)
 * - 'auth'    is degraded: reachable and alive, but the anonymous probe was
 *             refused, so we cannot prove it is actually serving
 * - 'broken' / 'down' are down
 */
export function probeClassToStatus(cls: ProbeClass, uptime: number): ProviderStatus {
  switch (cls) {
    case 'serving':
      if (uptime < 90) return 'down';
      if (uptime < 99) return 'degraded';
      return 'healthy';
    case 'auth':
      return 'degraded';
    case 'broken':
    case 'down':
    default:
      return 'down';
  }
}
