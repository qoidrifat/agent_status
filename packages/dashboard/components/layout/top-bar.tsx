"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, RefreshCw, Bell, Settings, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDashboardStore, useSidebarStore } from "@/lib/store";
import { connectionState } from "@/lib/health";
import { cn } from "@/lib/utils";

interface TopBarProps {
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

const routeLabels: Record<string, string> = {
  "/": "Overview",
  "/providers": "Providers",
  "/models": "Models",
  "/tokens": "Tokens",
  "/storage": "Storage",
  "/latency": "Latency",
  "/errors": "Errors",
  "/logs": "Logs",
  "/events": "Events",
  "/alerts": "Alerts",
  "/plugins": "Plugins",
  "/settings": "Settings",
};

const routeSections: Record<string, string> = {
  "/": "Dashboard",
  "/providers": "Monitoring",
  "/models": "Monitoring",
  "/tokens": "Monitoring",
  "/storage": "Monitoring",
  "/latency": "Monitoring",
  "/errors": "Monitoring",
  "/logs": "Observability",
  "/events": "Observability",
  "/alerts": "Observability",
  "/plugins": "System",
  "/settings": "System",
};

export function TopBar({ onRefresh, isRefreshing = false }: TopBarProps) {
  const pathname = usePathname();

  const wsConnected = useDashboardStore((s) => s.wsConnected);
  const wsError = useDashboardStore((s) => s.wsError);
  const alertCount = useDashboardStore((s) => s.errors?.totalErrors ?? 0);
  const toggleMobile = useSidebarStore((s) => s.toggleMobile);

  const section = routeSections[pathname] || "Dashboard";
  const page = routeLabels[pathname] || "Overview";
  const conn = connectionState(wsConnected, wsError);
  const connecting = !wsConnected && !wsError;

  return (
    <header className="sticky top-0 z-30 border-b border-border-glass bg-bg-deep/80 backdrop-blur-xl shrink-0">
      <div className="flex h-14 items-center justify-between px-6">
        {/* Left: Breadcrumb / Page Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMobile}
            aria-label="Open navigation menu"
            className="lg:hidden rounded-lg p-1.5 -ml-1 text-text-muted transition-colors duration-150 hover:bg-white/5 hover:text-text-primary"
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
          </button>
          <div className="flex items-center">
            <img src="/logo.png" alt="" className="h-5 w-5 rounded object-contain mr-3 opacity-70" />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-text-muted text-[13px]">{section}</span>
            <span className="text-text-muted text-[11px]">/</span>
            <span className="font-medium text-text-primary text-[13px]">{page}</span>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5">
          {/* Realtime connection status */}
          <div
            className={cn(
              "hidden sm:flex items-center gap-1.5 rounded-lg border border-border-glass bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-medium",
              conn.text
            )}
            title={wsError ? `WebSocket: ${wsError}` : `Realtime ${conn.label}`}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", conn.dot, connecting && "animate-pulse")} />
            {conn.label}
          </div>

          {/* Refresh */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="gap-1.5 h-8 text-xs"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("h-3.5 w-3.5 motion-reduce:animate-none", isRefreshing && "animate-spin")}
            />
            <span className="hidden md:inline">Refresh</span>
          </Button>

          {/* Divider */}
          <div className="h-5 w-px bg-border-glass mx-1" />

          {/* Alerts */}
          <Link
            href="/alerts"
            aria-label={alertCount > 0 ? `${alertCount} active alerts` : "Alerts"}
            className="relative rounded-lg p-1.5 text-text-muted transition-colors duration-150 hover:bg-white/5 hover:text-text-primary"
          >
            <Bell aria-hidden="true" className="h-4 w-4" />
            {alertCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-danger px-1 text-[9px] font-semibold text-white shadow-[0_0_6px_rgba(248,113,113,0.4)]">
                {alertCount > 9 ? "9+" : alertCount}
              </span>
            )}
          </Link>

          {/* Settings */}
          <Link
            href="/settings"
            aria-label="Settings"
            className="rounded-lg p-1.5 text-text-muted transition-colors duration-150 hover:bg-white/5 hover:text-text-primary"
          >
            <Settings aria-hidden="true" className="h-4 w-4" />
          </Link>

          {/* Account */}
          <Link
            href="/settings"
            aria-label="Account settings"
            className="flex items-center gap-2 rounded-lg border border-border-glass bg-white/[0.04] px-2.5 py-1.5 transition-all duration-250 hover:border-border-glass-strong"
          >
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-primary/20">
              <User aria-hidden="true" className="h-3 w-3 text-accent-primary" />
            </div>
            <span className="hidden text-xs font-medium text-text-primary md:inline">
              Local
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
