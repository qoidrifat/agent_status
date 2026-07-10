# Project

claude-status

# Goal

Build a local-first Claude Code observability plugin.

# Stack

- TypeScript
- Node.js
- SQLite
- React
- Next.js
- Tailwind

# Requirements

- Inspired by claude-mem
- Localhost only
- No telemetry
- Plugin installable into Claude Code

# Repository Analysis Rules

## Source-of-Truth Policy

When asked to:

- Analyze the entire repository recursively
- Audit the entire repository
- Review all project files
- Perform a full codebase analysis
- Refactor the entire application
- Synchronize all modules
- Generate architecture documentation

DO NOT analyze every file in the repository.

The repository may contain generated assets, package caches, build outputs, dependencies, logs, and temporary artifacts that do not represent the actual application source code.

Always prioritize application source code and project-owned files.

---

# Include Targets

Analyze the following directories when present:

```text
src/
app/
pages/
components/
features/
modules/
lib/
utils/
hooks/
contexts/

backend/
server/
api/
routes/
controllers/
services/
repositories/
database/
migrations/
seeders/

dashboard/
frontend/
client/

websocket/
socket/

config/
scripts/

tests/
Include File Types
.ts
.tsx
.js
.jsx
.mjs
.cjs
.php
.py
.go
.rs
.java
.kt
.cs
.sql
.prisma
json
yaml
yml
toml
env.example
Exclude Targets

Never recursively analyze the following directories unless explicitly requested.

node_modules/
dist/
build/
.next/
.nuxt/
output/
coverage/
logs/
log/
cache/
tmp/
temp/

vendor/

storage/logs/

public/build/

generated/
generated-files/

storybook-static/

.nx/

.turbo/

.parcel-cache/

.vscode/

.idea/

.git/

.github/cache/

artifacts/

release/

target/

bin/

obj/
Generated File Policy

Treat the following as generated files.

Do not spend analysis budget on them.

*.min.js
*.bundle.js
*.map
*.generated.*
*.g.dart
*.pb.*
*.designer.*
*.snap
*.lock

Only inspect generated files if:

They are directly related to an error.
The user explicitly requests analysis.
The generated output is causing runtime issues.
Large Repository Policy

If repository size exceeds:

10,000 files
500 MB

Perform a repository discovery phase first.

Generate:

Architecture Overview
Important Directories
Source Code Inventory
Dependency Inventory

Then focus only on application-owned source code.

Never waste context window analyzing dependency trees.

Audit Workflow

When performing repository-wide audits:

Step 1:
Identify project structure.

Step 2:
Ignore excluded directories.

Step 3:
Map application architecture.

Step 4:
Analyze frontend.

Step 5:
Analyze backend.

Step 6:
Analyze API layer.

Step 7:
Analyze database layer.

Step 8:
Analyze websocket/event systems.

Step 9:
Analyze routing.

Step 10:
Generate findings.

Step 11:
Propose improvements.

Step 12:
Implement approved changes.

Performance Optimization Rule

Always minimize unnecessary file reads.

Prefer:

architecture discovery
dependency graph analysis
targeted file inspection

Over:

brute-force recursive scanning

The goal is to maximize reasoning quality while minimizing token usage, execution time, and context consumption.

Claude Status Project Rule

For this project, prioritize analysis of:

dashboard/
src/
backend/
api/
database/
routes/
websocket/
config/

Ignore infrastructure artifacts unless required for debugging.

Assume node_modules, build outputs, caches, generated assets, and dependency sources are not part of the application logic.