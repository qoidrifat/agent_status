# Agent Status

> **Local-first observability and monitoring platform for AI coding agents**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D22.5.0-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/qoidrifat/agent-status/pulls)

**Agent Status** is a production-ready, local-first observability platform that provides comprehensive runtime intelligence, diagnostics, telemetry, and health monitoring for AI coding agents — all running locally on your machine with zero external dependencies. It works with any agent that supports the **Model Context Protocol (MCP)**, including Claude Code, Gemini CLI, Codex CLI, Qwen CLI, and others.

---

## ✨ Features

### 🔍 Core Monitoring

| Feature | Description |
|---------|-------------|
| **Provider Health** | Track Anthropic, OpenAI, DeepSeek, OpenRouter, Google AI, Groq, Together AI, and custom API providers with live uptime/latency/status probes |
| **Model Performance** | Monitor model usage, latency percentiles (P50/P90/P95/P99), and token consumption across all providers |
| **Token Analytics** | Detailed token usage tracking with cost estimation, top models, and historical trends |
| **Error Intelligence** | Capture, categorize, and analyze errors with rate tracking and root cause analysis |
| **Latency Tracking** | Measure response times with percentile distributions and slowest-request identification |
| **Storage Analytics** | Track SQLite database growth, session counts, event buffers, and utilization thresholds |
| **Plugin Monitoring** | Track plugin health, execution times, and error counts |
| **Alert System** | Automated alerts with severity levels (critical/warning/info) and status management |
| **Auto-Discovery** | Automatically discovers models from provider APIs (OpenAI, Anthropic, Google, Groq, Together, DeepSeek, OpenRouter) |
| **Real Transcripts** | Watches Claude Code transcript directories to ingest real usage data automatically |

### 🖥️ Dashboard

- **Real-time Updates** — WebSocket-powered live monitoring with sub-second push
- **Interactive Charts** — Stacked bar charts with Recharts showing request activity vs errors
- **Animated Gauges** — Latency distribution donut charts with smooth CSS transitions
- **Health Score** — Overall system health (0–100) derived from providers, latency, errors, and storage
- **Dark Theme** — Premium glassmorphism UI with subtle gradients and micro-interactions
- **Responsive Design** — Desktop sidebar rail + mobile off-canvas drawer
- **KPI Row** — At-a-glance metrics: health, requests, latency, tokens, cost, alerts
- **System Resources** — Live database storage, session records, event buffers, and threshold gauges
- **Status Bar** — WebSocket connection state, live clock, last-updated timestamp, version info

### 🛠️ Developer Experience

- **Zero Config** — Works out of the box with sensible defaults
- **Local-First** — All data stays on your machine
- **Privacy-First** — No telemetry, tracking, or cloud dependencies
- **CLI Tools** — Powerful command-line interface with 15+ commands
- **MCP Integration** — 9 MCP tools for any MCP-compatible agent
- **Plugin System** — Extensible architecture for custom monitoring plugins
- **Auto-Sync** — Push third-party data to the dashboard in real-time

---

## 🚀 Quick Start

### Run from source

```bash
# Clone and install
git clone https://github.com/qoidrifat/agent-status.git
cd agent-status
npm install
npm run build

# Start the API + dashboard
npm run start
```

| Service | URL | Description |
|---------|-----|-------------|
| **Dashboard** | http://localhost:5678 | Web UI with live monitoring |
| **API Server** | http://localhost:3001 | REST API + WebSocket + SSE |
| **WebSocket** | ws://localhost:3001/ws | Real-time data push |

### Start individual services

```bash
# API only
npm run start:api

# Dashboard only
npm run start:dash
```

### Run the collector daemon

The collector watches Claude Code transcript directories and ingests usage data automatically:

```bash
# Start the collector
node packages/collector/dist/index.js

# Backfill historical transcripts
node packages/collector/dist/index.js --backfill

# Record a single request
node packages/collector/dist/index.js --once anthropic claude-sonnet-4 5000 1000 200 0.015
```

> ⏱️ You can also simply run `npm run start` from the root to start everything at once.

---

## 🔌 MCP Integration

Agent Status exposes 9 MCP tools for any MCP-compatible AI coding agent.

### Quick connect

```bash
# Run the MCP server on stdio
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

## 📊 Dashboard Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | **Overview** | Health score, KPIs, provider status, model performance, request activity chart, latency distribution, system resources |
| `/providers` | **Providers** | Provider list with status, uptime, response time, error rate |
| `/providers/[id]` | **Provider Detail** | Individual provider metrics, models, history |
| `/models` | **Models** | Model performance, token usage, cost tracking |
| `/tokens` | **Tokens** | Token consumption analytics, cost breakdown |
| `/latency` | **Latency** | Response time analysis, percentiles, slowest requests |
| `/errors` | **Errors** | Error patterns, rate tracking, root cause analysis |
| `/storage` | **Storage** | Database size, utilization, thresholds |
| `/alerts` | **Alerts** | Active, acknowledged, and resolved alerts |
| `/logs` | **Logs** | System logs and events |
| `/plugins` | **Plugins** | Plugin health and performance |
| `/events` | **Events** | System event stream |
| `/settings` | **Settings** | Configuration and preferences |

---

## 🛠️ CLI Commands

### Monitoring

```bash
agent-status health          # Show health status
agent-status providers       # List providers
agent-status models          # List models
agent-status storage         # Show storage usage
agent-status tokens          # Show token usage
agent-status errors          # Show recent errors
agent-status plugins         # List plugins
```

### Service

```bash
agent-status start           # Start collector daemon
agent-status stop            # Stop collector daemon
agent-status restart         # Restart collector daemon
agent-status status          # Show service status
agent-status logs            # Show service logs
```

### Configuration

```bash
agent-status config show     # Show configuration
agent-status config edit     # Edit configuration
agent-status config reset    # Reset to defaults
```

### Diagnostics

```bash
agent-status diagnose        # Run diagnostics
agent-status audit           # Audit configuration
agent-status report          # Generate report
agent-status update          # Update to latest version
```

---

## 🏗️ Architecture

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

### Technology Stack

| Layer | Technology |
|-------|-----------|
| **Runtime** | Node.js ≥22.5.0 |
| **Language** | TypeScript 5.3 (strict mode) |
| **Database** | SQLite (`node:sqlite`, no native deps) + optional Turso |
| **API Server** | Express.js + WebSocket (`ws`) |
| **Dashboard** | Next.js 16 (App Router) + React 18 |
| **UI Components** | Radix UI + Tailwind CSS + shadcn/ui |
| **Charts** | Recharts 3 |
| **State** | Zustand |
| **CLI** | Commander.js + Chalk + Inquirer |
| **Build** | tsup + Turborepo |
| **Validation** | Zod |
| **MCP** | @modelcontextprotocol/sdk |

---

## 📦 Packages

| Package | Description | Status |
|---------|-------------|--------|
| `@agent-status/api` | REST API with WebSocket/SSE, rate limiting, error handling | ✅ Active |
| `@agent-status/cli` | CLI with 15+ commands for monitoring & management | ✅ Active |
| `@agent-status/collector` | Transcript watcher + provider prober + model syncer daemon | ✅ Active |
| `@agent-status/core` | Domain logic and business rules | ✅ Active |
| `@agent-status/dashboard` | Next.js web UI with Recharts, Zustand, glassmorphism | ✅ Active |
| `@agent-status/integrations` | Claude Code hooks + 9-tool MCP server | ✅ Active |
| `@agent-status/monitor` | Monitoring engine stubs | ⚡ Stub |
| `@agent-status/plugins` | Plugin system with auto-sync and sync providers | ✅ Active |
| `@agent-status/storage` | SQLite persistence with Turso support, migrations, seeding | ✅ Active |
| `@agent-status/telemetry` | Telemetry collectors, aggregators, analytics engine | ✅ Active |

---

## 🔐 Security & Privacy

- **Local-First** — All data stays on localhost
- **No External Calls** — Zero network communication (except to monitored APIs)
- **Data Masking** — API keys and tokens are masked in UI
- **API Keys Stored Locally** — Provider API keys stored in local SQLite only
- **Audit Logging** — All access logged for security

---

## 📈 Health Score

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

## ⚙️ Configuration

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

### Dashboard Configuration

Edit `~/.agent-status/config/user.json`:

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
      "storage": { "warning": 524288000, "critical": 1073741824 },
      "errorRate": { "warning": 5, "critical": 10 },
      "latency": { "warning": 5000, "critical": 10000 }
    }
  }
}
```

---

## 🧪 Development

### Prerequisites

- **Node.js** ≥22.5.0 ([Download](https://nodejs.org/))
- **npm** ≥10.0.0 (comes with Node.js)
- **Git** (for cloning)

### Setup

```bash
git clone https://github.com/qoidrifat/agent-status.git
cd agent-status
npm install
npm run build
```

### Available scripts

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

### Package-specific development

```bash
# Build a specific package
cd packages/api
npm run build

# Run dev mode with watch
npm run dev

# Run tests
npm test

# Type-check
npm run typecheck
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

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [Architecture](./docs/ARCHITECTURE.md) | Comprehensive system design (Clean Architecture + Hexagonal) |
| [Setup Guide](./docs/SETUP.md) | Installation and configuration |
| [Implementation Guide](./docs/IMPLEMENTATION_GUIDE.md) | Development roadmap |
| [Deployment Guide](./docs/GITHUB_DEPLOYMENT.md) | GitHub deployment instructions |
| [Contributing](./docs/CONTRIBUTING.md) | Contribution guidelines |
| [API Reference](./packages/api/README.md) | REST API with error response format |

---

## 🗺️ Roadmap

### Version 1.1 (Q3 2026)
- Predictive analytics for token usage and cost forecasting
- Advanced visualizations with custom dashboards
- Slack/Email notification integrations
- Webhook support for third-party tools

### Version 1.2 (Q4 2026)
- Multi-user support with role-based access control
- Advanced diagnostics (performance profiling, memory leak detection)
- AI-powered recommendations and smart alerting
- Natural language queries

### Version 2.0 (Q1 2027)
- Distributed monitoring across multiple instances
- Enterprise features (SSO, compliance, SLA monitoring)
- Plugin marketplace with discovery and ratings
- Cloud-optional sync with multi-device support

---

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](./docs/CONTRIBUTING.md) for details on:

- Code of Conduct
- Development process
- Submitting pull requests
- Coding standards

---

## 📄 License

MIT License — see [LICENSE](./LICENSE) file for details.

---

## 🙏 Acknowledgments

- Built for the AI coding agent community
- Powered by [Next.js](https://nextjs.org/), [Tailwind CSS](https://tailwindcss.com/), [Recharts](https://recharts.org/), and [Radix UI](https://www.radix-ui.com/)
- Inspired by the Model Context Protocol ecosystem

---

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/qoidrifat/agent-status/issues)
- **Discussions**: [GitHub Discussions](https://github.com/qoidrifat/agent-status/discussions)
- **Documentation**: [Full Documentation](./docs/)

---

**Made with ❤️ for the AI coding agent community**
