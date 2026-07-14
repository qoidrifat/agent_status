import type { Model } from "@/lib/store";

/**
 * Collapse models that share a display name (e.g. the same model served by more
 * than one provider) into a single entry:
 * - requestCount / cost / tokenUsage are summed
 * - avgLatency and successRate are request-weighted averages
 * - the first-seen entry's id/provider are kept
 *
 * Order is not guaranteed; sort/slice at the call site as needed.
 */
export function dedupeModelsByName(models: Model[]): Model[] {
  type Acc = Model & { _latSum: number; _srSum: number; _reqWeight: number };
  const byName = new Map<string, Acc>();

  for (const m of models) {
    const weight = m.requestCount || 1;
    const existing = byName.get(m.name);
    if (existing) {
      existing.requestCount += m.requestCount;
      existing.cost += m.cost;
      existing.tokenUsage += m.tokenUsage;
      existing._latSum += m.avgLatency * weight;
      existing._srSum += m.successRate * weight;
      existing._reqWeight += weight;
    } else {
      byName.set(m.name, {
        ...m,
        _latSum: m.avgLatency * weight,
        _srSum: m.successRate * weight,
        _reqWeight: weight,
      });
    }
  }

  return [...byName.values()].map(({ _latSum, _srSum, _reqWeight, ...rest }) => ({
    ...rest,
    avgLatency: _reqWeight ? _latSum / _reqWeight : rest.avgLatency,
    successRate: _reqWeight ? _srSum / _reqWeight : rest.successRate,
  }));
}
