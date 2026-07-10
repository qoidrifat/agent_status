# Agents-Status

> **Local-first observability and monitoring platform for AI coding agents**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

Agents-Status is a production-ready observability platform that provides comprehensive runtime intelligence, diagnostics, telemetry, and health monitoring for AI coding agents — all running locally on your machine with zero external dependencies. It works with any agent that speaks the **Model Context Protocol (MCP)**, including Claude Code, Gemini CLI, Codex CLI, Qwen CLI, and others.

## 🌟 Features

### Core Monitoring
- **API Status Monitoring** - Track Anthropic, OpenAI, DeepSeek, OpenRouter, and custom providers
- **Model Performance** - Monitor model usage, latency, and token consumption across agents
- **Storage Analytics** - Track filesystem usage across agent directories
- **Token Analytics** - Detailed token usage tracking with cost estimation
- **Error Intelligence** - Capture, analyze, and categorize errors with root cause analysis
- **Latency Tracking** - Measure and optimize response times
- **Plugin Monitoring** - Track plugin health and performance
- **Config Auditing** - Detect configuration issues and conflicts

### Dashboard
- **Real-time Updates** - WebSocket-powered live monitoring
- **Interactive Charts** - Visualize metrics with Recharts
- **Dark Mode** - Beautiful dark theme support
- **Health Score** - Overall system health at a glance (0-100)
- **Responsive Design** - Works on desktop and mobile

### Developer Experience
- **Zero Config** - Works out of the box with sensible defaults
- **Local-First** - All data stays on your machine
- **Privacy-First** - No telemetry, tracking, or cloud dependencies
- **CLI Tools** - Powerful command-line interface
- **MCP Integration** - Model Context Protocol tools for any MCP-compatible agent (Claude Code, Gemini CLI, Codex CLI, Qwen CLI, …)

## 🚀 Quick Start

### Run locally (from source)

```bash
# Clone and install
git clone https://github.com/qoidrifat/agent-status.git
cd agent-status
npm install
npm run build

# Start the API + dashboard
npm run start
# Dashboard: http://localhost:5678  |  API: http://localhost:3001
```

### Connect to an AI coding agent (MCP)

Agents-Status exposes its metrics as an **MCP server**, so any agent that
supports the Model Context Protocol can consume them. The MCP server is the
bundled, self-contained bin — it runs from a bare checkout with no `npm install`
at the install site:

```bash
node packages/cli/dist/cli.js mcp        # run the MCP server on stdio
```

Point your agent at that command. Common setups:

**Claude Code** — this repo ships a plugin manifest (`.claude-plugin/plugin.json`)
and an MCP config (`.mcp.json`). Load it directly:

```bash
claude --plugin-dir /path/to/agent-status
```

**Gemini CLI / Codex CLI / Qwen CLI / other MCP clients** — add a server entry
to the agent's MCP config, pointing at the bundled bin:

```json
{
  "mcpServers": {
    "agent-status": {
      "command": "node",
      "args": ["/path/to/agent-status/packages/cli/dist/cli.js", "mcp"],
      "env": { "CLAUDE_STATUS_API_URL": "http://localhost:3001" }
    }
  }
}
```

The server exposes health, providers, models, tokens, storage, latency, and
error tools. Print the config any time with:

```bash
node packages/cli/dist/cli.js install        # hooks + MCP config
```

> The MCP tools read from the local API, so start it first (`npm run start:api`)
> to get live data instead of connection errors.

### Access Dashboard

```bash
# Open dashboard in browser
claude-status dashboard

# Or navigate to
http://localhost:5678
```

## 📊 Dashboard

The dashboard provides comprehensive visibility into your AI coding agent operations:

- **Overview** - Health score, active sessions, recent activity
- **Providers** - API provider status and metrics
- **Models** - Model usage and performance
- **Storage** - Filesystem usage and alerts
- **Tokens** - Token consumption and cost tracking
- **Latency** - Response time analysis
- **Errors** - Error patterns and root cause analysis
- **Plugins** - Plugin health monitoring
- **Config** - Configuration audit results
- **Logs** - System logs and events

## 🛠️ CLI Commands

### Monitoring Commands
```bash
claude-status health          # Show health status
claude-status providers       # List providers
claude-status models          # List models
claude-status storage         # Show storage usage
claude-status tokens          # Show token usage
claude-status errors          # Show recent errors
claude-status plugins         # List plugins
```

### Service Commands
```bash
claude-status start           # Start worker service
claude-status stop            # Stop worker service
claude-status restart         # Restart worker service
claude-status status          # Show service status
claude-status logs            # Show service logs
```

### Configuration Commands
```bash
claude-status config show     # Show configuration
claude-status config edit     # Edit configuration
claude-status config reset    # Reset to defaults
```

### Diagnostic Commands
```bash
claude-status diagnose        # Run diagnostics
claude-status audit           # Audit configuration
claude-status report          # Generate report
```

## 🏗️ Architecture

Agents-Status follows Clean Architecture principles with a modular, extensible design:

```
packages/
├── core/          # Domain logic and business rules
├── monitor/       # Monitoring engine
├── api/           # REST API server
├── storage/       # Data persistence (SQLite)
├── telemetry/     # Telemetry collection
├── dashboard/     # Next.js web UI
├── cli/           # Command-line interface
├── integrations/  # Agent hooks & MCP
└── plugins/       # Plugin system
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed design documentation.

## 🔌 Plugin Integration

Agents-Status integrates with MCP-compatible agents (e.g. Claude Code) via lifecycle hooks:

- **SessionStart** - Initialize monitoring for new sessions
- **UserPromptSubmit** - Track user interactions
- **PostToolUse** - Monitor tool usage
- **Stop** - Handle interruptions
- **SessionEnd** - Finalize session metrics
- **ConfigChange** - Detect configuration changes

## 🔐 Security & Privacy

- **Local-First** - All data stays on localhost
- **No External Calls** - Zero network communication (except to monitored APIs)
- **Data Masking** - API keys and tokens are masked in UI
- **Encrypted Storage** - Sensitive data encrypted at rest
- **Audit Logging** - All access logged for security

## 📈 Health Score

Agents-Status calculates an overall health score (0-100) based on:

- Provider availability and performance
- Model latency and error rates
- Storage usage and growth
- Cache performance
- Plugin health
- Error frequency

**Rating Scale:**
- 90-100: Excellent ✅
- 70-89: Good 👍
- 50-69: Warning ⚠️
- 0-49: Critical 🚨

## 🔧 Configuration

Configuration file: `~/.claude-status/config/user.json`

```json
{
  "worker": {
    "port": 5678,
    "autoStart": true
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
        "warning": 0.05,
        "critical": 0.10
      }
    }
  }
}
```

## 🧪 Development

### Prerequisites

- Node.js ≥20.0.0
- npm ≥10.0.0

### Setup

```bash
# Clone repository
git clone https://github.com/qoidrifat/agent-status.git
cd claude-status

# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Start development
npm run dev
```

### Project Structure

```
claude-status/
├── packages/          # Monorepo packages
├── scripts/           # Build and utility scripts
├── docs/              # Documentation (architecture, setup, guides)
├── public/            # Static assets
└── README.md          # This file
```

## 📚 Documentation

- [Architecture](./docs/ARCHITECTURE.md) - Comprehensive system design
- [Setup Guide](./docs/SETUP.md) - Installation and configuration
- [Implementation Guide](./docs/IMPLEMENTATION_GUIDE.md) - Development roadmap
- [Deployment](./docs/GITHUB_DEPLOYMENT.md) - GitHub deployment
- [Contributing](./docs/CONTRIBUTING.md) - Contribution guidelines
- [API Reference](./packages/api/README.md) - REST API (including error response format)

## 🗺️ Roadmap

### Version 1.1 (Q3 2026)
- Predictive analytics
- Advanced visualizations
- Slack/Email notifications
- Custom integrations API

### Version 1.2 (Q4 2026)
- Multi-user support
- Advanced diagnostics
- AI-powered recommendations
- Performance profiling

### Version 2.0 (Q1 2027)
- Distributed monitoring
- Enterprise features
- Plugin marketplace
- Cloud-optional sync

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed roadmap.

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](./docs/CONTRIBUTING.md) for details on:

- Code of Conduct
- Development process
- Submitting pull requests
- Coding standards

## 📄 License

MIT License - see [LICENSE](./LICENSE) file for details.

## 🙏 Acknowledgments

- Inspired by [claude-mem](https://github.com/thedotmack/claude-mem) architecture
- Built for the AI coding agent community
- Powered by modern web technologies

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/qoidrifat/agent-status/issues)
- **Discussions**: [GitHub Discussions](https://github.com/qoidrifat/agent-status/discussions)
- **Documentation**: [Full Documentation](./docs/)

## ⚡ Performance

- **Lightweight**: Minimal resource usage
- **Fast**: Sub-second API responses
- **Efficient**: Optimized database queries
- **Scalable**: Handles thousands of metrics

## 🎯 Use Cases

- **Development**: Monitor your AI coding agent during development
- **Debugging**: Identify performance bottlenecks
- **Cost Tracking**: Track token usage and costs
- **Health Monitoring**: Ensure system reliability
- **Analytics**: Understand usage patterns
- **Troubleshooting**: Diagnose issues quickly

---

**Made with ❤️ for the AI coding agent community**

