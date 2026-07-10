/**
 * @claude-status/integrations/mcp
 * Model Context Protocol (MCP) server integration
 */

export const version = '1.0.0';

/**
 * MCP Tool definition
 */
export interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties?: Record<string, any>;
    required?: string[];
  };
}

/**
 * MCP Tool result
 */
export interface MCPToolResult {
  content: Array<{
    type: string;
    text: string;
  }>;
  isError?: boolean;
}

/**
 * MCP Server configuration
 */
export interface MCPServerConfig {
  name: string;
  version: string;
  tools: MCPTool[];
}

/**
 * Claude-Status MCP Server
 * Provides MCP tools for Claude Code integration
 */
export class ClaudeStatusMCPServer {
  private config: MCPServerConfig;
  private isInitialized = false;

  constructor() {
    this.config = {
      name: 'claude-status',
      version: '1.0.0',
      tools: this.getTools(),
    };
  }

  /**
   * Initialize the MCP server
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    this.isInitialized = true;
    // stderr — stdout is reserved for the MCP JSON-RPC stream.
    console.error('✓ Claude-Status MCP Server initialized');
  }

  /**
   * Get available MCP tools
   */
  private getTools(): MCPTool[] {
    return [
      {
        name: 'claude_status_health',
        description: 'Get current Claude Code health status and metrics',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'claude_status_providers',
        description: 'Get AI provider status and metrics',
        inputSchema: {
          type: 'object',
          properties: {
            provider: {
              type: 'string',
              description: 'Optional: Filter by specific provider name',
            },
          },
        },
      },
      {
        name: 'claude_status_models',
        description: 'Get AI model usage statistics and performance metrics',
        inputSchema: {
          type: 'object',
          properties: {
            model: {
              type: 'string',
              description: 'Optional: Filter by specific model name',
            },
          },
        },
      },
      {
        name: 'claude_status_storage',
        description: 'Get storage usage metrics and alerts',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'claude_status_tokens',
        description: 'Get token usage analytics and cost estimates',
        inputSchema: {
          type: 'object',
          properties: {
            period: {
              type: 'string',
              enum: ['daily', 'weekly', 'monthly'],
              description: 'Time period for analytics',
            },
          },
        },
      },
      {
        name: 'claude_status_errors',
        description: 'Get recent errors and error analysis',
        inputSchema: {
          type: 'object',
          properties: {
            limit: {
              type: 'number',
              description: 'Maximum number of errors to return (default: 10)',
            },
            type: {
              type: 'string',
              description: 'Optional: Filter by error type',
            },
          },
        },
      },
      {
        name: 'claude_status_plugins',
        description: 'Get installed plugins and their health status',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'claude_status_diagnose',
        description: 'Run comprehensive system diagnostics',
        inputSchema: {
          type: 'object',
          properties: {
            component: {
              type: 'string',
              description: 'Optional: Specific component to diagnose',
            },
          },
        },
      },
      {
        name: 'claude_status_sync_push',
        description: 'Push arbitrary data to the dashboard in real-time via the auto-sync endpoint. Use this to update providers, models, tokens, latency, errors, storage, events, logs, or custom data.',
        inputSchema: {
          type: 'object',
          properties: {
            type: {
              type: 'string',
              enum: ['health', 'overview', 'providers', 'models', 'tokens', 'storage', 'latency', 'errors', 'events', 'logs', 'custom'],
              description: 'Data type to push',
            },
            data: {
              type: 'object',
              description: 'The data payload. Shape depends on the type field.',
            },
            source: {
              type: 'string',
              description: 'Optional source identifier for auditing',
            },
          },
          required: ['type', 'data'],
        },
      },
    ];
  }

  /**
   * Handle tool execution
   */
  async executeTool(
    toolName: string,
    args: Record<string, any> = {}
  ): Promise<MCPToolResult> {
    if (!this.isInitialized) {
      throw new Error('MCP server not initialized. Call initialize() first.');
    }

    try {
      const baseUrl = process.env.CLAUDE_STATUS_API_URL || 'http://localhost:3001';
      const apiUrl = `${baseUrl}/api`;

      switch (toolName) {
        case 'claude_status_health':
          return await this.getHealth(apiUrl);

        case 'claude_status_providers':
          return await this.getProviders(apiUrl, args.provider);

        case 'claude_status_models':
          return await this.getModels(apiUrl, args.model);

        case 'claude_status_storage':
          return await this.getStorage(apiUrl);

        case 'claude_status_tokens':
          return await this.getTokens(apiUrl, args.period);

        case 'claude_status_errors':
          return await this.getErrors(apiUrl, args.limit, args.type);

        case 'claude_status_plugins':
          return await this.getPlugins(apiUrl);

        case 'claude_status_diagnose':
          return await this.diagnose(apiUrl, args.component);

        case 'claude_status_sync_push':
          return await this.syncPush(apiUrl, args);

        default:
          return {
            content: [
              {
                type: 'text',
                text: `Unknown tool: ${toolName}`,
              },
            ],
            isError: true,
          };
      }
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error executing tool ${toolName}: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }

  /**
   * Get health status
   */
  private async getHealth(apiUrl: string): Promise<MCPToolResult> {
    const response = await fetch(`${apiUrl}/health/score`);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Get provider status
   */
  private async getProviders(
    apiUrl: string,
    provider?: string
  ): Promise<MCPToolResult> {
    const url = provider
      ? `${apiUrl}/providers/${encodeURIComponent(provider)}`
      : `${apiUrl}/providers`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Get model statistics
   */
  private async getModels(
    apiUrl: string,
    model?: string
  ): Promise<MCPToolResult> {
    const url = model ? `${apiUrl}/models/${encodeURIComponent(model)}` : `${apiUrl}/models`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Get storage metrics
   */
  private async getStorage(apiUrl: string): Promise<MCPToolResult> {
    const response = await fetch(`${apiUrl}/storage`);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Get token analytics
   */
  private async getTokens(
    apiUrl: string,
    period?: string
  ): Promise<MCPToolResult> {
    const url = period
      ? `${apiUrl}/tokens?timeRange=${encodeURIComponent(period)}`
      : `${apiUrl}/tokens`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Get errors
   */
  private async getErrors(
    apiUrl: string,
    limit?: number,
    type?: string
  ): Promise<MCPToolResult> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', String(limit));
    if (type) params.append('type', type);

    const url = `${apiUrl}/errors${params.toString() ? `?${params}` : ''}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Get plugins
   */
  private async getPlugins(apiUrl: string): Promise<MCPToolResult> {
    const response = await fetch(`${apiUrl}/plugins`);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Run diagnostics
   */
  private async diagnose(
    apiUrl: string,
    component?: string
  ): Promise<MCPToolResult> {
    const url = component
      ? `${apiUrl}/config/audit?component=${encodeURIComponent(component)}`
      : `${apiUrl}/config/audit`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(data, null, 2),
        },
      ],
    };
  }

  /**
   * Get server configuration
   */
  getConfig(): MCPServerConfig {
    return this.config;
  }

  /**
   * Get MCP server configuration for Claude Code
   */
  getMCPConfig(): string {
    return JSON.stringify(
      {
        mcpServers: {
          'agent-status': {
            command: 'npx',
            args: ['-y', 'agent-status', 'mcp'],
            env: {
              CLAUDE_STATUS_API_URL: 'http://localhost:3001',
            },
          },
        },
      },
      null,
      2
    );
  }

  /**
   * Push data to the dashboard via auto-sync endpoint
   */
  private async syncPush(
    apiUrl: string,
    args: Record<string, any>
  ): Promise<MCPToolResult> {
    const { type, data, source } = args;
    if (!type || data === undefined) {
      return {
        content: [{ type: 'text', text: 'Error: type and data are required' }],
        isError: true,
      };
    }

    const baseUrl = apiUrl.replace(/\/api$/, '');
    const response = await fetch(`${baseUrl}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, data, source: source ?? 'mcp' }),
    });

    const result = await response.json();

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result, null, 2),
        },
      ],
      isError: !response.ok,
    };
  }

  /**
   * Shutdown the MCP server
   */
  async shutdown(): Promise<void> {
    this.isInitialized = false;
    console.error('✓ Claude-Status MCP Server shutdown');
  }
}

// Export singleton instance
export const mcpServer = new ClaudeStatusMCPServer();