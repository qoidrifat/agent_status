# Claude-Status

> **Local-first observability and monitoring platform for Claude Code**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

Claude-Status is a production-ready observability platform that provides comprehensive runtime intelligence, diagnostics, telemetry, and health monitoring for Claude Code - all running locally on your machine with zero external dependencies.

## 🌟 Features

### Core Monitoring
- **API Status Monitoring** - Track Anthropic, OpenAI, DeepSeek, OpenRouter, and custom providers
- **Model Performance** - Monitor Claude model usage, latency, and token consumption
- **Storage Analytics** - Track filesystem usage across Claude directories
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
- **MCP Integration** - Model Context Protocol tools for Claude Code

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

### Use as a Claude Code plugin

This repo ships a plugin manifest (`.claude-plugin/plugin.json`) and an MCP
server config (`.mcp.json`). Load it into Claude Code directly from the repo:

```bash
# Point Claude Code at this directory
claude --plugin-dir /path/to/agent-status
```

The `agent-status` MCP server (`.mcp.json` → the bundled
`packages/cli/dist/cli.js mcp`) exposes health, providers, models, tokens,
storage, latency, and error tools. The bin is self-contained — it runs from a
bare checkout with no `npm install` at the install site. Print the config any
time with:

```bash
node packages/cli/dist/cli.js install        # hooks + MCP config
node packages/cli/dist/cli.js mcp            # run the MCP server on stdio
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

The dashboard provides comprehensive visibility into Claude Code operations:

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

Claude-Status follows Clean Architecture principles with a modular, extensible design:

```
packages/
├── core/          # Domain logic and business rules
├── monitor/       # Monitoring engine
├── api/           # REST API server
├── storage/       # Data persistence (SQLite)
├── telemetry/     # Telemetry collection
├── dashboard/     # Next.js web UI
├── cli/           # Command-line interface
├── integrations/  # Claude Code hooks & MCP
└── plugins/       # Plugin system
```

See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed design documentation.

## 🔌 Plugin Integration

Claude-Status integrates with Claude Code via lifecycle hooks:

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

Claude-Status calculates an overall health score (0-100) based on:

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
├── CLAUDE.md          # Project instructions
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
- Built for the Claude Code community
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

- **Development**: Monitor Claude Code during development
- **Debugging**: Identify performance bottlenecks
- **Cost Tracking**: Track token usage and costs
- **Health Monitoring**: Ensure system reliability
- **Analytics**: Understand usage patterns
- **Troubleshooting**: Diagnose issues quickly

---

**Made with ❤️ for the Claude Code community**

