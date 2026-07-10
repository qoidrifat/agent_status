/**
 * @claude-status/integrations/mcp/server
 * Real MCP server over stdio (JSON-RPC) using @modelcontextprotocol/sdk.
 *
 * Wraps the transport-agnostic {@link ClaudeStatusMCPServer} (tool definitions
 * + execution) so any MCP client — Claude Code, other agents — can connect via
 * `command: npx ... agent-status mcp`.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { ClaudeStatusMCPServer } from './index.js';

/**
 * Build an SDK Server wired to the Claude-Status tool implementations.
 * Exposed for tests; `startStdioServer` is the normal entry point.
 */
export function createMcpServer(): { server: Server; impl: ClaudeStatusMCPServer } {
  const impl = new ClaudeStatusMCPServer();
  const config = impl.getConfig();

  const server = new Server(
    { name: config.name, version: config.version },
    { capabilities: { tools: {} } }
  );

  // tools/list — advertise the tool catalogue.
  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: config.tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
    })),
  }));

  // tools/call — dispatch to the implementation, normalize the result shape.
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const result = await impl.executeTool(name, args ?? {});
    return {
      content: result.content,
      isError: result.isError ?? false,
    };
  });

  return { server, impl };
}

/**
 * Start the MCP server on stdio. Resolves when the transport closes.
 * Logs go to stderr so they never corrupt the JSON-RPC stream on stdout.
 */
export async function startStdioServer(): Promise<void> {
  const { server, impl } = createMcpServer();
  await impl.initialize();

  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('[agent-status] MCP server ready on stdio');

  const shutdown = async () => {
    try {
      await server.close();
      await impl.shutdown();
    } catch {
      // ignore shutdown errors
    }
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown());
  process.on('SIGTERM', () => void shutdown());
}
