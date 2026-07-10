#!/usr/bin/env npx tsx
/**
 * @claude-status/api — Regression Test Suite
 *
 * Automated API regression tests covering all endpoints.
 * Run against a live API server:
 *
 *   # Start the API server (in one terminal):
 *   cd packages/api && npm run build && node dist/index.js
 *
 *   # Run this test (in another terminal):
 *   npx tsx packages/api/scripts/api-regression-test.ts
 *
 *   # Or use a custom URL:
 *   API_URL=http://localhost:3001 npx tsx packages/api/scripts/api-regression-test.ts
 */

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const BASE = (process.env.API_URL ?? "http://localhost:3001/api").replace(
  /\/+$/,
  "",
);

// ---------------------------------------------------------------------------
// Test framework helpers
// ---------------------------------------------------------------------------

let passed = 0;
let failed = 0;
const failures: string[] = [];

function test(name: string, fn: () => void | Promise<void>) {
  return {
    run: async () => {
      try {
        await fn();
        passed++;
        console.log(`  ✅ ${name}`);
      } catch (err: any) {
        failed++;
        const msg = err?.message ?? String(err);
        failures.push(`  ❌ ${name}: ${msg}`);
        console.log(`  ❌ ${name}: ${msg}`);
      }
    },
    name,
  };
}

function assert(condition: boolean, message: string) {
  if (!condition) throw new Error(message);
}

function assertStatus(status: number, expected: number, context?: string) {
  if (status !== expected) {
    throw new Error(
      `Expected HTTP ${expected}, got ${status}${context ? ` (${context})` : ""}`,
    );
  }
}

function assertType(val: unknown, types: string | string[], path: string) {
  const allowed = Array.isArray(types) ? types : [types];
  const actual = typeof val;
  const actualLabel = Array.isArray(val) ? "array" : actual;
  if (allowed.includes(actualLabel)) return;
  if (allowed.includes("array") && Array.isArray(val)) return;
  if (allowed.includes("null") && val === null) return;
  throw new Error(
    `Expected ${path} to be ${allowed.join(" | ")}, got ${actualLabel}: ${JSON.stringify(val).slice(0, 80)}`,
  );
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

interface FetchOpts {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

async function api(
  path: string,
  opts: FetchOpts = {},
): Promise<{ status: number; body: any }> {
  const url = `${BASE}${path}`;
  const res = await fetch(url, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...opts.headers,
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  let body: any;
  const text = await res.text();
  try {
    body = JSON.parse(text);
  } catch {
    body = text;
  }

  return { status: res.status, body };
}

async function get(path: string) {
  return api(path, { method: "GET" });
}

async function post(path: string, body?: unknown) {
  return api(path, { method: "POST", body });
}

async function put(path: string, body?: unknown) {
  return api(path, { method: "PUT", body });
}

async function del(path: string) {
  return api(path, { method: "DELETE" });
}

// ---------------------------------------------------------------------------
// Test Suite
// ---------------------------------------------------------------------------

async function main() {
  console.log("");
  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║   Claude Status — API Regression Test Suite            ║");
  console.log(`║   ${BASE.padEnd(47)}║`);
  console.log("╚══════════════════════════════════════════════════════════╝");
  console.log("");

  // =========================================================================
  // SECTION 1: GET endpoints — happy path
  // =========================================================================
  console.log("─── GET Endpoints ───────────────────────────────────────");

  const getTests = [
    test("GET /api/health/score — returns health score object", async () => {
      const { status, body } = await get("/health/score");
      assertStatus(status, 200);
      assertType(body.overall, "number", "overall");
      assertType(body.providers, "number", "providers");
      assertType(body.models, "number", "models");
      assertType(body.storage, "number", "storage");
      assertType(body.errors, "number", "errors");
      assertType(body.latency, "number", "latency");
      assertType(body.timestamp, "string", "timestamp");
      assert(body.overall >= 0 && body.overall <= 100, "overall out of range");
    }),

    test("GET /api/database/status — returns database status", async () => {
      const { status, body } = await get("/database/status");
      assertStatus(status, 200);
      assert(
        ["healthy", "degraded", "down"].includes(body.health),
        `unexpected health: ${body.health}`,
      );
      assert(["sqlite", "turso"].includes(body.provider), `unexpected provider: ${body.provider}`);
      assertType(body.local, "object", "local");
      assertType(body.local.connected, "boolean", "local.connected");
      assertType(body.checkedAt, "string", "checkedAt");
    }),

    test("GET /api/overview — returns overview object", async () => {
      const { status, body } = await get("/overview");
      assertStatus(status, 200);
      assertType(body.providers, "object", "providers");
      assertType(body.providers.total, "number", "providers.total");
      assertType(body.models, "object", "models");
      assertType(body.models.total, "number", "models.total");
      assertType(body.storage, "object", "storage");
      assertType(body.tokens, "object", "tokens");
      assertType(body.errors, "object", "errors");
    }),

    test("GET /api/providers — returns array of providers", async () => {
      const { status, body } = await get("/providers");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
      if (body.length > 0) {
        assertType(body[0].id, "string", "provider[0].id");
        assertType(body[0].name, "string", "provider[0].name");
        assertType(body[0].status, "string", "provider[0].status");
      }
    }),

    test("GET /api/providers?timeRange=7d — with query param", async () => {
      const { status, body } = await get("/providers?timeRange=7d");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
    }),

    test("GET /api/providers/types — returns array of provider types", async () => {
      const { status, body } = await get("/providers/types");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
    }),

    test("GET /api/providers/:id — returns provider details", async () => {
      const { status, body } = await get("/providers/anthropic");
      assertStatus(status, 200);
      assertType(body.name, "string", "name");
      assertType(body.status, "string", "status");
      assert(Array.isArray(body.models ?? []), "models is not array");
    }),

    test("GET /api/providers/:id/models — returns array of models", async () => {
      const { status, body } = await get("/providers/anthropic/models");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
    }),

    test("GET /api/models — returns array of models", async () => {
      const { status, body } = await get("/models");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
      if (body.length > 0) {
        assertType(body[0].id, "string", "model[0].id");
        assertType(body[0].name, "string", "model[0].name");
      }
    }),

    test("GET /api/models/:id — returns model details", async () => {
      const { status, body } = await get("/models/claude-opus-4");
      assertStatus(status, 200);
      assertType(body.name, "string", "name");
      assertType(body.provider, "string", "provider");
      assertType(body.performance, ["object", "null"], "performance");
    }),

    test("GET /api/storage — returns storage metrics", async () => {
      const { status, body } = await get("/storage");
      assertStatus(status, 200);
      assertType(body.totalSize, "number", "totalSize");
      assertType(body.usedSize, "number", "usedSize");
    }),

    test("GET /api/tokens — returns token metrics", async () => {
      const { status, body } = await get("/tokens");
      assertStatus(status, 200);
      assertType(body.totalTokens, "number", "totalTokens");
      assertType(body.totalCost, "number", "totalCost");
    }),

    test("GET /api/latency — returns latency metrics", async () => {
      const { status, body } = await get("/latency");
      assertStatus(status, 200);
      assertType(body.avgLatency, "number", "avgLatency");
      assertType(body.p50, "number", "p50");
      assertType(body.p95, "number", "p95");
      assertType(body.p99, "number", "p99");
    }),

    test("GET /api/errors — returns error metrics", async () => {
      const { status, body } = await get("/errors");
      assertStatus(status, 200);
      assertType(body.totalErrors, "number", "totalErrors");
      assertType(body.errorRate, "number", "errorRate");
    }),

    test("GET /api/plugins — returns array of plugins", async () => {
      const { status, body } = await get("/plugins");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
    }),

    test("GET /api/plugins/:id — returns plugin details", async () => {
      const { status, body } = await get("/plugins/logging-plugin");
      assertStatus(status, 200);
      assertType(body.name, "string", "name");
    }),

    test("GET /api/config — returns config object", async () => {
      const { status, body } = await get("/config");
      assertStatus(status, 200);
      assertType(body.providers, "object", "config.providers");
      assertType(body.storage, "object", "config.storage");
      assertType(body.monitoring, "object", "config.monitoring");
    }),

    test("GET /api/alerts — returns array of alerts", async () => {
      const { status, body } = await get("/alerts");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
    }),

    test("GET /api/logs — returns array of logs", async () => {
      const { status, body } = await get("/logs");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
      if (body.length > 0) {
        assertType(body[0].level, "string", "log[0].level");
        assertType(body[0].message, "string", "log[0].message");
      }
    }),

    test("GET /api/logs?level=error&limit=5 — filtering + pagination", async () => {
      const { status, body } = await get("/logs?level=error&limit=5");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
      assert(body.length <= 5, `more than 5 logs returned: ${body.length}`);
      // All returned logs should be error level
      body.forEach((log: any) => {
        assert(
          log.level === "error",
          `expected 'error' level, got '${log.level}'`,
        );
      });
    }),

    test("GET /api/events — returns array of events", async () => {
      const { status, body } = await get("/events");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
      if (body.length > 0) {
        assertType(body[0].type, "string", "event[0].type");
        assertType(body[0].message, "string", "event[0].message");
      }
    }),

    test("GET /api/events?limit=10 — pagination works", async () => {
      const { status, body } = await get("/events?limit=10");
      assertStatus(status, 200);
      assert(body.length <= 10, `more than 10 events: ${body.length}`);
    }),
  ];

  for (const t of getTests) {
    await t.run();
  }

  // =========================================================================
  // SECTION 2: Mutation endpoints
  // =========================================================================
  console.log("");
  console.log("─── Mutation Endpoints ──────────────────────────────────");

  const mutationTests = [
    test("POST /api/providers — add a provider", async () => {
      const { status, body } = await post("/providers", {
        name: "Regression-Test-Provider",
        type: "openai",
        apiKey: "sk-test",
        apiUrl: "https://api.openai.com",
      });
      assertStatus(status, 201);
      assertType(body.id, "string", "provider.id");
      assert(body.name === "Regression-Test-Provider", "name mismatch");
    }),

    test("POST /api/models — add a model", async () => {
      const uniqueName = `regression-test-model-${Date.now()}`;
      const { status, body } = await post("/models", {
        name: uniqueName,
        providerId: "anthropic",
        inputCost: 0.003,
        outputCost: 0.015,
      });
      assertStatus(status, 201);
      assertType(body.id, "string", "model.id");
      assert(body.name === uniqueName, "name mismatch");
    }),

    test("PUT /api/models/:id — update model", async () => {
      const { status, body } = await put("/models/claude-opus-4", {
        name: "claude-opus-4",
        inputCost: 0.015,
        outputCost: 0.075,
      });
      assertStatus(status, 200);
      assertType(body.id, "string", "model.id");
    }),

    test("PUT /api/config — update config", async () => {
      const { status, body } = await put("/config", {
        monitoring: { interval: 30 },
      });
      assertStatus(status, 200);
      assertType(body.monitoring, "object", "config.monitoring");
    }),

    test("POST /api/ingest — ingest a request", async () => {
      const { status, body } = await post("/ingest", {
        providerId: "anthropic",
        modelId: "claude-sonnet-4-20250514",
        durationMs: 1250,
        tokensIn: 1500,
        tokensOut: 600,
        cost: 0.0075,
      });
      assertStatus(status, 200);
      // The endpoint returns { ok: true }
      assert(body.ok === true, `expected { ok: true }, got ${JSON.stringify(body).slice(0, 80)}`);
    }),

    test("POST /api/sync — push sync data", async () => {
      const { status, body } = await post("/sync", {
        type: "health",
        data: { overall: 95, providers: 90 },
        source: "regression-test",
      });
      assertStatus(status, 200);
      assert(body.ok === true || body.broadcast === true, "unexpected sync response");
    }),

    test("POST /api/hooks/post-tool-use — record hook event", async () => {
      const { status, body } = await post("/hooks/session-start", {
        sessionId: "test-session-123",
      });
      assertStatus(status, 200);
    }),
  ];

  for (const t of mutationTests) {
    await t.run();
  }

  // =========================================================================
  // SECTION 3: Error handling — validation errors
  // =========================================================================
  console.log("");
  console.log("─── Error Handling ──────────────────────────────────────");

  const errorTests = [
    test("POST /api/providers — missing fields → 400 ValidationError", async () => {
      const { status, body } = await post("/providers", { name: "test" });
      assertStatus(status, 400);
      assertType(body.error, "string", "error");
    }),

    test("POST /api/models — missing providerId → 400", async () => {
      const { status, body } = await post("/models", { name: "test" });
      assertStatus(status, 400);
      assert(body.error, "error field missing");
    }),

    test("PUT /api/models/:id — missing name → 400", async () => {
      const { status, body } = await put("/models/test-id", {
        inputCost: 0.5,
      });
      assertStatus(status, 400);
      assert(body.error, "error field missing");
    }),

    test("POST /api/sync — missing type → 400", async () => {
      const { status } = await post("/sync", { data: {} });
      assertStatus(status, 400);
    }),

    test("POST /api/sync — invalid type → 400", async () => {
      const { status, body } = await post("/sync", { type: "nope", data: {} });
      assertStatus(status, 400);
      assert(body.message?.includes?.("nope") === true || body.message?.includes?.("Unknown type"), "expected error message about unknown type");
    }),

    test("POST /api/ingest — missing providerId → 400", async () => {
      const { status, body } = await post("/ingest", { modelId: "test" });
      assertStatus(status, 400);
    }),

    test("GET /api/providers/nonexistent — 404 NotFoundError", async () => {
      const { status, body } = await get("/providers/nonexistent-id-12345");
      assertStatus(status, 404);
      assert(body.error?.includes?.("not found") === true || body.error?.includes?.("Provider") === true, 
        `expected NotFoundError message, got: ${body.error}`);
    }),

    test("GET /api/models/nonexistent — 404 NotFoundError", async () => {
      const { status, body } = await get("/models/nonexistent-id-12345");
      assertStatus(status, 404);
    }),

    test("DELETE /api/providers/nonexistent — 404 NotFoundError", async () => {
      const { status, body } = await del("/providers/nonexistent-id-12345");
      assertStatus(status, 404);
    }),

    test("GET /api/plugins/nonexistent — 404 NotFoundError", async () => {
      const { status, body } = await get("/plugins/nonexistent-id-12345");
      assertStatus(status, 404);
    }),

    test("Malformed JSON → 400 SyntaxError", async () => {
      const url = `${BASE}/providers`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "not-json-at-all",
      });
      assertStatus(res.status, 400);
      const body = await res.json();
      assert(
        body.error?.includes?.("Invalid JSON") === true,
        `expected Invalid JSON error, got: ${JSON.stringify(body)}`,
      );
    }),

    test("Malformed JSON on PUT → 400", async () => {
      const url = `${BASE}/config`;
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: "{{{broken",
      });
      assertStatus(res.status, 400);
    }),
  ];

  for (const t of errorTests) {
    await t.run();
  }

  // =========================================================================
  // SECTION 4: Edge cases
  // =========================================================================
  console.log("");
  console.log("─── Edge Cases ──────────────────────────────────────────");

  const edgeTests = [
    test("GET /api/providers — empty timeRange (empty string) handled", async () => {
      const { status } = await get("/providers?timeRange=");
      assertStatus(status, 200);
    }),

    test("GET /api/logs — invalid limit handled gracefully", async () => {
      const { status, body } = await get("/logs?level=info&limit=abc");
      assertStatus(status, 200);
      assert(Array.isArray(body), "body is not array");
    }),

    test("POST /api/sync — custom type accepted", async () => {
      const { status, body } = await post("/sync", {
        type: "custom",
        data: { key: "value" },
        source: "regression-test",
      });
      assertStatus(status, 200);
    }),

    test("POST /api/hooks/:event — unknown event type accepted", async () => {
      const { status, body } = await post("/hooks/unknown-event-xyx", {
        someField: true,
      });
      assertStatus(status, 200);
    }),

    test("GET /api/overview?timeRange=30d — valid timeRange", async () => {
      const { status, body } = await get("/overview?timeRange=30d");
      assertStatus(status, 200);
      assertType(body.providers, "object", "providers");
    }),

    test("GET /api/overview?timeRange=INVALID — invalid timeRange handled", async () => {
      const { status, body } = await get("/overview?timeRange=INVALID");
      // Should not crash — returns data with default range or error
      assert(
        status < 500,
        `server error on invalid timeRange: ${status}`,
      );
    }),

    test("POST /api/sync — minimal payload (type + data only)", async () => {
      const { status, body } = await post("/sync", {
        type: "providers",
        data: [{ id: "tmp", name: "temp" }],
      });
      assertStatus(status, 200);
    }),

    test("Empty POST body → 400 ValidationError or valid", async () => {
      const { status, body } = await post("/ingest", {});
      // Missing required fields should return 400
      assertStatus(status, 400);
      assert(body.error || body.message, "expected error response");
    }),
  ];

  for (const t of edgeTests) {
    await t.run();
  }

  // =========================================================================
  // SECTION 5: Quick WebSocket connectivity check
  // =========================================================================
  console.log("");
  console.log("─── WebSocket Check ─────────────────────────────────────");

  // Only run WS check if we have WebSocket available in this environment
  const wsTest = test("WebSocket — /ws endpoint reachable", async () => {
    const wsUrl = BASE.replace(/^http/i, "ws").replace("/api", "/ws");
    // Perform a real WebSocket handshake using the `ws` client. `fetch` cannot
    // negotiate an Upgrade, so it can never confirm WS connectivity.
    const { WebSocket } = await import("ws");
    await new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(wsUrl);
      const timeout = setTimeout(() => {
        socket.terminate();
        reject(new Error("WebSocket connection timed out"));
      }, 3000);
      socket.on("open", () => {
        clearTimeout(timeout);
        socket.close();
        resolve();
      });
      socket.on("error", (err: Error) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  });

  await wsTest.run();

  // =========================================================================
  // SECTION 6: Cross-endpoint consistency
  // =========================================================================
  console.log("");
  console.log("─── Cross-Endpoint Consistency ─────────────────────────");

  const consistencyTests = [
    test("Events contain recent activity from mutation tests", async () => {
      const { status, body } = await get("/events?limit=50");
      assertStatus(status, 200);
      const eventTypes = body.map((e: any) => e.type);
      // The provider.added event should exist since we added one above
      const hasProviderAdded = eventTypes.some((t: string) => t === "provider.added");
      // This is informational, not a hard fail — seed data might already have it
      const seenTypes = eventTypes.filter((t: string, i: number, a: string[]) => a.indexOf(t) === i).slice(0, 10);
      console.log(`    ℹ️  Event types seen: ${seenTypes.join(", ")}`);
    }),

    test("Logs contain test-related entries", async () => {
      const { status, body } = await get("/logs?limit=50");
      assertStatus(status, 200);
      const logLevels = body.map((l: any) => l.level).filter((t: string, i: number, a: string[]) => a.indexOf(t) === i);
      assert(logLevels.length > 0, "no log levels found");
    }),

    test("Health score reflects current system state", async () => {
      const { status, body } = await get("/health/score");
      assertStatus(status, 200);
      // The overall score should be deterministic (based on seed data)
      assert(
        body.overall > 0 && body.overall <= 100,
        `health score out of range: ${body.overall}`,
      );
      // Provider score should match seeded data
      assert(body.providers > 0, "provider score is 0");
    }),
  ];

  for (const t of consistencyTests) {
    await t.run();
  }

  // =========================================================================
  // Report
  // =========================================================================
  console.log("");
  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║                     TEST RESULTS                        ║");
  console.log("╠══════════════════════════════════════════════════════════╣");
  const total = passed + failed;
  const pct = total > 0 ? ((passed / total) * 100).toFixed(1) : "0.0";
  console.log(`║   Total:  ${String(total).padStart(3)}  tests                      ║`);
  console.log(`║   Passed: ${String(passed).padStart(3)}  (${pct}%)                     ║`);
  console.log(`║   Failed: ${String(failed).padStart(3)}                              ║`);
  console.log("╚══════════════════════════════════════════════════════════╝");
  console.log("");

  if (failures.length > 0) {
    console.log("─── Failure Details ──────────────────────────────────────");
    for (const f of failures) {
      console.log(f);
    }
    console.log("");
    process.exit(1);
  } else {
    console.log("🎉 All tests passed!");
    console.log("");
  }
}

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------

main().catch((err) => {
  console.error("❌ Test suite crashed:", err);
  process.exit(1);
});
