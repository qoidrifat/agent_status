# GitHub Deployment Guide for Claude-Status

This guide provides step-by-step instructions for deploying Claude-Status to GitHub and integrating it with Claude Code.

## Prerequisites

- Git installed and configured
- GitHub account
- Node.js ≥20.0.0
- npm or pnpm package manager

## 1. Initial Setup

### 1.1 Initialize Git Repository (if not already done)

```bash
cd D:/Workspace/claude-status
git init
```

### 1.2 Create .gitignore (already exists)

The project already includes a comprehensive `.gitignore` file that excludes:
- `node_modules/`
- `dist/` build outputs
- `.next/` Next.js cache
- `.env` files
- IDE configurations
- OS-specific files

## 2. Prepare for Deployment

### 2.1 Verify All Builds Pass

```bash
# Build all packages
npm run build

# Expected output: All packages build successfully
# ✓ @claude-status/api
# ✓ @claude-status/cli
# ✓ @claude-status/core
# ✓ @claude-status/integrations (with Claude Code hooks & MCP server)
# ✓ @claude-status/monitor
# ✓ @claude-status/plugins
# ✓ @claude-status/storage
# ✓ @claude-status/telemetry
```

### 2.2 Verify Dashboard is Running

```bash
cd packages/dashboard
npm run dev

# Dashboard should be accessible at http://localhost:5678
```

### 2.3 Verify CLI Works

```bash
claude-status --version
# Output: 1.0.0

claude-status --help
# Should display all available commands
```

## 3. Git Configuration

### 3.1 Configure Git User (if not already done)

```bash
git config user.name "Your Name"
git config user.email "your.email@example.com"
```

### 3.2 Set Default Branch to Main

```bash
git branch -M main
```

## 4. Commit Changes

### 4.1 Stage All Files

```bash
# Add all files
git add .

# Verify what will be committed
git status
```

### 4.2 Create Initial Commit

```bash
git commit -m "feat: initial commit - Claude-Status v1.0.0

- Implemented core monitoring engine
- Added Claude Code hook integration
- Added MCP server integration
- Built working dashboard on port 5678
- Implemented CLI with all commands
- All packages building successfully
- Ready for production use"
```

## 5. Create GitHub Repository

### 5.1 Via GitHub Web Interface

1. Go to https://github.com/new
2. Repository name: `claude-status`
3. Description: "Local-first observability platform for Claude Code"
4. Visibility: Public or Private (your choice)
5. **DO NOT** initialize with README, .gitignore, or license (we already have these)
6. Click "Create repository"

### 5.2 Via GitHub CLI (Alternative)

```bash
# Install GitHub CLI if not already installed
# https://cli.github.com/

gh repo create claude-status --public --source=. --remote=origin --push
```

## 6. Push to GitHub

### 6.1 Add Remote Repository

```bash
# Replace YOUR_USERNAME with your GitHub username
git remote add origin https://github.com/YOUR_USERNAME/claude-status.git

# Verify remote was added
git remote -v
```

### 6.2 Push to Main Branch

```bash
# Push to main branch
git push -u origin main

# If you encounter authentication issues, use:
# git push -u origin main --force
```

### 6.3 Verify Push Success

```bash
# Check remote status
git remote show origin

# View commit history
git log --oneline
```

## 7. Claude Code Integration

### 7.1 Install Claude-Status Globally

```bash
npm install -g .
```

### 7.2 Install Claude Code Hooks

The hook installation script is available in the integration package:

```bash
# Get the installation script
node -e "import('./packages/integrations/dist/claude-code/index.js').then(m => { const mgr = new m.ClaudeCodeHookManager(); console.log(mgr.getInstallScript()); })" > install-hooks.sh

# Make it executable
chmod +x install-hooks.sh

# Run the installation
./install-hooks.sh
```

**Manual Installation (Alternative):**

Create hook files in `~/.config/claude/hooks/`:

```bash
mkdir -p ~/.config/claude/hooks

# Session Start Hook
cat > ~/.config/claude/hooks/session-start.sh << 'EOF'
#!/bin/bash
curl -X POST "http://localhost:5678/api/v1/hooks/session-start" \
  -H "Content-Type: application/json" \
  -d "{\"timestamp\":\"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\",\"sessionId\":\"$SESSION_ID\"}" \
  --silent --output /dev/null
EOF

# Make executable
chmod +x ~/.config/claude/hooks/*.sh
```

### 7.3 Configure MCP Server

Add to your Claude Code configuration (`~/.config/claude/config.json`):

```json
{
  "mcpServers": {
    "claude-status": {
      "command": "npx",
      "args": ["-y", "claude-status", "mcp"],
      "env": {
        "CLAUDE_STATUS_API_URL": "http://localhost:5678"
      }
    }
  }
}
```

### 7.4 Start Claude-Status Services

```bash
# Start the dashboard (in background)
cd packages/dashboard
npm run dev &

# Or use the CLI
claude-status dashboard
```

## 8. Verify Integration

### 8.1 Test Hook Integration

```bash
# Start a Claude Code session and verify hooks are triggered
# Check the dashboard at http://localhost:5678
```

### 8.2 Test MCP Tools

In Claude Code, try these commands:

```
/mcp claude_status_health
/mcp claude_status_providers
/mcp claude_status_models
```

### 8.3 Test CLI Commands

```bash
claude-status health
claude-status providers
claude-status models
claude-status storage
claude-status tokens
claude-status errors
```

## 9. Continuous Deployment

### 9.1 Create GitHub Actions Workflow (Optional)

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  build:
    runs-on: ubuntu-latest
    
    strategy:
      matrix:
        node-version: [20.x, 22.x]
    
    steps:
    - uses: actions/checkout@v4
    
    - name: Use Node.js ${{ matrix.node-version }}
      uses: actions/setup-node@v4
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Build packages
      run: npm run build
    
    - name: Run tests
      run: npm test
```

### 9.2 Commit and Push Workflow

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add GitHub Actions workflow"
git push origin main
```

## 10. Troubleshooting

### 10.1 Build Errors

```bash
# Clean all build artifacts
npm run clean

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Rebuild
npm run build
```

### 10.2 Dashboard Not Starting

```bash
# Check if port 5678 is in use
netstat -ano | findstr :5678

# Kill process if needed
taskkill /PID <PID> /F

# Restart dashboard
cd packages/dashboard
npm run dev
```

### 10.3 Git Push Errors

```bash
# If you get "failed to push some refs"
git pull origin main --rebase
git push origin main

# If you need to force push (use with caution)
git push origin main --force
```

### 10.4 Hook Installation Issues

```bash
# Verify hooks directory exists
ls -la ~/.config/claude/hooks/

# Check hook permissions
chmod +x ~/.config/claude/hooks/*.sh

# Test hook manually
~/.config/claude/hooks/session-start.sh
```

## 11. Post-Deployment Checklist

- [ ] Repository created on GitHub
- [ ] All code pushed to main branch
- [ ] All packages build successfully
- [ ] Dashboard accessible at http://localhost:5678
- [ ] CLI commands working
- [ ] Claude Code hooks installed
- [ ] MCP server configured
- [ ] Integration tested and verified
- [ ] Documentation updated
- [ ] README.md reviewed

## 12. Quick Reference Commands

### Git Commands

```bash
# Check status
git status

# Stage changes
git add .

# Commit changes
git commit -m "your message"

# Push to GitHub
git push origin main

# Pull latest changes
git pull origin main

# View commit history
git log --oneline

# Create new branch
git checkout -b feature/your-feature

# Switch branches
git checkout main
```

### NPM Commands

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run tests
npm test

# Clean build artifacts
npm run clean

# Link CLI globally
npm link
```

### Claude-Status Commands

```bash
# Show version
claude-status --version

# Show help
claude-status --help

# Initialize monitoring
claude-status init

# Show health status
claude-status health

# Open dashboard
claude-status dashboard

# View logs
claude-status logs
```

## 13. Additional Resources

- **Architecture Documentation**: See `ARCHITECTURE.md`
- **Implementation Guide**: See `IMPLEMENTATION_GUIDE.md`
- **Contributing Guidelines**: See `CONTRIBUTING.md`
- **Setup Instructions**: See `SETUP.md`
- **Main README**: See `README.md`

## 14. Support

For issues or questions:

1. Check the documentation in the `docs/` directory
2. Review existing GitHub issues
3. Create a new issue with detailed information
4. Include logs and error messages

## 15. License

This project is licensed under the MIT License - see the `LICENSE` file for details.

---

**Deployment Status**: ✅ Ready for Production

**Last Updated**: 2026-06-23

**Version**: 1.0.0
