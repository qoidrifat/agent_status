# @claude-status/api

REST + WebSocket server for the Claude Status dashboard.

Base URL: `http://localhost:3001/api`

---

## Error Response Format

Every API error returns a consistent JSON object. This is the **single source of truth** for all error responses across the entire Claude Status API.

### Standard Error Schema

```typescript
{
  "error": string,    // Machine-readable error code / short identifier
  "message": string   // Human-readable description of what went wrong
}
```

Both fields are **always present** in every error response.

### HTTP Status Code → Error Type

| Status | Error Class | When It Occurs |
|--------|-------------|----------------|
| `400` | `ValidationError` | Missing required fields, invalid input, or malformed JSON body |
| `404` | `NotFoundError` | Requested resource does not exist (provider, model, plugin, etc.) |
| `409` | `ConflictError` | Duplicate resource, state conflict |
| `429` | `RateLimitError` | Too many requests to a sensitive endpoint (see [Rate Limits](#rate-limits)) |
| `501` | `NotImplementedError` | Feature not yet implemented |
| `400` | `SyntaxError` | Malformed JSON in request body (body-parser) |
| `500` | Internal Server Error | Unexpected server failure (catch-all) |

### Response Headers

Some error responses include additional headers:

| Header | Status | Description |
|--------|--------|-------------|
| `Retry-After` | `429` | Number of seconds to wait before retrying (rate limiting) |

---

## Error Examples

### `400` — Validation Error (Missing Required Fields)

```bash
curl -s -X POST http://localhost:3001/api/providers \
  -H "Content-Type: application/json" \
  -d '{"name": "test"}'
# → 400
```

```json
{
  "error": "Validation error",
  "message": "name and type are required"
}
```

This occurs when:
- `POST /api/providers` is missing `name` or `type`
- `POST /api/models` is missing `name` or `providerId`
- `PUT /api/models/:id` is missing `name`
- `POST /api/ingest` is missing `providerId` or `modelId`
- `POST /api/sync` is missing `type` or `data`
- `POST /api/sync` uses an unknown `type` value

### `400` — Malformed JSON (Body-Parser SyntaxError)

```bash
curl -s -X PUT http://localhost:3001/api/config \
  -H "Content-Type: application/json" \
  -d 'not-json'
# → 400
```

```json
{
  "error": "Invalid JSON in request body",
  "message": "Unexpected token 'n', \"not-json\" is not valid JSON"
}
```

### `404` — Resource Not Found

```bash
curl -s http://localhost:3001/api/providers/nonexistent-id
# → 404
```

```json
{
  "error": "Provider not found",
  "message": "Provider not found"
}
```

This occurs when the requested resource ID does not match any existing record. The `error` field uses the pattern `"{ResourceName} not found"`.

Resources tracked: `Provider`, `Model`, `Plugin`

### `409` — Conflict (Duplicate Resource)

```bash
curl -s -X POST http://localhost:3001/api/providers \
  -H "Content-Type: application/json" \
  -d '{"name": "Existing-Provider", "type": "openai"}'
# → 409 (if a provider with that name already exists)
```

```json
{
  "error": "Conflict",
  "message": "A provider with this name already exists"
}
```

### `429` — Rate Limit Exceeded

```bash
# After exceeding the rate limit for a sensitive endpoint
curl -s -X POST http://localhost:3001/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"providerId":"anthropic","modelId":"claude-opus-4"}'
# → 429
```

```json
{
  "error": "Rate limit exceeded",
  "message": "Rate limit exceeded. Retry after 45s"
}
```

**Response Headers:**
```
Retry-After: 45
```

#### Rate Limits

| Tier | Limit | Endpoints |
|------|-------|-----------|
| **ingest** | 30 requests per 60s window | `POST /api/ingest` |
| **sync** | 20 requests per 60s window | `POST /api/sync` |
| **mutate** | 15 requests per 60s window | `POST /api/providers`, `POST /api/models`, `PUT /api/models/:id`, `DELETE /api/providers/:id`, `PUT /api/config`, `POST /api/hooks/:event` |

Rate limits are tracked per client IP address with a sliding window. The `Retry-After` header tells you exactly how many seconds to wait.

### `501` — Not Implemented

```json
{
  "error": "Not implemented",
  "message": "\"batch-delete\" is not implemented yet"
}
```

### `500` — Internal Server Error (Catch-All)

```json
{
  "error": "Internal server error",
  "message": "Cannot read properties of undefined (reading 'id')"
}
```

This is the last-resort error. If you see this, something unexpected went wrong on the server. Check the system logs (`GET /api/logs?level=error`) for more details.

---

## Error Handling Quick Reference

### For API Consumers

```typescript
// Expected error response shape
interface ApiErrorResponse {
  error: string;
  message: string;
}

// Recommended client-side handling
async function apiCall<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const body: ApiErrorResponse = await res.json();
    switch (res.status) {
      case 400:
        // Validation error — fix the request body
        throw new ValidationError(body.message);
      case 404:
        // Not found — resource doesn't exist
        return null;
      case 409:
        // Conflict — handle duplicate / state conflict
        throw new ConflictError(body.message);
      case 429:
        // Rate limited — wait Retry-After seconds
        const retryAfter = res.headers.get('Retry-After');
        await delay(Number(retryAfter) * 1000);
        return apiCall<T>(url);  // retry
      case 501:
        throw new NotImplementedError(body.message);
      default:
        throw new Error(`API error: ${res.status} ${body.message}`);
    }
  }
  return res.json();
}
```

### For Curl / Scripts

```bash
# Check response status
HTTP_STATUS=$(curl -s -o /tmp/response.json -w "%{http_code}" \
  -X POST http://localhost:3001/api/ingest \
  -H "Content-Type: application/json" \
  -d '{"providerId":"x","modelId":"y"}')

if [ "$HTTP_STATUS" -eq 429 ]; then
  RETRY_AFTER=$(grep -oP 'Retry after \K\d+' /tmp/response.json)
  echo "Rate limited. Retrying in ${RETRY_AFTER}s..."
  sleep "$RETRY_AFTER"
  # retry
fi
```

---

## Endpoint Summary

### GET Endpoints (No Rate Limit)

| Endpoint | Description |
|----------|-------------|
| `GET /api/health/score` | Overall system health (0-100) |
| `GET /api/database/status` | Database connection status |
| `GET /api/overview` | Aggregate dashboard overview |
| `GET /api/providers` | List all providers |
| `GET /api/providers/types` | Available provider types |
| `GET /api/providers/:id` | Provider details |
| `GET /api/providers/:id/models` | Models for a provider |
| `GET /api/models` | List all models |
| `GET /api/models/:id` | Model details |
| `GET /api/storage` | Storage metrics |
| `GET /api/tokens` | Token usage and cost |
| `GET /api/latency` | Latency metrics |
| `GET /api/errors` | Error metrics |
| `GET /api/plugins` | List all plugins |
| `GET /api/plugins/:id` | Plugin details |
| `GET /api/config` | Current configuration |
| `GET /api/alerts` | Active alerts |
| `GET /api/logs` | System logs |
| `GET /api/events` | System events |

### Mutation Endpoints (Rate Limited)

| Endpoint | Rate Limit Tier | Description |
|----------|----------------|-------------|
| `POST /api/providers` | mutate (15/min) | Add a provider |
| `POST /api/models` | mutate (15/min) | Add a model |
| `PUT /api/models/:id` | mutate (15/min) | Update a model |
| `DELETE /api/providers/:id` | mutate (15/min) | Delete a provider |
| `PUT /api/config` | mutate (15/min) | Update configuration |
| `POST /api/hooks/:event` | mutate (15/min) | Record a hook event |
| `POST /api/sync` | sync (20/min) | Push third-party data |
| `POST /api/ingest` | ingest (30/min) | Ingest a request record |

---

## WebSocket

WebSocket endpoint: `ws://localhost:3001/ws`

### Messages

On connection, the server pushes the full current state:

```json
{"type": "health",   "data": { ... }}
{"type": "overview", "data": { ... }}
{"type": "providers","data": [ ... ]}
{"type": "models",   "data": [ ... ]}
{"type": "tokens",   "data": { ... }}
{"type": "storage",  "data": { ... }}
{"type": "latency",  "data": { ... }}
{"type": "errors",   "data": { ... }}
{"type": "events",   "data": [ ... ]}
{"type": "logs",     "data": [ ... ]}
```

Periodic full-state push every 10 seconds.

Client → Server ping:
```json
{"type": "ping"}
```
Server → Client pong:
```json
{"type": "pong"}
```
