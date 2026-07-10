/**
 * agent-status CLI
 * Local observability and monitoring for Claude Code.
 * (Shebang is injected by tsup's banner so it always lands on line 1.)
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { version } from './index.js';

const program = new Command();

const API_BASE = process.env.CLAUDE_STATUS_API_URL || 'http://localhost:3001';
const API = `${API_BASE}/api`;

/** Fetch JSON from the local API, with a friendly hint when it is not running. */
async function apiGet(path: string): Promise<unknown> {
  try {
    const res = await fetch(`${API}${path}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error(chalk.red('✗'), `Could not reach API at ${API_BASE}`);
    console.error(
      chalk.gray('  Start it with:'),
      chalk.cyan('npm run start:api'),
      chalk.gray('(or `agent-status dashboard`)')
    );
    throw err;
  }
}

/** Print a value as pretty JSON. */
function printJson(data: unknown): void {
  console.log(JSON.stringify(data, null, 2));
}

program
  .name('agent-status')
  .description('Local observability and monitoring platform for Claude Code')
  .version(version);

// ---- data commands (wired to the local API) --------------------------------

program
  .command('health')
  .description('Show system health score')
  .action(async () => {
    printJson(await apiGet('/health/score'));
  });

program
  .command('providers')
  .description('List AI providers and their metrics')
  .action(async () => {
    printJson(await apiGet('/providers'));
  });

program
  .command('models')
  .description('List AI models and usage statistics')
  .action(async () => {
    printJson(await apiGet('/models'));
  });

program
  .command('storage')
  .description('Show storage usage metrics')
  .action(async () => {
    printJson(await apiGet('/storage'));
  });

program
  .command('tokens')
  .description('Show token usage and cost analytics')
  .action(async () => {
    printJson(await apiGet('/tokens'));
  });

program
  .command('errors')
  .description('Show recent errors')
  .action(async () => {
    printJson(await apiGet('/errors'));
  });

program
  .command('plugins')
  .description('List plugins and their health')
  .action(async () => {
    printJson(await apiGet('/plugins'));
  });

// ---- mcp server ------------------------------------------------------------

program
  .command('mcp')
  .description('Run the MCP server over stdio (for Claude Code / other agents)')
  .action(async () => {
    const { startStdioServer } = await import('@claude-status/integrations');
    await startStdioServer();
    // Resolves when the transport closes; keep the process alive meanwhile.
  });

// ---- install ---------------------------------------------------------------

program
  .command('install')
  .description('Print Claude Code hook + MCP install configuration')
  .option('--hooks', 'Print only the hook install script')
  .option('--mcp', 'Print only the MCP server config')
  .action(async (opts: { hooks?: boolean; mcp?: boolean }) => {
    const { hookManager, mcpServer } = await import('@claude-status/integrations');
    const showAll = !opts.hooks && !opts.mcp;

    if (opts.mcp || showAll) {
      console.log(chalk.bold('\n# MCP server config'));
      console.log(chalk.gray('Add to your Claude Code MCP settings:'));
      console.log(mcpServer.getMCPConfig());
    }
    if (opts.hooks || showAll) {
      console.log(chalk.bold('\n# Claude Code hook install script'));
      console.log(chalk.gray('Save and run to register hooks:'));
      console.log(hookManager.getInstallScript());
    }
  });

program
  .command('dashboard')
  .description('Print how to open the web dashboard')
  .action(() => {
    console.log(chalk.blue('ℹ'), 'Start the dashboard with:');
    console.log('  ', chalk.cyan('npm run start:dash'));
    console.log(chalk.gray('  then open'), chalk.cyan('http://localhost:5678'));
  });

program.parseAsync().catch(() => process.exit(1));
