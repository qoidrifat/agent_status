# Claude-Status: Production-Ready Observability Platform for Claude Code

**Version:** 1.0.0  
**Status:** Design Phase  
**Architecture Type:** Clean Architecture + Hexagonal + DDD  
**Target:** Claude Code IDE Plugin

---

## Executive Summary

**Claude-Status** is a local-first, production-ready observability and monitoring platform for Claude Code. It provides comprehensive runtime intelligence, diagnostics, telemetry, and health monitoring without any external dependencies or cloud services.

### Core Principles

1. **Local-First**: All data stays on localhost, zero external communication
2. **Privacy-First**: No telemetry, tracking, or cloud dependencies
3. **Production-Ready**: Enterprise-grade reliability and performance
4. **Extensible**: Plugin-based architecture for future enhancements
5. **Observable**: Deep visibility into Claude Code operations
6. **Zero-Config**: Works out of the box with sensible defaults

---

## Table of Contents

1. [System Architecture](#1-system-architecture)
2. [Component Design](#2-component-design)
3. [Database Schema](#3-database-schema)
4. [API Specification](#4-api-specification)
5. [Plugin Integration](#5-plugin-integration)
6. [Security Model](#6-security-model)
7. [Installation Architecture](#7-installation-architecture)
8. [Dashboard Design](#8-dashboard-design)
9. [Implementation Phases](#9-implementation-phases)
10. [Technology Stack](#10-technology-stack)
11. [Deployment Strategy](#11-deployment-strategy)
12. [Future Roadmap](#12-future-roadmap)

---

## 1. System Architecture

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Claude Code IDE                           │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Claude-Status Plugin Hooks                   │  │
│  │  • SessionStart    • UserPromptSubmit  • PostToolUse     │  │
│  │  • Stop            • SessionEnd        • ConfigChange    │  │
│  └────────────────────┬─────────────────────────────────────┘  │
└────────────────────────┼────────────────────────────────────────┘
                         │ Hook Events
                         ↓
┌─────────────────────────────────────────────────────────────────┐
│                   Claude-Status Core System                      │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Event Collector                       │   │
│  │  • Hook Event Processor  • Event Queue  • Deduplication │   │
│  └──────────────────────┬──────────────────────────────────┘   │
│                         ↓                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                  Monitoring Engine                       │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │   │
│  │  │   Provider   │  │    Model     │  │   Storage    │  │   │
│  │  │   Monitor    │  │   Monitor    │  │   Monitor    │  │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │   │
│  │  │    Token     │  │   Latency    │  │    Error     │  │   │
│  │  │   Analytics  │  │   Tracker    │  │   Tracker    │  │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │   │
│  │  │   Plugin     │  │    Config    │  │    Cost      │  │   │
│  │  │   Monitor    │  │   Auditor    │  │   Tracker    │  │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │   │
│  └──────────────────────┬──────────────────────────────────┘   │
│                         ↓                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                  Health Score Engine                     │   │
│  │  • Aggregator  • Scorer  • Alerting  • Recommendations  │   │
│  └──────────────────────┬──────────────────────────────────┘   │
│                         ↓                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   Storage Layer                          │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │   │
│  │  │   SQLite     │  │   Time-Series│  │    Cache     │  │   │
│  │  │   Database   │  │   Metrics    │  │   Manager    │  │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘  │   │
│  └──────────────────────┬──────────────────────────────────┘   │
│                         ↓                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    API Server                            │   │
│  │  • REST API (localhost:5678)  • WebSocket  • SSE        │   │
│  └──────────────────────┬──────────────────────────────────┘   │
└─────────────────────────┼────────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          ↓               ↓               ↓
    ┌──────────┐    ┌──────────┐    ┌──────────┐
    │Dashboard │    │   CLI    │    │  MCP     │
    │  Web UI  │    │  Tools   │    │  Tools   │
    │ (Next.js)│    │          │    │          │
    └──────────┘    └──────────┘    └──────────┘
```

### 1.2 Architectural Patterns

#### Clean Architecture Layers

```
┌─────────────────────────────────────────────────────────┐
│                    Presentation Layer                    │
│  • Dashboard UI  • CLI  • API Controllers  • MCP Tools  │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│                   Application Layer                      │
│  • Use Cases  • Services  • DTOs  • Validators          │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│                     Domain Layer                         │
│  • Entities  • Value Objects  • Domain Services         │
│  • Business Rules  • Domain Events                      │
└────────────────────────┬────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│                  Infrastructure Layer                    │
│  • Database  • File System  • HTTP Client  • Logger     │
└─────────────────────────────────────────────────────────┘
```

### 1.3 Module Structure

```
packages/
├── core/                      # Core domain logic
│   ├── domain/               # Domain entities & value objects
│   ├── application/          # Use cases & services
│   └── infrastructure/       # Technical implementations
├── monitor/                   # Monitoring engine
│   ├── providers/            # Provider monitoring
│   ├── models/               # Model monitoring
│   ├── storage/              # Storage monitoring
│   ├── tokens/               # Token analytics
│   ├── latency/              # Latency tracking
│   ├── errors/               # Error tracking
│   ├── plugins/              # Plugin monitoring
│   └── config/               # Config auditing
├── api/                       # REST API server
│   ├── routes/               # API routes
│   ├── controllers/          # Request handlers
│   ├── middleware/           # API middleware
│   └── validators/           # Request validation
├── storage/                   # Data persistence
│   ├── sqlite/               # SQLite implementation
│   ├── migrations/           # Database migrations
│   ├── repositories/         # Data access layer
│   └── cache/                # Caching layer
├── telemetry/                 # Telemetry collection
│   ├── collectors/           # Data collectors
│   ├── aggregators/          # Data aggregation
│   └── exporters/            # Data export
├── dashboard/                 # Web UI
│   ├── app/                  # Next.js app
│   ├── components/           # React components
│   ├── hooks/                # React hooks
│   └── lib/                  # Utilities
├── cli/                       # CLI tools
│   ├── commands/             # CLI commands
│   └── utils/                # CLI utilities
├── integrations/              # External integrations
│   ├── claude-code/          # Claude Code hooks
│   └── mcp/                  # MCP server
└── plugins/                   # Plugin system
    ├── core/                 # Plugin core
    ├── registry/             # Plugin registry
    └── examples/             # Example plugins
```

---

## 9. Implementation Phases

### Phase 1: Core Monitoring (Weeks 1-3)

**Goal:** Establish foundation with basic monitoring capabilities

#### Week 1: Foundation
- [ ] Project setup and structure
- [ ] Database schema implementation
- [ ] Migration system
- [ ] Core domain entities
- [ ] Repository pattern implementation

#### Week 2: Monitoring Engine
- [ ] Provider monitor implementation
- [ ] Model monitor implementation
- [ ] Storage monitor implementation
- [ ] Event collector implementation
- [ ] Basic metrics collection

#### Week 3: API & Storage
- [ ] REST API server setup
- [ ] Health endpoints
- [ ] Provider endpoints
- [ ] Model endpoints
- [ ] SQLite integration
- [ ] Cache manager

**Deliverables:**
- Working monitoring engine
- REST API with core endpoints
- SQLite database with migrations
- Basic CLI commands

**Success Criteria:**
- Can monitor 3+ providers
- Can track model usage
- Can measure storage usage
- API responds to health checks
- Database stores metrics correctly

---

### Phase 2: Dashboard (Weeks 4-6)

**Goal:** Build web-based dashboard for visualization

#### Week 4: Dashboard Foundation
- [ ] Next.js project setup
- [ ] UI component library (shadcn/ui)
- [ ] Layout and navigation
- [ ] API client implementation
- [ ] WebSocket integration

#### Week 5: Core Pages
- [ ] Overview page
- [ ] Providers page
- [ ] Models page
- [ ] Storage page
- [ ] Real-time updates

#### Week 6: Charts & Visualization
- [ ] Token usage charts
- [ ] Latency charts
- [ ] Error charts
- [ ] Health score visualization
- [ ] Dark mode support

**Deliverables:**
- Fully functional dashboard
- Real-time data updates
- Interactive charts
- Responsive design
- Dark mode

**Success Criteria:**
- Dashboard loads in <2 seconds
- Real-time updates work
- All charts render correctly
- Mobile responsive
- Dark mode functional

---

### Phase 3: Analytics (Weeks 7-9)

**Goal:** Advanced analytics and intelligence features

#### Week 7: Token Analytics
- [ ] Token usage tracking
- [ ] Cost calculation
- [ ] Usage trends
- [ ] Token reports
- [ ] Budget alerts

#### Week 8: Error Intelligence
- [ ] Error capture system
- [ ] Error pattern detection
- [ ] Root cause analysis
- [ ] Error grouping
- [ ] Recommendations engine

#### Week 9: Latency & Performance
- [ ] Latency tracking
- [ ] Performance metrics
- [ ] Bottleneck detection
- [ ] Performance reports
- [ ] Optimization suggestions

**Deliverables:**
- Token analytics system
- Error intelligence engine
- Performance monitoring
- Automated reports
- Alert system

**Success Criteria:**
- Accurate token tracking
- Error patterns detected
- Latency measured correctly
- Reports generated automatically
- Alerts trigger appropriately

---

### Phase 4: Plugin Ecosystem (Weeks 10-12)

**Goal:** Build extensible plugin system

#### Week 10: Plugin Core
- [ ] Plugin architecture
- [ ] Plugin registry
- [ ] Plugin loader
- [ ] Plugin API
- [ ] Plugin lifecycle management

#### Week 11: Hook System
- [ ] Hook installation
- [ ] Hook scripts
- [ ] Event processing
- [ ] Hook testing
- [ ] Hook documentation

#### Week 12: MCP Integration
- [ ] MCP server implementation
- [ ] MCP tools
- [ ] Tool registration
- [ ] Tool testing
- [ ] MCP documentation

**Deliverables:**
- Plugin system
- Hook integration
- MCP server
- Example plugins
- Plugin documentation

**Success Criteria:**
- Plugins load correctly
- Hooks capture events
- MCP tools work in Claude Code
- Plugin API documented
- Example plugins functional

---

### Phase 5: Advanced Diagnostics (Weeks 13-15)

**Goal:** Advanced diagnostics and health monitoring

#### Week 13: Health Score Engine
- [ ] Health score calculation
- [ ] Component scoring
- [ ] Score aggregation
- [ ] Health trends
- [ ] Health recommendations

#### Week 14: Config Auditor
- [ ] Config parsing
- [ ] Issue detection
- [ ] Validation rules
- [ ] Audit reports
- [ ] Fix suggestions

#### Week 15: Advanced Features
- [ ] Plugin monitoring
- [ ] Dependency graph
- [ ] System diagnostics
- [ ] Performance profiling
- [ ] Export/import functionality

**Deliverables:**
- Health score engine
- Config auditor
- Plugin monitoring
- System diagnostics
- Export/import tools

**Success Criteria:**
- Health score accurate
- Config issues detected
- Plugin health tracked
- Diagnostics comprehensive
- Export/import works

---

## 10. Technology Stack

### 10.1 Core Technologies

#### Runtime & Language
```yaml
Node.js: ">=20.0.0"
TypeScript: "^5.3.0"
Package Manager: npm or pnpm
```

#### Database
```yaml
SQLite: better-sqlite3
Migrations: Custom migration system
Query Builder: Knex.js (optional)
```

#### API Server
```yaml
Framework: Express.js or Fastify
WebSocket: ws
Validation: Zod
OpenAPI: swagger-jsdoc
```

#### Dashboard
```yaml
Framework: Next.js 14 (App Router)
UI Library: React 18
Styling: Tailwind CSS
Components: shadcn/ui
Charts: Recharts
State: Zustand
```

#### CLI
```yaml
Framework: Commander.js
Prompts: Inquirer.js
Formatting: Chalk
Tables: cli-table3
```

### 10.2 Development Tools

```yaml
Build Tool: tsup or esbuild
Testing: Vitest
E2E Testing: Playwright
Linting: ESLint
Formatting: Prettier
Type Checking: TypeScript
Git Hooks: Husky
Commit Linting: commitlint
```

### 10.3 Dependencies

#### Core Dependencies
```json
{
  "dependencies": {
    "better-sqlite3": "^9.2.0",
    "express": "^4.18.0",
    "ws": "^8.16.0",
    "zod": "^3.22.0",
    "commander": "^11.1.0",
    "chalk": "^5.3.0",
    "date-fns": "^3.0.0",
    "node-cron": "^3.0.3"
  }
}
```

#### Dashboard Dependencies
```json
{
  "dependencies": {
    "next": "^14.1.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "tailwindcss": "^3.4.0",
    "recharts": "^2.10.0",
    "zustand": "^4.5.0",
    "@radix-ui/react-*": "latest"
  }
}
```

#### Development Dependencies
```json
{
  "devDependencies": {
    "typescript": "^5.3.0",
    "vitest": "^1.2.0",
    "playwright": "^1.41.0",
    "eslint": "^8.56.0",
    "prettier": "^3.2.0",
    "tsup": "^8.0.0",
    "husky": "^9.0.0"
  }
}
```

### 10.4 Architecture Decisions

#### Why SQLite?
- **Local-first**: No server required
- **Zero-config**: Works out of the box
- **Performance**: Fast for local operations
- **Reliability**: ACID compliant
- **Portability**: Single file database

#### Why Next.js?
- **Modern**: App Router with React Server Components
- **Performance**: Built-in optimizations
- **Developer Experience**: Hot reload, TypeScript support
- **Ecosystem**: Large community and plugins
- **Production-ready**: Battle-tested at scale

#### Why Express/Fastify?
- **Simplicity**: Easy to understand and maintain
- **Flexibility**: Middleware-based architecture
- **Performance**: Fast and lightweight
- **Ecosystem**: Vast plugin ecosystem
- **Stability**: Mature and well-tested

#### Why TypeScript?
- **Type Safety**: Catch errors at compile time
- **Developer Experience**: Better IDE support
- **Maintainability**: Self-documenting code
- **Refactoring**: Safe and confident refactoring
- **Ecosystem**: First-class support in modern tools

---

## 11. Deployment Strategy

### 11.1 Package Distribution

#### NPM Package Structure
```
claude-status/
├── bin/
│   ├── claude-status.js       # CLI entry point
│   └── worker.js              # Worker service
├── dist/
│   ├── core/                  # Compiled core
│   ├── api/                   # Compiled API
│   ├── monitor/               # Compiled monitors
│   └── storage/               # Compiled storage
├── hooks/
│   ├── pre-hook.sh
│   ├── session-start.sh
│   ├── user-prompt-submit.sh
│   ├── post-tool-use.sh
│   ├── stop.sh
│   └── session-end.sh
├── dashboard/
│   └── (Next.js build output)
├── package.json
└── README.md
```

#### package.json
```json
{
  "name": "claude-status",
  "version": "1.0.0",
  "description": "Local observability and monitoring for Claude Code",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "bin": {
    "claude-status": "bin/claude-status.js"
  },
  "scripts": {
    "build": "tsup",
    "build:dashboard": "cd packages/dashboard && npm run build",
    "test": "vitest",
    "lint": "eslint .",
    "format": "prettier --write .",
    "prepublishOnly": "npm run build && npm run build:dashboard"
  },
  "keywords": [
    "claude",
    "claude-code",
    "monitoring",
    "observability",
    "diagnostics",
    "telemetry"
  ],
  "engines": {
    "node": ">=20.0.0"
  },
  "os": ["darwin", "linux", "win32"],
  "files": [
    "dist",
    "bin",
    "hooks",
    "dashboard",
    "README.md",
    "LICENSE"
  ]
}
```

### 11.2 Installation Methods

#### Method 1: NPM Global Install
```bash
npm install -g claude-status
claude-status install
```

#### Method 2: NPX (No Install)
```bash
npx claude-status install
```

#### Method 3: Claude Code Plugin Marketplace
```bash
# In Claude Code
/plugin marketplace add claude-status
/plugin install claude-status
```

### 11.3 Update Strategy

#### Automatic Updates
```typescript
class UpdateChecker {
  async checkForUpdates(): Promise<UpdateInfo | null> {
    const currentVersion = this.getCurrentVersion();
    const latestVersion = await this.getLatestVersion();
    
    if (semver.gt(latestVersion, currentVersion)) {
      return {
        current: currentVersion,
        latest: latestVersion,
        releaseNotes: await this.getReleaseNotes(latestVersion),
      };
    }
    
    return null;
  }
  
  async update(): Promise<void> {
    console.log('🔄 Updating Claude-Status...');
    
    // Stop worker
    await this.stopWorker();
    
    // Run npm update
    await exec('npm update -g claude-status');
    
    // Restart worker
    await this.startWorker();
    
    console.log('✅ Update complete!');
  }
}
```

#### CLI Update Command
```bash
claude-status update
```

### 11.4 Rollback Strategy

```typescript
class RollbackManager {
  async rollback(version: string): Promise<void> {
    console.log(`🔄 Rolling back to version ${version}...`);
    
    // Stop worker
    await this.stopWorker();
    
    // Install specific version
    await exec(`npm install -g claude-status@${version}`);
    
    // Restart worker
    await this.startWorker();
    
    console.log('✅ Rollback complete!');
  }
}
```

### 11.5 Multi-Platform Support

#### Windows
```powershell
# PowerShell installation
npm install -g claude-status
claude-status install

# Worker runs as background process
# Hooks use PowerShell scripts
```

#### macOS
```bash
# Bash installation
npm install -g claude-status
claude-status install

# Worker runs as LaunchAgent (optional)
# Hooks use bash scripts
```

#### Linux
```bash
# Bash installation
npm install -g claude-status
claude-status install

# Worker runs as systemd service (optional)
# Hooks use bash scripts
```

### 11.6 Configuration Management

#### Default Configuration
```json
{
  "worker": {
    "port": 5678,
    "host": "localhost",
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
    "path": "~/.claude-status/data",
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
  },
  "dashboard": {
    "enabled": true,
    "port": 5678
  }
}
```

#### User Configuration Override
```bash
# Edit user config
claude-status config edit

# View current config
claude-status config show

# Reset to defaults
claude-status config reset
```

---

## 12. Future Roadmap

### Version 1.1 (Q3 2026)

#### Enhanced Analytics
- [ ] Predictive analytics for token usage
- [ ] Cost forecasting
- [ ] Usage pattern detection
- [ ] Anomaly detection
- [ ] Trend analysis

#### Advanced Visualizations
- [ ] 3D visualizations
- [ ] Interactive graphs
- [ ] Custom dashboards
- [ ] Widget marketplace
- [ ] Export to PDF/PNG

#### Integration Enhancements
- [ ] Slack notifications
- [ ] Email alerts
- [ ] Webhook support
- [ ] Custom integrations API
- [ ] Third-party tool integrations

### Version 1.2 (Q4 2026)

#### Multi-User Support
- [ ] User management
- [ ] Role-based access control
- [ ] Team dashboards
- [ ] Shared configurations
- [ ] Collaborative features

#### Advanced Diagnostics
- [ ] Performance profiling
- [ ] Memory leak detection
- [ ] CPU usage tracking
- [ ] Network analysis
- [ ] Dependency analysis

#### AI-Powered Features
- [ ] Intelligent recommendations
- [ ] Auto-optimization
- [ ] Predictive maintenance
- [ ] Smart alerting
- [ ] Natural language queries

### Version 2.0 (Q1 2027)

#### Distributed Monitoring
- [ ] Multi-instance support
- [ ] Centralized dashboard
- [ ] Cross-instance analytics
- [ ] Distributed tracing
- [ ] Global health view

#### Enterprise Features
- [ ] SSO integration
- [ ] Audit logging
- [ ] Compliance reporting
- [ ] SLA monitoring
- [ ] Custom branding

#### Plugin Marketplace
- [ ] Public plugin registry
- [ ] Plugin discovery
- [ ] Plugin ratings/reviews
- [ ] Plugin monetization
- [ ] Plugin templates

### Long-Term Vision (2027+)

#### Cloud-Optional Features
- [ ] Optional cloud sync
- [ ] Cloud backup
- [ ] Cloud analytics
- [ ] Multi-device sync
- [ ] Cloud collaboration

#### Advanced AI Integration
- [ ] AI-powered diagnostics
- [ ] Automated issue resolution
- [ ] Intelligent optimization
- [ ] Predictive scaling
- [ ] Self-healing systems

#### Ecosystem Expansion
- [ ] IDE integrations (VS Code, JetBrains)
- [ ] CI/CD integrations
- [ ] DevOps tool integrations
- [ ] Monitoring tool integrations
- [ ] APM integrations

---

## Appendix A: System Design Diagrams

### A.1 Component Interaction Diagram

```
┌─────────────┐
│ Claude Code │
└──────┬──────┘
       │ Hook Events
       ↓
┌─────────────────┐
│ Event Collector │
└──────┬──────────┘
       │ Processed Events
       ↓
┌─────────────────┐     ┌──────────────┐
│ Monitoring      │────→│ Storage      │
│ Engine          │     │ Layer        │
└──────┬──────────┘     └──────────────┘
       │ Metrics
       ↓
┌─────────────────┐
│ Health Score    │
│ Engine          │
└──────┬──────────┘
       │ Health Data
       ↓
┌─────────────────┐     ┌──────────────┐
│ API Server      │────→│ Dashboard    │
└─────────────────┘     └──────────────┘
```

### A.2 Data Flow Diagram

```
Session Start
     ↓
Hook Triggered
     ↓
Event Collected
     ↓
Event Queued
     ↓
Event Processed
     ↓
Metrics Calculated
     ↓
Data Stored
     ↓
Health Score Updated
     ↓
Dashboard Updated
     ↓
User Notified (if alert)
```

### A.3 Database Entity Relationship Diagram

```
┌──────────────┐       ┌──────────────┐
│  Providers   │       │   Models     │
└──────┬───────┘       └──────┬───────┘
       │                      │
       │ 1:N                  │ 1:N
       ↓                      ↓
┌──────────────┐       ┌──────────────┐
│Provider      │       │Model         │
│Metrics       │       │Usage         │
└──────────────┘       └──────┬───────┘
                              │
                              │ N:1
                              ↓
                       ┌──────────────┐
                       │  Sessions    │
                       └──────┬───────┘
                              │
                              │ 1:N
                              ↓
                       ┌──────────────┐
                       │   Errors     │
                       └──────────────┘
```

---

## Appendix B: CLI Commands Reference

### Installation Commands
```bash
claude-status install              # Install plugin
claude-status uninstall            # Uninstall plugin
claude-status update               # Update to latest version
claude-status version              # Show version
```

### Monitoring Commands
```bash
claude-status health               # Show health status
claude-status providers            # List providers
claude-status models               # List models
claude-status storage              # Show storage usage
claude-status tokens               # Show token usage
claude-status errors               # Show recent errors
claude-status plugins              # List plugins
```

### Service Commands
```bash
claude-status start                # Start worker service
claude-status stop                 # Stop worker service
claude-status restart              # Restart worker service
claude-status status               # Show service status
claude-status logs                 # Show service logs
```

### Configuration Commands
```bash
claude-status config show          # Show configuration
claude-status config edit          # Edit configuration
claude-status config reset         # Reset to defaults
claude-status config validate      # Validate configuration
```

### Dashboard Commands
```bash
claude-status dashboard            # Open dashboard in browser
claude-status dashboard --port 8080 # Open on custom port
```

### Diagnostic Commands
```bash
claude-status diagnose             # Run diagnostics
claude-status audit                # Audit configuration
claude-status report               # Generate report
claude-status export               # Export data
```

---

## Appendix C: API Endpoints Reference

### Health Endpoints
```
GET    /api/v1/health
GET    /api/v1/health/history
GET    /api/v1/health/score
```

### Provider Endpoints
```
GET    /api/v1/providers
GET    /api/v1/providers/:id
GET    /api/v1/providers/:id/metrics
GET    /api/v1/providers/:id/health
POST   /api/v1/providers/:id/check
```

### Model Endpoints
```
GET    /api/v1/models
GET    /api/v1/models/:id
GET    /api/v1/models/:id/metrics
GET    /api/v1/models/:id/usage
```

### Storage Endpoints
```
GET    /api/v1/storage
GET    /api/v1/storage/scan
GET    /api/v1/storage/alerts
```

### Token Endpoints
```
GET    /api/v1/tokens/analytics
GET    /api/v1/tokens/report
GET    /api/v1/tokens/trends
```

### Error Endpoints
```
GET    /api/v1/errors
GET    /api/v1/errors/:id
GET    /api/v1/errors/:id/analysis
GET    /api/v1/errors/patterns
```

### Plugin Endpoints
```
GET    /api/v1/plugins
GET    /api/v1/plugins/:id
GET    /api/v1/plugins/:id/events
GET    /api/v1/plugins/:id/health
```

### Config Endpoints
```
GET    /api/v1/config/audit
GET    /api/v1/config/issues
POST   /api/v1/config/validate
```

### Session Endpoints
```
GET    /api/v1/sessions
GET    /api/v1/sessions/:id
GET    /api/v1/sessions/:id/metrics
```

### Metrics Endpoints
```
GET    /api/v1/metrics/timeseries
GET    /api/v1/metrics/summary
```

---

## Appendix D: MCP Tools Reference

### claude_status_health
```typescript
{
  name: 'claude_status_health',
  description: 'Get current Claude Code health status',
  inputSchema: {
    type: 'object',
    properties: {},
  },
}
```

### claude_status_providers
```typescript
{
  name: 'claude_status_providers',
  description: 'Get provider status and metrics',
  inputSchema: {
    type: 'object',
    properties: {
      provider: { type: 'string', optional: true },
    },
  },
}
```

### claude_status_errors
```typescript
{
  name: 'claude_status_errors',
  description: 'Get recent errors and analysis',
  inputSchema: {
    type: 'object',
    properties: {
      limit: { type: 'number', default: 10 },
      type: { type: 'string', optional: true },
    },
  },
}
```

### claude_status_storage
```typescript
{
  name: 'claude_status_storage',
  description: 'Get storage usage and alerts',
  inputSchema: {
    type: 'object',
    properties: {},
  },
}
```

### claude_status_tokens
```typescript
{
  name: 'claude_status_tokens',
  description: 'Get token usage analytics',
  inputSchema: {
    type: 'object',
    properties: {
      period: { type: 'string', enum: ['daily', 'weekly', 'monthly'] },
    },
  },
}
```

---

## Conclusion

This architecture document provides a comprehensive blueprint for building **Claude-Status**, a production-ready observability platform for Claude Code. The design emphasizes:

1. **Local-First Architecture**: All data stays on localhost
2. **Clean Architecture**: Maintainable and testable codebase
3. **Extensibility**: Plugin-based system for future enhancements
4. **Production-Ready**: Enterprise-grade reliability and performance
5. **Developer Experience**: Easy installation and intuitive interface

The phased implementation approach ensures steady progress with clear milestones and deliverables. Each phase builds upon the previous one, creating a robust and feature-rich monitoring solution.

**Next Steps:**
1. Review and approve architecture
2. Set up development environment
3. Begin Phase 1 implementation
4. Establish CI/CD pipeline
5. Create initial documentation

---

**Document Version:** 1.0.0  
**Last Updated:** 2026-06-23  
**Status:** Ready for Implementation