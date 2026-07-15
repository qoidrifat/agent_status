import { create } from "zustand";

// Types
export interface Provider {
  id: string;
  name: string;
  status: "healthy" | "degraded" | "down";
  responseTime: number;
  uptime: number;
  lastChecked: Date;
  errorRate: number;
}

export interface Model {
  id: string;
  name: string;
  provider: string;
  requestCount: number;
  avgLatency: number;
  successRate: number;
  tokenUsage: number;
  cost: number;
}

export interface StorageMetrics {
  totalSize: number;
  usedSize: number;
  availableSize: number;
  utilizationPercent: number;
  /** Size of the database file (bytes) — directly from the storage backend. */
  dbSize: number;
  /** Cache size (bytes) — directly from the storage backend. */
  cacheSize: number;
  /** Number of stored files. */
  fileCount: number;
  sessionCount: number;
  eventCount: number;
  errorCount: number;
  growthRate: number;
}

export interface TokenMetrics {
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  totalCost: number;
  avgCostPerRequest: number;
  topModels: Array<{
    name: string;
    tokens: number;
    cost: number;
    percentage: number;
  }>;
}

export interface ErrorMetrics {
  totalErrors: number;
  errorRate: number;
  topErrors: Array<{
    message: string;
    count: number;
    lastOccurred: Date;
  }>;
  recentErrors: Array<{
    message: string;
    timestamp: Date;
    severity: "low" | "medium" | "high" | "critical";
  }>;
  history?: {
    timestamps: string[];
    errorCount: number[];
    errorRate: number[];
  };
}

export interface LatencyMetrics {
  avgLatency: number;
  p50: number;
  p95: number;
  p99: number;
  slowestRequests: Array<{
    timestamp: Date;
    duration: number;
    provider: string;
    model: string;
  }>;
  history?: {
    timestamps: string[];
    avg: number[];
    p50: number[];
    p95: number[];
    p99: number[];
    requestCount: number[];
  };
}

export interface HealthScore {
  overall: number;
  providers: number;
  models: number;
  storage: number;
  errors: number;
  latency: number;
}

export interface EventEntry {
  id: string;
  timestamp: string;
  type: string;
  source: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warning" | "error" | "debug";
  message: string;
  source: string;
  metadata?: Record<string, unknown>;
}

export interface DashboardState {
  // Data
  providers: Provider[];
  models: Model[];
  storage: StorageMetrics | null;
  tokens: TokenMetrics | null;
  errors: ErrorMetrics | null;
  latency: LatencyMetrics | null;
  healthScore: HealthScore | null;
  events: EventEntry[];
  logs: LogEntry[];

  // UI State
  isLoading: boolean;
  lastUpdated: Date | null;
  selectedTimeRange: "1h" | "24h" | "7d" | "30d";
  autoRefresh: boolean;
  refreshInterval: number;

  // WebSocket
  wsConnected: boolean;
  wsError: string | null;

  // Refresh signal — increment to trigger a full data refresh in WebSocketProvider
  refreshSignal: number;

  // Actions
  setProviders: (providers: Provider[]) => void;
  setModels: (models: Model[]) => void;
  setStorage: (storage: StorageMetrics) => void;
  setTokens: (tokens: TokenMetrics) => void;
  setErrors: (errors: ErrorMetrics) => void;
  setLatency: (latency: LatencyMetrics) => void;
  setHealthScore: (score: HealthScore) => void;
  setEvents: (events: EventEntry[]) => void;
  setLogs: (logs: LogEntry[]) => void;
  setLoading: (loading: boolean) => void;
  setLastUpdated: (date: Date) => void;
  setTimeRange: (range: "1h" | "24h" | "7d" | "30d") => void;
  setAutoRefresh: (enabled: boolean) => void;
  setRefreshInterval: (interval: number) => void;
  setWsConnected: (connected: boolean) => void;
  setWsError: (error: string | null) => void;
  triggerRefresh: () => void;
  reset: () => void;
}

const initialState = {
  providers: [],
  models: [],
  storage: null,
  tokens: null,
  errors: null,
  latency: null,
  healthScore: null,
  events: [],
  logs: [],
  isLoading: false,
  lastUpdated: null,
  selectedTimeRange: "24h" as const,
  autoRefresh: true,
  refreshInterval: 30000, // 30 seconds
  wsConnected: false,
  wsError: null,
  refreshSignal: 0,
};

// Sidebar state
export interface SidebarState {
  /** Desktop rail collapsed (icon-only) state. */
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  toggle: () => void;
  /** Mobile off-canvas drawer open state. */
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  toggleMobile: () => void;
  closeMobile: () => void;
}

export const useSidebarStore = create<SidebarState>((set) => ({
  collapsed: false,
  setCollapsed: (collapsed) => set({ collapsed }),
  toggle: () => set((state) => ({ collapsed: !state.collapsed })),
  mobileOpen: false,
  setMobileOpen: (mobileOpen) => set({ mobileOpen }),
  toggleMobile: () => set((state) => ({ mobileOpen: !state.mobileOpen })),
  closeMobile: () => set({ mobileOpen: false }),
}));

export const useDashboardStore = create<DashboardState>((set) => ({
  ...initialState,

  setProviders: (providers) => set({ providers }),
  setModels: (models) => set({ models }),
  setStorage: (storage) => set({ storage }),
  setTokens: (tokens) => set({ tokens }),
  setErrors: (errors) => set({ errors }),
  setLatency: (latency) => set({ latency }),
  setHealthScore: (healthScore) => set({ healthScore }),
  setEvents: (events) => set({ events }),
  setLogs: (logs) => set({ logs }),
  setLoading: (isLoading) => set({ isLoading }),
  setLastUpdated: (lastUpdated) => set({ lastUpdated }),
  setTimeRange: (selectedTimeRange) => set({ selectedTimeRange }),
  setAutoRefresh: (autoRefresh) => set({ autoRefresh }),
  setRefreshInterval: (refreshInterval) => set({ refreshInterval }),
  setWsConnected: (wsConnected) => set({ wsConnected }),
  setWsError: (wsError) => set({ wsError }),
  triggerRefresh: () => set((s) => ({ refreshSignal: s.refreshSignal + 1 })),
  reset: () => set(initialState),
}));