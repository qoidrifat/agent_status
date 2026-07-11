# Agent-Status Setup Guide

Complete guide for building, installing, and running Agent-Status locally.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** ≥20.0.0 ([Download](https://nodejs.org/))
- **npm** ≥10.0.0 (comes with Node.js)
- **Git** (for cloning the repository)

Verify your installation:
```bash
node --version  # Should be v20.0.0 or higher
npm --version   # Should be v10.0.0 or higher
```

## Installation Methods

### Method 1: Quick Install (Recommended for Users)

```bash
# Install globally from npm (when published)
npm install -g agent-status

# Install the plugin
agent-status install

# Start the service
agent-status start

# Open dashboard
agent-status dashboard
```

### Method 2: Development Setup (For Contributors)

#### 1. Clone the Repository

```bash
git clone https://github.com/qoidrifat/agent-status.git
cd agent-status
```

#### 2. Install Dependencies

```bash
# Install all dependencies for the monorepo
npm install
```

This will install dependencies for all packages in the workspace.

#### 3. Build All Packages

```bash
# Build all packages in the correct order
npm run build
```

This command will:
- Build `@agent-status/core`
- Build `@agent-status/storage`
- Build `@agent-status/monitor`
- Build `@agent-status/telemetry`
- Build `@agent-status/plugins`
- Build `@agent-status/api`
- Build `@agent-status/cli`
- Build `@agent-status/dashboard`
- Build `@agent-status/integrations`

#### 4. Run Tests

```bash
# Run all tests
npm test

# Run tests for a specific package
npm test --workspace=packages/core
```

#### 5. Start Development Mode

```bash
# Start all services in development mode
npm run dev
```

This will start:
- API server on `http://localhost:5678`
- Dashboard on `http://localhost:3000`
- File watchers for hot reload

## Package-Specific Setup

### Core Package (`@agent-status/core`)

```bash
cd packages/core
npm install
npm run build
npm test
```

### Storage Package (`@agent-status/storage`)

```bash
cd packages/storage
npm install
npm run build

# Initialize database
npm run migrate
```

### Monitor Package (`@agent-status/monitor`)

```bash
cd packages/monitor
npm install
npm run build
npm test
```

### API Package (`@agent-status/api`)

```bash
cd packages/api
npm install
npm run build

# Start API server
npm start
# Server will run on http://localhost:5678
```

### Dashboard Package (`@agent-status/dashboard`)

```bash
cd packages/dashboard
npm install
npm run build

# Start development server
npm run dev
# Dashboard will run on http://localhost:3000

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

### Telemetry Package (`@agent-status/telemetry`)

```bash
cd packages/telemetry
npm install
npm run build
npm test
```

### Plugins Package (`@agent-status/plugins`)

```bash
cd packages/plugins
npm install
npm run build
npm test
```

### Integrations Package (`@agent-status/integrations`)

```bash
cd packages/integrations
npm install
npm run build
```

## Configuration

### 1. Create Configuration Directory

```bash
# Linux/macOS
mkdir -p ~/.agent-status/config
mkdir -p ~/.agent-status/data
mkdir -p ~/.agent-status/logs

# Windows
mkdir %USERPROFILE%\.agent-status\config
mkdir %USERPROFILE%\.agent-status\data
mkdir %USERPROFILE%\.agent-status\logs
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
    "path": "~/.agent-status/data",
    "retentionDays": 30,
    "maxDatabaseSize": 1073741824
  },
  "dashboard": {
    "port": 3000,
    "autoOpen": true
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
      },
      "latency": {
        "warning": 5000,
        "critical": 10000
      }
    }
  }
}
```

## Running the Application

### Development Mode

```bash
# Start all services in development mode
npm run dev
```

This starts:
- API server with hot reload
- Dashboard with hot reload
- File watchers for all packages

### Production Mode

```bash
# Build all packages
npm run build

# Start API server
npm run start:api

# Start dashboard (in another terminal)
npm run start:dashboard
```

### Using the CLI

```bash
# Show health status
agent-status health

# Start worker service
agent-status start

# Open dashboard
agent-status dashboard

# Show logs
agent-status logs

# Run diagnostics
agent-status diagnose
```

## Database Setup

### Initialize Database

```bash
cd packages/storage
npm run migrate
```

This creates the SQLite database at `~/.agent-status/data/agent-status.db`

### Database Schema

The database includes tables for:
- Providers
- Models
- Sessions
- Requests
- Errors
- Metrics
- Tokens
- Storage
- Plugins
- Config

## Integration with Claude Code

### 1. Install Hooks

```bash
# Copy hooks to Claude Code directory
agent-status install

# Or manually
cp -r hooks/* ~/.claude/hooks/
```

### 2. Configure MCP Server

Add to Claude Code's MCP configuration:

```json
{
  "mcpServers": {
    "agent-status": {
      "command": "node",
      "args": [
        "/path/to/agent-status/packages/integrations/dist/mcp/index.js"
      ]
    }
  }
}
```

### 3. Restart Claude Code

Restart Claude Code to load the hooks and MCP server.

## Troubleshooting

### Port Already in Use

If port 5678 or 3000 is already in use:

```bash
# Change ports in config
agent-status config edit

# Or use environment variables
PORT=5679 npm run start:api
NEXT_PUBLIC_API_PORT=5679 npm run start:dashboard
```

### Database Locked

If you get "database is locked" errors:

```bash
# Stop all services
agent-status stop

# Remove lock file
rm ~/.agent-status/data/agent-status.db-journal

# Restart
agent-status start
```

### Build Errors

If you encounter build errors:

```bash
# Clean all build artifacts
npm run clean

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Rebuild
npm run build
```

### Permission Errors

If you get permission errors:

```bash
# Linux/macOS - fix permissions
chmod -R 755 ~/.agent-status

# Windows - run as administrator
```

## Development Workflow

### 1. Make Changes

Edit files in the appropriate package:
```bash
cd packages/core
# Edit files...
```

### 2. Build Package

```bash
npm run build
```

### 3. Test Changes

```bash
npm test
```

### 4. Run Locally

```bash
# From root directory
npm run dev
```

### 5. Create Pull Request

```bash
git checkout -b feature/my-feature
git add .
git commit -m "Add my feature"
git push origin feature/my-feature
```

## Environment Variables

### API Server

```bash
PORT=5678                    # API server port
NODE_ENV=development         # Environment (development/production)
LOG_LEVEL=info              # Log level (debug/info/warn/error)
DATABASE_PATH=~/.agent-status/data/agent-status.db
```

### Dashboard

```bash
NEXT_PUBLIC_API_URL=http://localhost:5678  # API server URL
NEXT_PUBLIC_WS_URL=ws://localhost:5678     # WebSocket URL
PORT=3000                                   # Dashboard port
```

## Scripts Reference

### Root Package Scripts

```bash
npm run build          # Build all packages
npm run dev           # Start development mode
npm run test          # Run all tests
npm run clean         # Clean build artifacts
npm run lint          # Lint all packages
npm run format        # Format code with Prettier
```

### Package-Specific Scripts

Each package has:
```bash
npm run build         # Build the package
npm run dev          # Development mode with watch
npm test             # Run tests
npm run lint         # Lint code
```

## Production Deployment

### 1. Build for Production

```bash
npm run build
```

### 2. Set Environment Variables

```bash
export NODE_ENV=production
export PORT=5678
export DATABASE_PATH=/var/lib/agent-status/data/agent-status.db
```

### 3. Start Services

```bash
# Using PM2 (recommended)
pm2 start packages/api/dist/index.js --name agent-status-api
pm2 start packages/dashboard/.next/standalone/server.js --name agent-status-dashboard

# Or using systemd
sudo systemctl start agent-status
```

### 4. Configure Reverse Proxy (Optional)

Example Nginx configuration:

```nginx
server {
    listen 80;
    server_name agent-status.local;

    location /api {
        proxy_pass http://localhost:5678;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Next Steps

After setup:

1. **Explore the Dashboard**: Open http://localhost:3000
2. **Run Diagnostics**: `agent-status diagnose`
3. **Check Health**: `agent-status health`
4. **View Logs**: `agent-status logs`
5. **Read Documentation**: Check [ARCHITECTURE.md](./ARCHITECTURE.md)

## Getting Help

- **Documentation**: [Full Documentation](./docs/)
- **Issues**: [GitHub Issues](https://github.com/qoidrifat/agent-status/issues)
- **Discussions**: [GitHub Discussions](https://github.com/qoidrifat/agent-status/discussions)

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md) for development guidelines.

---

**Happy Monitoring! 🚀**