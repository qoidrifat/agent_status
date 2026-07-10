/**
 * @claude-status/integrations
 * External integrations for Claude Status
 */

export const version = '1.0.0';

// Claude Code hook integration
export {
  ClaudeCodeHookManager,
  hookManager,
  HookEvent,
  type HookEventData,
  type HookHandler,
} from './claude-code';

// MCP server integration
export {
  ClaudeStatusMCPServer,
  mcpServer,
  type MCPTool,
  type MCPToolResult,
  type MCPServerConfig,
} from './mcp';

// MCP stdio server (real JSON-RPC transport)
export { createMcpServer, startStdioServer } from './mcp/server';