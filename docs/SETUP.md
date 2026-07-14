# Agent Status Setup Guide

Complete guide for building, installing, and running **Agent Status** locally.

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** ≥22.5.0 ([Download](https://nodejs.org/))
- **npm** ≥10.0.0 (comes with Node.js)
- **Git** (for cloning the repository)

> ⚠️ **Node.js 22.5.0+ is required** because the storage layer uses the built-in
> [`node:sqlite`](https://nodejs.org/api/sqlite.html) module (added in v22.5.0).
> Older versions (including 20.x) will fail when building `@agent-status/storage`.

Verify your installation:

```bash
node --version  # Should be v22.5.0 or higher
npm --version   # Should be v10.0.0 or higher
```

---

## Installation

### Clone & Build

```bash
git clone https://github.com/qoidrifat/agent-status.git
cd agent-status
npm install
npm run build
```

### Start Everything

```bash
npm run start
```

| Service | URL | Description |
|---------|-----|-------------|
| **Dashboard** | http://localhost:5678 | Web UI with live monitoring |
| **API Server** | http://localhost:3001 | REST API + WebSocket + SSE |
| **WebSocket** | ws://localhost:3001/ws | Real-time data push |

### Start Individual Services

```bash
# API only
npm run start:api

# Dashboard only
npm run start:dash
```

### Start the Collector Daemon

The collector watches Claude Code transcript directories and ingests usage data, probes provider health, and auto-discovers models:

```bash
node packages/collector/dist/index.js

# Backfill historical transcripts
node packages/collector/dist/index.js --backfill

# Record a single request
node packages/collector/dist/index.js --once anthropic claude-sonnet-4 5000 1000 200 0.015

# Purge seed/demo data
node packages/collector/dist/index.js --purge-seed

# Print hook install script
node packages/collector/dist/index.js --install
```

---

## MCP Integration

Agent Status exposes **9 MCP tools** for any MCP-compatible AI coding agent.

### Quick connect

```bash
node packages/cli/dist/cli.js mcp
```

### Claude Code

```bash
claude --plugin-dir /path/to/agent-status
```

### Any MCP client (Gemini CLI, Codex CLI, Qwen CLI, etc.)

Add to your agent's MCP config:

```json
{
  "mcpServers": {
    "agent-status": {
      "command": "node",
      "args": ["/path/to/agent-status/packages/cli/dist/cli.js", "mcp"],
      "env": { "AGENT_STATUS_API_URL": "http://localhost:3001" }
    }
  }
}
```

### Available MCP Tools

| Tool | Description |
|------|-------------|
| `agent_status_health` | Get system health score and metrics |
| `agent_status_providers` | Get provider status and metrics |
| `agent_status_models` | Get model usage statistics |
| `agent_status_storage` | Get storage usage metrics |
| `agent_status_tokens` | Get token usage analytics |
| `agent_status_errors` | Get recent errors and analysis |
| `agent_status_plugins` | Get installed plugin health |
| `agent_status_diagnose` | Run comprehensive diagnostics |
| `agent_status_sync_push` | Push arbitrary data to the dashboard |

---

## Architecture

```
agent-status/
├── packages/
│   ├── core/              # Domain logic and business rules
│   ├── monitor/           # Monitoring engine stubs
│   ├── api/               # REST API server (Express + WebSocket)
│   ├── storage/           # Data persistence (SQLite + Turso)
│   ├── telemetry/         # Telemetry collection & aggregation
│   ├── dashboard/         # Next.js web UI (App Router)
│   ├── cli/               # Command-line interface (Commander.js)
│   ├── integrations/      # Claude Code hooks & MCP server
│   ├── plugins/           # Plugin system & auto-sync
│   └── collector/         # Data collector daemon
├── docs/                  # Documentation
├── scripts/               # Build and utility scripts
├── .claude-plugin/        # Claude Code plugin manifest
├── .mcp.json              # MCP server configuration
└── turbo.json             # Turborepo pipeline configuration
```

### Data Flow

```
Claude Code / AI Agent
    │ Hook Events / Transcripts
    ▼
┌────────────────┐     ┌─────────────────┐
│   Collector    │────→│    API Server    │
│ • Transcript  │     │ • REST endpoints │
│   Watcher     │     │ • WebSocket push │
│ • Provider    │     │ • Rate limiting  │
│   Prober      │     │ • Error handling │
│ • Model       │     └────────┬─────────┘
│   Syncer      │              │
└────────────────┘             │
    │                          ▼
    ▼              ┌─────────────────────┐
┌────────────┐     │  Dashboard (Next.js)│
│  SQLite DB │     │ • Recharts          │
│ • node:sqlite│   │ • Zustand           │
│ • Turso opt │    │ • Dark glass UI     │
│ • WAL mode  │    │ • Responsive        │
└────────────┘     └─────────────────────┘
```

### Build order

1. `@agent-status/core` — (no dependencies)
2. `@agent-status/storage` — depends on core
3. `@agent-status/monitor` — depends on core
4. `@agent-status/telemetry` — depends on core + storage
5. `@agent-status/api` — depends on core + storage
6. `@agent-status/cli` — depends on core + api + storage
7. `@agent-status/integrations` — depends on core + api + storage
8. `@agent-status/plugins` — depends on core
9. `@agent-status/dashboard` — standalone Next.js app
10. `@agent-status/collector` — depends on storage + integrations

---

## Package-Specific Setup

### Storage Package (`@agent-status/storage`)

```bash
cd packages/storage
npm install
npm run build

# Initialize database (creates ~/.agent-status/agent-status.db)
npm run migrate
```

### API Package (`@agent-status/api`)

```bash
cd packages/api
npm install
npm run build

# Start API server
npm start
# Server runs on http://localhost:3001
```

### Dashboard Package (`@agent-status/dashboard`)

```bash
cd packages/dashboard
npm install
npm run build

# Start development server
npm run dev
# Dashboard runs on http://localhost:5678

# Build for production
npm run build
npm start
```

### CLI Package (`@agent-status/cli`)

```bash
cd packages/cli
npm install
npm run build

# Link for local development
npm link

# Now you can use the CLI
agent-status --help
```

### Other Packages

```bash
cd packages/core      # npm install && npm run build && npm test
cd packages/monitor   # npm install && npm run build && npm test
cd packages/telemetry # npm install && npm run build && npm test
cd packages/plugins   # npm install && npm run build && npm test
cd packages/collector # npm install && npm run build
cd packages/integrations # npm install && npm run build
```

---

## Configuration

### 1. Create Configuration Directory

```bash
# Linux/macOS
mkdir -p ~/.agent-status/config
mkdir -p ~/.agent-status/data
mkdir -p ~/.agent-status/logs

# Windows
mkdir %USERPROFILE%\\.agent-status\\config
mkdir %USERPROFILE%\\.agent-status\\data
mkdir %USERPROFILE%\\.agent-status\\logs
```

### 2. Create Configuration File

Create `~/.agent-status/config/user.json`:

```json
{
  "worker": {
    "port": 5678,
    "autoStart": true,
    "logLevel": "info"
  },
  "monitoring": {
    "interval": 60000,
    "providers": true,
    "models": true,
    "storage": true,
    "tokens": true,
    "errors": true,
    "plugins": true
  },
  "storage": {
    "retentionDays": 30,
    "maxDatabaseSize": 1073741824
  },
  "alerts": {
    "enabled": true,
    "thresholds": {
      "storage": {
        "warning": 524288000,
        "critical": 1073741824
      },
      "errorRate": {
        "warning": 5,
        "critical": 10
      },
      "latency": {
        "warning": 5000,
        "critical": 10000
      }
    }
  }
}
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `AGENT_STATUS_API_URL` | `http://localhost:3001` | API server URL |
| `AGENT_STATUS_DB` | `~/.agent-status/agent-status.db` | Database file path |
| `AGENT_STATUS_SEED` | (unset) | Set to `1` to seed demo data |
| `AGENT_STATUS_PROJECTS_DIR` | `~/.claude/projects` | Transcript directory to watch |
| `AGENT_STATUS_POLL_MS` | `3000` | Transcript poll interval (ms) |
| `AGENT_STATUS_HEALTH_MS` | `30000` | Health probe interval (ms) |
| `AGENT_STATUS_MODEL_SYNC_MS` | `3600000` | Model sync interval (ms) |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001/api` | Dashboard API URL |
| `NEXT_PUBLIC_WS_URL` | `ws://localhost:3001/ws` | Dashboard WS URL |

---

## Running the Application

### Development Mode

```bash
# Start all services in development mode with hot reload
npm run dev
```

This starts:
- API server with hot reload on `http://localhost:3001`
- Dashboard with hot reload on `http://localhost:5678`
- File watchers for all packages

### Production Mode

```bash
# Build all packages
npm run build

# Start API server
npm run start:api

# Start dashboard (in another terminal)
npm run start:dash
```

### Using the CLI

```bash
agent-status health          # Show health status
agent-status providers       # List providers
agent-status models          # List models
agent-status storage         # Show storage usage
agent-status tokens          # Show token usage
agent-status errors          # Show recent errors
agent-status plugins         # List plugins
agent-status start           # Start collector daemon
agent-status stop            # Stop collector daemon
agent-status logs            # Show service logs
agent-status diagnose        # Run diagnostics
agent-status audit           # Audit configuration
agent-status report          # Generate report
agent-status update          # Update to latest version
```

---

## Database

The database is created automatically on first run at `~/.agent-status/agent-status.db`.

### Initialize manually

```bash
cd packages/storage
npm run migrate
```

### Schema

Tables: `providers`, `models`, `requests`, `health_checks`, `storage_samples`, `plugins`, `plugin_logs`, `plugin_metrics`, `config`, `alerts`, `logs`, `events`

### Turso (Optional Cloud Sync)

For cloud replication, configure Turso via `~/.agent-status/config/user.json`.
See [TURSO_SETUP.md](./TURSO_SETUP.md) for details.

---

## Scripts Reference

### Root Package Scripts

```bash
npm run build          # Build all packages
npm run dev            # Start development mode with watch
npm test               # Run all tests
npm run lint           # Lint all packages
npm run format         # Format code with Prettier
npm run clean          # Clean build artifacts
npm run typecheck      # Type-check all packages
npm run start          # Start API + dashboard
npm run start:api      # Start API server only
npm run start:dash     # Start dashboard only
```

### Package-Specific Scripts

```bash
npm run build          # Build the package
npm run dev            # Development mode with watch
npm test               # Run tests
npm run typecheck      # Type-check (most packages)
```

---

## Troubleshooting

### Port Already in Use

If port 3001 or 5678 is already in use:

```bash
# Set environment variables
AGENT_STATUS_API_URL=http://localhost:3002 npm run start:api
NEXT_PUBLIC_API_URL=http://localhost:3002/api NEXT_PUBLIC_WS_URL=ws://localhost:3002/ws npm run start:dash
```

### Build Errors

```bash
# Clean all build artifacts
npm run clean

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Rebuild
npm run build
```

### Database Locked

```bash
# Stop all services, then:
rm ~/.agent-status/agent-status.db-journal
```

### Permission Errors

```bash
# Linux/macOS
chmod -R 755 ~/.agent-status

# Windows
# Run terminal as Administrator
```

---

## Health Score

Agent Status calculates an overall health score (0–100) based on:

| Factor | Weight | Source |
|--------|--------|--------|
| Provider Health | 20% | Status (healthy/degraded/down) |
| Latency | 20% | Average response time |
| Error Rate | 20% | Error frequency |
| Storage | 20% | Utilization percentage |
| Models | 20% | Inherits from provider health |

**Rating Scale:**
- 90–100: Excellent ✅
- 70–89: Good 👍
- 50–69: Warning ⚠️
- 0–49: Critical 🚨

---

## Next Steps

After setup:

1. **Explore the Dashboard**: Open http://localhost:5678
2. **Add a Provider**: Use the Providers page to add API providers
3. **Run the Collector**: `node packages/collector/dist/index.js` (or `npm run start`)
4. **Check Health**: View the health score on the dashboard overview
5. **View Logs**: Check `agent-status logs` or the Logs page
6. **Run Diagnostics**: `agent-status diagnose`
7. **Read More**: [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## Getting Help

- **Documentation**: [Full Documentation](./docs/)
- **Issues**: [GitHub Issues](https://github.com/qoidrifat/agent-status/issues)
- **Discussions**: [GitHub Discussions](https://github.com/qoidrifat/agent-status/discussions)

---

**Happy Monitoring! 🚀**
