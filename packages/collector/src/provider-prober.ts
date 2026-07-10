/**
 * Provider prober — keeps the providers page live independently of traffic.
 *
 * For every provider that has an api_url configured, periodically issue a cheap
 * request and measure round-trip latency + reachability, then POST the result to
 * the API's /api/providers/:id/health endpoint (which records it and broadcasts
 * a WebSocket update). This makes a freshly-added provider show real
 * uptime/latency/status without waiting for it to serve a request.
 *
 * "Reachable" is deliberate: any HTTP response — including 401/403/404 — means
 * the host is up, so we treat only network errors and timeouts as down. That
 * avoids needing the (secret) API key just to prove liveness.
 */

export interface ProberOptions {
  apiUrl?: string;
  /** Probe interval in ms. */
  intervalMs?: number;
  /** Per-probe timeout in ms. */
  timeoutMs?: number;
  onProbe?: (info: { name: string; ok: boolean; latencyMs: number | null; statusCode: number | null }) => void;
  onError?: (msg: string) => void;
}

interface HealthTarget {
  id: string;
  name: string;
  apiUrl: string;
}

/** Probe one URL. Any HTTP status counts as reachable; only network/timeout is down. */
async function probe(url: string, timeoutMs: number): Promise<{ ok: boolean; latencyMs: number | null; statusCode: number | null; error: string | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const start = Date.now();
  try {
    const res = await fetch(url, { method: 'GET', signal: controller.signal });
    const latencyMs = Date.now() - start;
    return { ok: true, latencyMs, statusCode: res.status, error: null };
  } catch (err) {
    return {
      ok: false,
      latencyMs: null,
      statusCode: null,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Start the provider prober. Returns a stop() function.
 */
export function startProviderProber(opts: ProberOptions = {}): () => void {
  const apiUrl = (opts.apiUrl ?? 'http://localhost:3001').replace(/\/$/, '');
  const intervalMs = opts.intervalMs ?? 30_000;
  const timeoutMs = opts.timeoutMs ?? 8_000;
  const onProbe = opts.onProbe ?? (() => {});
  const onError = opts.onError ?? (() => {});
  let stopped = false;

  async function fetchTargets(): Promise<HealthTarget[]> {
    try {
      const res = await fetch(`${apiUrl}/api/providers`);
      if (!res.ok) {
        onError(`could not list providers (HTTP ${res.status})`);
        return [];
      }
      const providers = (await res.json()) as Array<{ id: string; name: string; apiUrl?: string }>;
      return providers
        .filter((p): p is HealthTarget => typeof p.apiUrl === 'string' && p.apiUrl.length > 0);
    } catch (err) {
      onError(`list providers failed: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }
  }

  async function reportHealth(target: HealthTarget, result: Awaited<ReturnType<typeof probe>>): Promise<void> {
    try {
      await fetch(`${apiUrl}/api/providers/${encodeURIComponent(target.id)}/health`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ok: result.ok,
          latencyMs: result.latencyMs,
          statusCode: result.statusCode,
          error: result.error,
        }),
      });
    } catch (err) {
      onError(`report health failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function round(): Promise<void> {
    if (stopped) return;
    const targets = await fetchTargets();
    // Probe all targets concurrently; each reports independently.
    await Promise.all(
      targets.map(async (t) => {
        const result = await probe(t.apiUrl, timeoutMs);
        if (stopped) return;
        await reportHealth(t, result);
        onProbe({ name: t.name, ok: result.ok, latencyMs: result.latencyMs, statusCode: result.statusCode });
      })
    );
  }

  const timer = setInterval(() => {
    void round().catch((err) => onError(`round: ${err instanceof Error ? err.message : String(err)}`));
  }, intervalMs);
  // Kick off immediately.
  void round().catch((err) => onError(`round: ${err instanceof Error ? err.message : String(err)}`));

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
