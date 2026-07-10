"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Search, RefreshCw, Download, Bell, Settings, User } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  const [searchOpen, setSearchOpen] = useState(false);
  const pathname = usePathname();

  const section = routeSections[pathname] || "Dashboard";
  const page = routeLabels[pathname] || "Overview";

  return (
    <header className="sticky top-0 z-30 border-b border-[rgba(255,255,255,0.07)] bg-[#060a13]/80 backdrop-blur-xl shrink-0">
      <div className="flex h-14 items-center justify-between px-6">
        {/* Left: Breadcrumb / Page Title */}
        <div className="flex items-center gap-3">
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
          {/* Search */}
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="flex items-center gap-2 rounded-lg border border-[rgba(255,255,255,0.07)] bg-white/[0.04] px-3 py-1.5 text-xs text-text-muted transition-all hover:border-[rgba(255,255,255,0.12)] hover:text-text-primary"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-text-muted md:inline border border-[rgba(255,255,255,0.07)]">
              Ctrl+K
            </kbd>
          </button>

          {/* Refresh */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="gap-1.5 h-8 text-xs"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
            />
            <span className="hidden md:inline">Refresh</span>
          </Button>

          {/* Export */}
          <Button variant="ghost" size="sm" className="gap-1.5 h-8 text-xs">
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Export</span>
          </Button>

          {/* Divider */}
          <div className="h-5 w-px bg-[rgba(255,255,255,0.07)] mx-1" />

          {/* Notifications */}
          <button className="relative rounded-lg p-1.5 text-text-muted transition-colors hover:bg-white/5 hover:text-text-primary">
            <Bell className="h-4 w-4" />
            <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-danger shadow-[0_0_6px_rgba(248,113,113,0.4)]" />
          </button>

          {/* Settings */}
          <button className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-white/5 hover:text-text-primary">
            <Settings className="h-4 w-4" />
          </button>

          {/* User Menu */}
          <button className="flex items-center gap-2 rounded-lg border border-[rgba(255,255,255,0.07)] bg-white/[0.04] px-2.5 py-1.5 transition-all hover:border-[rgba(255,255,255,0.12)]">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-primary/20">
              <User className="h-3 w-3 text-accent-primary" />
            </div>
            <span className="hidden text-xs font-medium text-text-primary md:inline">
              Admin
            </span>
          </button>
        </div>
      </div>

      {/* Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#060a13]/80 backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="mx-auto mt-20 max-w-2xl rounded-xl border border-[rgba(255,255,255,0.07)] bg-[rgba(14,22,40,0.55)] backdrop-blur-2xl p-4 shadow-glass"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[rgba(255,255,255,0.07)] pb-4">
              <Search className="h-5 w-5 text-text-muted" />
              <input
                type="text"
                placeholder="Search providers, models, errors..."
                className="flex-1 bg-transparent text-text-primary outline-none placeholder:text-text-muted"
                autoFocus
              />
              <kbd className="rounded bg-white/5 px-2 py-1 text-xs font-medium text-text-muted border border-[rgba(255,255,255,0.07)]">
                ESC
              </kbd>
            </div>
            <div className="py-4 text-center text-sm text-text-muted">
              Start typing to search...
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
