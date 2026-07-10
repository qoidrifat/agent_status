/**
 * Transcript watcher — turns real Claude Code activity into dashboard data.
 *
 * Claude Code appends every turn to a JSONL transcript under
 * `~/.claude/projects/<slug>/<sessionId>.jsonl`. Each assistant turn carries the
 * real model id, token usage, and a timestamp. We tail those files and POST one
 * request per assistant turn to the API's /api/ingest endpoint — so the
 * dashboard reflects actual usage instead of seed data, with no hook install and
 * no proxy in the request path.
 *
 * Polling (not fs.watch) is deliberate: it is reliable across platforms and
 * network drives, and a few-second interval is plenty for an observability view.
 */

import { readdirSync, statSync, existsSync, createReadStream } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

export interface WatcherOptions {
  /** Directory holding Claude Code project transcripts. */
  projectsDir?: string;
  /** API base URL to ingest into. */
  apiUrl?: string;
  /** Provider name to attribute requests to (created if missing). */
  providerName?: string;
  /** Provider type (for creation). */
  providerType?: string;
  /** Poll interval in ms. */
  pollMs?: number;
  /**
   * When true, ingest assistant turns already present in transcripts at startup.
   * When false (default), start at end-of-file and only ingest new turns.
   */
  backfill?: boolean;
  /**
   * Minimum ms between ingest calls. Paces backfill under the API rate limit;
   * realtime turns are far apart so this rarely bites. Default 0 (no pacing) for
   * realtime, set higher for backfill.
   */
  minIngestGapMs?: number;
  /** Called for each ingested turn (for logging). */
  onIngest?: (info: { model: string; tokensIn: number; tokensOut: number; durationMs: number; cost: number }) => void;
  /** Called on non-fatal errors. */
  onError?: (msg: string) => void;
}

/** Approximate USD pricing per 1M tokens, keyed by model-id substring. */
const PRICING: Array<{ match: RegExp; inPerM: number; outPerM: number }> = [
  { match: /opus/i, inPerM: 15, outPerM: 75 },
  { match: /sonnet/i, inPerM: 3, outPerM: 15 },
  { match: /haiku/i, inPerM: 0.8, outPerM: 4 },
];

function estimateCost(model: string, tokensIn: number, tokensOut: number): number {
  const p = PRICING.find((x) => x.match.test(model)) ?? { inPerM: 3, outPerM: 15 };
  return (tokensIn * p.inPerM + tokensOut * p.outPerM) / 1_000_000;
}

export function defaultProjectsDir(): string {
  return join(homedir(), '.claude', 'projects');
}

interface AssistantTurn {
  model: string;
  tokensIn: number;
  tokensOut: number;
  durationMs: number;
  isError: boolean;
  ts: number;
}

/**
 * Parse one JSONL line into an assistant turn, or null if it is not an
 * assistant message with usage. `prevTs` is the timestamp of the previous line
 * in the same file, used to approximate the turn duration.
 */
export function parseLine(line: string, prevTs: number | null): AssistantTurn | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  let obj: any;
  try {
    obj = JSON.parse(trimmed);
  } catch {
    return null;
  }
  if (obj?.type !== 'assistant' || !obj.message?.usage) return null;

  const model = obj.message.model ?? 'unknown';
  // Skip Claude Code's synthetic/injected assistant turns — they are not real
  // model calls (model is "<synthetic>" and all token counts are zero).
  if (model === '<synthetic>') return null;

  const usage = obj.message.usage;
  // Count cache reads/writes as input — they are billed and reflect real work.
  const tokensIn =
    (usage.input_tokens ?? 0) +
    (usage.cache_read_input_tokens ?? 0) +
    (usage.cache_creation_input_tokens ?? 0);
  const tokensOut = usage.output_tokens ?? 0;

  // No tokens at all => not a real request; skip (covers other injected turns).
  if (tokensIn === 0 && tokensOut === 0) return null;

  const ts = obj.timestamp ? Date.parse(obj.timestamp) : Date.now();

  // Duration proxy: gap since the previous transcript line, clamped to a sane
  // window so idle time between sessions is not counted as latency.
  let durationMs = 0;
  if (prevTs !== null && ts >= prevTs) {
    durationMs = Math.min(ts - prevTs, 120_000);
  }

  const isError = obj.message.stop_reason === 'error';
  return { model, tokensIn, tokensOut, durationMs, isError, ts };
}

/** Read new bytes of a file from `offset`, returning lines and the new offset. */
function readNewLines(path: string, offset: number): Promise<{ lines: string[]; nextOffset: number }> {
  return new Promise((resolve, reject) => {
    const size = statSync(path).size;
    if (size <= offset) {
      resolve({ lines: [], nextOffset: offset });
      return;
    }
    const chunks: Buffer[] = [];
    createReadStream(path, { start: offset, end: size - 1 })
      .on('data', (c) => chunks.push(c as Buffer))
      .on('error', reject)
      .on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        // Keep only whole lines; leave a trailing partial line for next poll by
        // rewinding the offset to the last newline.
        const lastNl = text.lastIndexOf('\n');
        if (lastNl === -1) {
          resolve({ lines: [], nextOffset: offset }); // no complete line yet
          return;
        }
        const complete = text.slice(0, lastNl);
        const consumed = Buffer.byteLength(complete + '\n', 'utf8');
        resolve({ lines: complete.split('\n'), nextOffset: offset + consumed });
      });
  });
}

/**
 * Watch transcripts and ingest assistant turns. Returns a stop() function.
 */
export function startTranscriptWatcher(opts: WatcherOptions = {}): () => void {
  const projectsDir = opts.projectsDir ?? defaultProjectsDir();
  const apiUrl = (opts.apiUrl ?? 'http://localhost:3001').replace(/\/$/, '');
  const providerName = opts.providerName ?? 'Claude Code';
  const providerType = opts.providerType ?? 'anthropic';
  const pollMs = opts.pollMs ?? 3000;
  // Default pacing: none for realtime, ~220ms during backfill to stay under the
  // API ingest rate limit while draining historical turns.
  const minIngestGapMs = opts.minIngestGapMs ?? (opts.backfill ? 220 : 0);
  const onIngest = opts.onIngest ?? (() => {});
  const onError = opts.onError ?? (() => {});

  // path -> byte offset already processed
  const offsets = new Map<string, number>();
  // path -> timestamp of last processed line (for duration proxy)
  const lastTs = new Map<string, number>();
  let providerId: string | null = null;
  let stopped = false;

  /** Resolve (or create) the provider row and cache its id. */
  async function ensureProvider(): Promise<string | null> {
    if (providerId) return providerId;
    try {
      const listRes = await fetch(`${apiUrl}/api/providers`);
      if (listRes.ok) {
        const providers = (await listRes.json()) as Array<{ id: string; name: string }>;
        const found = providers.find((p) => p.name === providerName);
        if (found) {
          providerId = found.id;
          return providerId;
        }
      }
      const createRes = await fetch(`${apiUrl}/api/providers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: providerName, type: providerType }),
      });
      if (createRes.ok) {
        const created = (await createRes.json()) as { id: string };
        providerId = created.id;
        return providerId;
      }
      onError(`could not resolve provider (HTTP ${createRes.status})`);
    } catch (err) {
      onError(`provider resolve failed: ${err instanceof Error ? err.message : String(err)}`);
    }
    return null;
  }

  let lastIngestAt = 0;
  async function ingest(turn: AssistantTurn): Promise<void> {
    const pid = await ensureProvider();
    if (!pid) return;
    // Pace ingests so bursts (backfill) stay under the API rate limit.
    if (minIngestGapMs > 0) {
      const wait = lastIngestAt + minIngestGapMs - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
    lastIngestAt = Date.now();
    const cost = estimateCost(turn.model, turn.tokensIn, turn.tokensOut);
    const body = JSON.stringify({
      providerId: pid,
      modelId: turn.model,
      durationMs: turn.durationMs,
      tokensIn: turn.tokensIn,
      tokensOut: turn.tokensOut,
      cost,
      isError: turn.isError,
    });
    // Retry on 429 with backoff so a burst (e.g. backfill) drains instead of
    // dropping turns when the local rate limit kicks in.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const res = await fetch(`${apiUrl}/api/ingest`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        });
        if (res.ok) {
          onIngest({ model: turn.model, tokensIn: turn.tokensIn, tokensOut: turn.tokensOut, durationMs: turn.durationMs, cost });
          return;
        }
        if (res.status === 429) {
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }
        onError(`ingest failed (HTTP ${res.status})`);
        return;
      } catch (err) {
        onError(`ingest error: ${err instanceof Error ? err.message : String(err)}`);
        return;
      }
    }
    onError('ingest dropped after repeated 429s');
  }

  function listTranscripts(): string[] {
    if (!existsSync(projectsDir)) return [];
    const out: string[] = [];
    for (const project of readdirSync(projectsDir)) {
      const dir = join(projectsDir, project);
      let entries: string[];
      try {
        if (!statSync(dir).isDirectory()) continue;
        entries = readdirSync(dir);
      } catch {
        continue;
      }
      for (const f of entries) {
        if (f.endsWith('.jsonl')) out.push(join(dir, f));
      }
    }
    return out;
  }

  async function poll(): Promise<void> {
    if (stopped) return;
    for (const path of listTranscripts()) {
      let offset = offsets.get(path);
      if (offset === undefined) {
        // First time we see this file. Skip to end unless backfilling.
        offset = opts.backfill ? 0 : statSync(path).size;
        offsets.set(path, offset);
        if (!opts.backfill) continue;
      }
      let result;
      try {
        result = await readNewLines(path, offset);
      } catch (err) {
        onError(`read ${path}: ${err instanceof Error ? err.message : String(err)}`);
        continue;
      }
      if (result.nextOffset === offset) continue;
      offsets.set(path, result.nextOffset);

      for (const line of result.lines) {
        const prev = lastTs.get(path) ?? null;
        // Track timestamp of every line (user + assistant) for the duration proxy.
        const tsMatch = /"timestamp":"([^"]+)"/.exec(line);
        if (tsMatch) lastTs.set(path, Date.parse(tsMatch[1]));

        const turn = parseLine(line, prev);
        if (turn) await ingest(turn);
      }
    }
  }

  const timer = setInterval(() => {
    void poll().catch((err) => onError(`poll: ${err instanceof Error ? err.message : String(err)}`));
  }, pollMs);
  // Kick off immediately.
  void poll().catch((err) => onError(`poll: ${err instanceof Error ? err.message : String(err)}`));

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
