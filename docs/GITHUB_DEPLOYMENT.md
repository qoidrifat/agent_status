# GitHub Deployment Guide

This guide provides step-by-step instructions for deploying **Agent Status** to GitHub.

## Prerequisites

- Git installed and configured
- [GitHub](https://github.com) account
- Node.js ≥20.0.0
- npm ≥10.0.0

---

## Quick Deploy

```bash
# Configure your identity
git config user.name "Your Name"
git config user.email "your.email@example.com"

# Set default branch
git branch -M main

# Stage all files
git add .

# Review staged changes
git status

# Commit
git commit -m "feat: Agent Status v1.0.0

Local-first observability and monitoring platform for AI coding agents.
Supports any MCP-compatible agent (Claude Code, Gemini CLI, Codex CLI, etc.).

- API server (Express + WebSocket) on port 3001
- Dashboard (Next.js + Recharts) on port 5678
- Data collector with transcript watching, provider probing, model syncing
- MCP server with 9 tools for any MCP-compatible agent
- CLI with 15+ commands
- SQLite storage with Turso support
- Plugin system with auto-sync"

# Add remote repository (if not already configured)
git remote add origin https://github.com/qoidrifat/agent-status.git 2>/dev/null || git remote set-url origin https://github.com/qoidrifat/agent-status.git

# Push to GitHub
git push -u origin main
```

> The repository must already exist on GitHub (create it at https://github.com/new)
> with **no** initial README, .gitignore, or license (we already have all three).

---

## Troubleshooting

### Build Errors Before Push

```bash
npm run clean
rm -rf node_modules package-lock.json
npm install
npm run build
```

### Git Push Errors

```bash
# If remote has commits you don't have
git pull origin main --rebase
git push origin main

# Force push (use with caution — overwrites remote)
git push origin main --force
```

### Remote Already Exists

```bash
git remote set-url origin https://github.com/qoidrifat/agent-status.git
```

---

## Post-Deployment Checklist

- [ ] Repository created on GitHub
- [ ] All code pushed to `main` branch
- [ ] All packages build successfully with `npm run build`
- [ ] Dashboard accessible at http://localhost:5678
- [ ] API server accessible at http://localhost:3001
- [ ] MCP server ready via `node packages/cli/dist/cli.js mcp`
- [ ] Documentation updated

---

## Quick Reference

```bash
git status          # Check current state
git add .           # Stage all changes
git commit -m "msg" # Create commit
git push origin main # Push to GitHub
git log --oneline   # View commit history
```

---

**Deployment Status**: ✅ Ready
**Repository**: https://github.com/qoidrifat/agent-status
**Version**: 1.0.0
