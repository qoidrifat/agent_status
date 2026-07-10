/**
 * @claude-status/integrations/claude-code
 * Claude Code hook integration
 */

export const version = '1.0.0';

/**
 * Hook event types supported by Claude Code
 */
export enum HookEvent {
  SESSION_START = 'session-start',
  USER_PROMPT_SUBMIT = 'user-prompt-submit',
  POST_TOOL_USE = 'post-tool-use',
  STOP = 'stop',
  SESSION_END = 'session-end',
  CONFIG_CHANGE = 'config-change',
}

/**
 * Hook event data structure
 */
export interface HookEventData {
  event: HookEvent;
  timestamp: Date;
  sessionId?: string;
  data?: Record<string, any>;
}

/**
 * Hook handler interface
 */
export interface HookHandler {
  (event: HookEventData): Promise<void> | void;
}

/**
 * Claude Code Hook Manager
 * Manages hook registration and event processing
 */
export class ClaudeCodeHookManager {
  private handlers: Map<HookEvent, Set<HookHandler>> = new Map();
  private isInitialized = false;

  /**
   * Initialize the hook manager
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    // Initialize hook event handlers
    Object.values(HookEvent).forEach((event) => {
      this.handlers.set(event, new Set());
    });

    this.isInitialized = true;
    console.log('✓ Claude Code Hook Manager initialized');
  }

  /**
   * Register a hook handler
   */
  on(event: HookEvent, handler: HookHandler): void {
    if (!this.isInitialized) {
      throw new Error('Hook manager not initialized. Call initialize() first.');
    }

    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.add(handler);
    }
  }

  /**
   * Unregister a hook handler
   */
  off(event: HookEvent, handler: HookHandler): void {
    const handlers = this.handlers.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  /**
   * Process a hook event
   */
  async processEvent(eventData: HookEventData): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Hook manager not initialized. Call initialize() first.');
    }

    const handlers = this.handlers.get(eventData.event);
    if (!handlers || handlers.size === 0) {
      return;
    }

    // Execute all handlers for this event
    const promises = Array.from(handlers).map((handler) =>
      Promise.resolve(handler(eventData)).catch((error) => {
        console.error(`Error in hook handler for ${eventData.event}:`, error);
      })
    );

    await Promise.all(promises);
  }

  /**
   * Get hook installation script
   */
  getInstallScript(): string {
    return `#!/bin/bash
# Claude-Status Hook Installation Script

HOOK_DIR="$HOME/.config/claude/hooks"
CLAUDE_STATUS_ENDPOINT="http://localhost:3001/api/hooks"

# Create hooks directory if it doesn't exist
mkdir -p "$HOOK_DIR"

# Session Start Hook
cat > "$HOOK_DIR/session-start.sh" << 'EOF'
#!/bin/bash
curl -X POST "$CLAUDE_STATUS_ENDPOINT/session-start" \\
  -H "Content-Type: application/json" \\
  -d "{\\"timestamp\\":\\"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\\",\\"sessionId\\":\\"$SESSION_ID\\"}" \\
  --silent --output /dev/null
EOF

# User Prompt Submit Hook
cat > "$HOOK_DIR/user-prompt-submit.sh" << 'EOF'
#!/bin/bash
curl -X POST "$CLAUDE_STATUS_ENDPOINT/user-prompt-submit" \\
  -H "Content-Type: application/json" \\
  -d "{\\"timestamp\\":\\"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\\",\\"sessionId\\":\\"$SESSION_ID\\",\\"prompt\\":\\"$USER_PROMPT\\"}" \\
  --silent --output /dev/null
EOF

# Post Tool Use Hook
cat > "$HOOK_DIR/post-tool-use.sh" << 'EOF'
#!/bin/bash
curl -X POST "$CLAUDE_STATUS_ENDPOINT/post-tool-use" \\
  -H "Content-Type: application/json" \\
  -d "{\\"timestamp\\":\\"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\\",\\"sessionId\\":\\"$SESSION_ID\\",\\"tool\\":\\"$TOOL_NAME\\",\\"status\\":\\"$TOOL_STATUS\\"}" \\
  --silent --output /dev/null
EOF

# Stop Hook
cat > "$HOOK_DIR/stop.sh" << 'EOF'
#!/bin/bash
curl -X POST "$CLAUDE_STATUS_ENDPOINT/stop" \\
  -H "Content-Type: application/json" \\
  -d "{\\"timestamp\\":\\"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\\",\\"sessionId\\":\\"$SESSION_ID\\"}" \\
  --silent --output /dev/null
EOF

# Session End Hook
cat > "$HOOK_DIR/session-end.sh" << 'EOF'
#!/bin/bash
curl -X POST "$CLAUDE_STATUS_ENDPOINT/session-end" \\
  -H "Content-Type: application/json" \\
  -d "{\\"timestamp\\":\\"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\\",\\"sessionId\\":\\"$SESSION_ID\\"}" \\
  --silent --output /dev/null
EOF

# Config Change Hook
cat > "$HOOK_DIR/config-change.sh" << 'EOF'
#!/bin/bash
curl -X POST "$CLAUDE_STATUS_ENDPOINT/config-change" \\
  -H "Content-Type: application/json" \\
  -d "{\\"timestamp\\":\\"$(date -u +%Y-%m-%dT%H:%M:%S.%3NZ)\\",\\"config\\":\\"$CONFIG_PATH\\"}" \\
  --silent --output /dev/null
EOF

# Make all hooks executable
chmod +x "$HOOK_DIR"/*.sh

echo "✓ Claude-Status hooks installed successfully"
echo "  Location: $HOOK_DIR"
echo "  Endpoint: $CLAUDE_STATUS_ENDPOINT"
`;
  }

  /**
   * Get hook uninstallation script
   */
  getUninstallScript(): string {
    return `#!/bin/bash
# Claude-Status Hook Uninstallation Script

HOOK_DIR="$HOME/.config/claude/hooks"

# Remove hook files
rm -f "$HOOK_DIR/session-start.sh"
rm -f "$HOOK_DIR/user-prompt-submit.sh"
rm -f "$HOOK_DIR/post-tool-use.sh"
rm -f "$HOOK_DIR/stop.sh"
rm -f "$HOOK_DIR/session-end.sh"
rm -f "$HOOK_DIR/config-change.sh"

echo "✓ Claude-Status hooks uninstalled successfully"
`;
  }

  /**
   * Shutdown the hook manager
   */
  async shutdown(): Promise<void> {
    this.handlers.clear();
    this.isInitialized = false;
    console.log('✓ Claude Code Hook Manager shutdown');
  }
}

// Export singleton instance
export const hookManager = new ClaudeCodeHookManager();