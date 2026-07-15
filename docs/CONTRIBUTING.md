# Contributing to Agent Status

Thank you for your interest in contributing to **Agent Status**! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct:

- Be respectful and inclusive
- Welcome newcomers and help them get started
- Focus on constructive feedback
- Respect differing viewpoints and experiences
- Accept responsibility and apologize for mistakes

## Getting Started

### Prerequisites

- Node.js ≥22.5.0 (required for `node:sqlite` in the storage package)
- npm ≥10.0.0
- Git
- A code editor (VS Code recommended)

### Development Setup

1. **Fork and Clone**
```bash
git clone https://github.com/qoidrifat/agent-status.git
cd agent-status
```

2. **Install Dependencies**
```bash
npm install
```

3. **Build All Packages**
```bash
npm run build
```

4. **Run Tests**
```bash
npm test
```

5. **Start Development**
```bash
npm run dev
```

## Development Workflow

### Branch Strategy

- `main` - Production-ready code
- `feature/*` - New features
- `fix/*` - Bug fixes
- `docs/*` - Documentation updates

### Creating a Feature Branch

```bash
git checkout -b feature/your-feature-name
```

### Making Changes

1. Make your changes in the appropriate package
2. Write or update tests
3. Ensure all tests pass: `npm test`
4. Ensure code is formatted: `npm run format`
5. Ensure no linting errors: `npm run lint`
6. Update documentation if needed

### Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(monitor): add latency tracking for providers

fix(api): resolve WebSocket connection timeout

docs(readme): update installation instructions

test(storage): add unit tests for repository pattern
```

### Pull Request Process

1. **Update Your Branch**
```bash
git fetch origin
git rebase origin/main
```

2. **Push Your Changes**
```bash
git push origin feature/your-feature-name
```

3. **Create Pull Request**
   - Go to GitHub and create a PR
   - Fill out the PR template
   - Link related issues
   - Request review from maintainers

4. **PR Requirements**
   - All tests must pass
   - Code coverage should not decrease
   - No linting errors
   - Documentation updated
   - Changelog updated (if applicable)

## Project Structure

```
agent-status/
├── packages/
│   ├── core/              # Domain logic
│   ├── monitor/           # Monitoring engine
│   ├── api/               # REST API
│   ├── storage/           # Data persistence
│   ├── telemetry/         # Telemetry
│   ├── dashboard/         # Web UI
│   ├── cli/               # CLI tools
│   ├── collector/         # Data collector daemon
│   ├── integrations/      # MCP server & hooks
│   └── plugins/           # Plugin system
├── scripts/               # Build scripts
├── docs/                  # Documentation
├── .claude-plugin/        # Claude Code plugin manifest
├── .mcp.json              # MCP server configuration
├── turbo.json             # Turborepo pipeline
└── .github/workflows/     # CI workflows
```

## Coding Standards

### TypeScript

- Use TypeScript for all code
- Enable strict mode
- Avoid `any` type (use `unknown` if needed)
- Use interfaces for public APIs
- Use types for internal structures

### Naming Conventions

- **Files**: kebab-case (`provider-monitor.ts`)
- **Classes**: PascalCase (`ProviderMonitor`)
- **Interfaces**: PascalCase with `I` prefix optional (`IProviderMonitor` or `ProviderMonitor`)
- **Functions**: camelCase (`getProviderMetrics`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_RETRY_COUNT`)
- **Private members**: prefix with `_` (`_internalState`)

### Code Style

- Use 2 spaces for indentation
- Use single quotes for strings
- Add semicolons
- Max line length: 100 characters
- Use trailing commas in objects/arrays
- Use arrow functions for callbacks

### Documentation

- Add JSDoc comments for public APIs
- Include examples in documentation
- Update README.md for user-facing changes
- Update ARCHITECTURE.md for design changes

## Testing

### Unit Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests for specific package
cd packages/core
npm test
```

### Writing Tests

- Use Vitest for testing
- Aim for >80% code coverage
- Test edge cases and error conditions
- Use descriptive test names

**Example:**
```typescript
import { describe, it, expect } from 'vitest';
import { ProviderMonitor } from './provider-monitor';

describe('ProviderMonitor', () => {
  it('should track API call successfully', async () => {
    const monitor = new ProviderMonitor();
    const call = { /* ... */ };
    
    await monitor.trackApiCall(call);
    
    expect(/* assertion */).toBe(/* expected */);
  });
  
  it('should handle network errors gracefully', async () => {
    // Test error handling
  });
});
```

## Package-Specific Guidelines

### Core Package
- Pure domain logic, no external dependencies
- Use dependency injection
- Follow SOLID principles

### Monitor Package
- Implement monitoring interfaces from core
- Use async/await for all I/O
- Handle errors gracefully

### API Package
- Use Express middleware pattern
- Validate all inputs with Zod
- Return consistent error responses

### Storage Package
- Use repository pattern
- Implement migrations properly
- Handle database errors

### Dashboard Package
- Follow Next.js best practices
- Use React hooks
- Implement responsive design

## Documentation

### API Documentation

- Document all REST endpoints
- Include request/response examples
- Specify error codes

### Code Documentation

```typescript
/**
 * Monitors API provider health and availability.
 * 
 * @example
 * ```typescript
 * const monitor = new ProviderMonitor();
 * const health = await monitor.checkHealth(provider);
 * console.log(health.status); // 'healthy' | 'degraded' | 'unhealthy'
 * ```
 */
export class ProviderMonitor {
  /**
   * Checks the health of a provider.
   * 
   * @param provider - The provider to check
   * @returns Health status with response time and error details
   * @throws {ProviderError} If provider is unreachable
   */
  async checkHealth(provider: Provider): Promise<HealthStatus> {
    // Implementation
  }
}
```

## Release Process

1. Update version in package.json files
2. Update CHANGELOG.md
3. Create release branch: `release/v1.x.x`
4. Run full test suite
5. Create release PR to main
6. After merge, tag release: `git tag v1.x.x`
7. Push tag: `git push origin v1.x.x`
8. Publish to npm: `npm publish`

## Getting Help

- **Questions**: Open a [Discussion](https://github.com/qoidrifat/agent-status/discussions)
- **Bugs**: Open an [Issue](https://github.com/qoidrifat/agent-status/issues)
- **Security**: [Open a security issue](https://github.com/qoidrifat/agent-status/issues)

## Recognition

Contributors will be recognized in:
- README.md contributors section
- Release notes
- Project website (when available)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

---

Thank you for contributing to Agent-Status! 🎉
