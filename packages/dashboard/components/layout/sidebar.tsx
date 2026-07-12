"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useSidebarStore, useDashboardStore } from "@/lib/store";
import { useIsDesktop } from "@/lib/use-media-query";
import { healthTone, connectionState } from "@/lib/health";
import {
  LayoutDashboard,
  Server,
  Cpu,
  Coins,
  Database,
  Zap,
  AlertCircle,
  FileText,
  Activity,
  Bell,
  Puzzle,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface NavItem {
  title: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const navigation: NavSection[] = [
  {
    title: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Monitoring",
    items: [
      { title: "Providers", href: "/providers", icon: Server },
      { title: "Models", href: "/models", icon: Cpu },
      { title: "Tokens", href: "/tokens", icon: Coins },
      { title: "Storage", href: "/storage", icon: Database },
      { title: "Latency", href: "/latency", icon: Zap },
      { title: "Errors", href: "/errors", icon: AlertCircle },
    ],
  },
  {
    title: "Observability",
    items: [
      { title: "Logs", href: "/logs", icon: FileText },
      { title: "Events", href: "/events", icon: Activity },
      { title: "Alerts", href: "/alerts", icon: Bell },
    ],
  },
  {
    title: "System",
    items: [
      { title: "Plugins", href: "/plugins", icon: Puzzle },
      { title: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export function Sidebar() {
  const { collapsed: collapsedDesktop, toggle, mobileOpen, closeMobile } = useSidebarStore();
  const pathname = usePathname();
  const isDesktop = useIsDesktop();

  // The mobile drawer is always full-width/expanded; only the desktop rail collapses.
  const collapsed = isDesktop ? collapsedDesktop : false;

  // Close the drawer whenever the route changes.
  useEffect(() => {
    closeMobile();
  }, [pathname, closeMobile]);

  const overall = useDashboardStore((s) => s.healthScore?.overall ?? null);
  const wsConnected = useDashboardStore((s) => s.wsConnected);
  const wsError = useDashboardStore((s) => s.wsError);

  // Health number is colored by score; the status line reflects connection first
  // (a dead socket makes the score stale), then health, then "waiting for data".
  const conn = connectionState(wsConnected, wsError);
  const tone = overall !== null ? healthTone(overall) : null;
  const status = !wsConnected
    ? conn
    : tone ?? { dot: "bg-info", text: "text-info", label: "Waiting for data" };
  const connecting = !wsConnected && !wsError;

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={closeMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-screen glass-sidebar flex flex-col w-[232px] transition-transform duration-300",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          "lg:z-40 lg:translate-x-0",
          collapsedDesktop ? "lg:w-16" : "lg:w-[232px]"
        )}
      >
      {/* Brand */}
      <div
        className={cn(
          "flex items-center border-b border-border-glass shrink-0",
          collapsed ? "justify-center h-16 px-3" : "px-5 h-16"
        )}
      >
        {collapsed ? (
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-accent-primary to-info shadow-[0_2px_12px_rgba(0,230,200,0.2)]">
            <Activity aria-hidden="true" className="h-4 w-4 text-deep-space" />
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Agent Status"
              className="w-8 h-8 rounded-lg object-contain"
            />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-text-primary leading-tight">
                Agent Status
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] text-text-muted">Local-first</span>
                <span className="inline-flex items-center rounded px-1 py-[1px] text-[10px] font-medium text-text-secondary bg-white/5 border border-border-glass">
                  v1.0.0
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 space-y-1 px-3">
        {navigation.map((section) => (
          <div key={section.title} className="mb-4">
            {!collapsed && (
              <div className="px-2.5 mb-1.5">
                <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-muted select-none">
                  {section.title}
                </span>
              </div>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={closeMobile}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-all duration-250 relative",
                        collapsed && "justify-center px-0",
                        isActive
                          ? "bg-accent-primary/10 text-accent-primary border border-accent-primary/15"
                          : "text-text-secondary hover:bg-white/5 hover:text-text-primary border border-transparent"
                      )}
                      title={collapsed ? item.title : undefined}
                      aria-label={collapsed ? item.title : undefined}
                    >
                      {isActive && !collapsed && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-accent-primary rounded-r-full" />
                      )}
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          "shrink-0",
                          collapsed ? "h-4 w-4" : "h-[15px] w-[15px]",
                          isActive
                            ? "text-accent-primary"
                            : "opacity-65 group-hover:opacity-100 transition-opacity duration-250"
                        )}
                      />
                      {!collapsed && (
                        <>
                          <span className="flex-1">{item.title}</span>
                          {item.badge && (
                            <span className="rounded-full bg-danger/20 px-1.5 py-0.5 text-[10px] font-medium text-danger">
                              {item.badge}
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="p-3.5 border-t border-border-glass space-y-3 shrink-0">
        {/* System Health Widget */}
        <div className="glass rounded-lg p-3">
          {!collapsed ? (
            <>
              <div className="text-[11px] font-semibold text-text-secondary mb-1.5">
                System Health
              </div>
              <div className="flex items-baseline gap-1">
                <span className={cn("text-xl font-bold", tone ? tone.text : "text-text-muted")}>
                  {overall !== null ? overall : "—"}
                </span>
                {overall !== null && <span className="text-xs text-text-muted">%</span>}
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <span className={cn("w-1.5 h-1.5 rounded-full", status.dot, connecting && "animate-pulse")} />
                <span className={cn("text-[11px]", status.text)}>{status.label}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-center" title={status.label}>
              <span className={cn("w-1.5 h-1.5 rounded-full", status.dot, connecting && "animate-pulse")} />
            </div>
          )}
        </div>

        {/* User Area */}
        <div className="flex items-center gap-2.5 rounded-lg p-2.5 bg-white/[0.02] border border-border-glass transition-all duration-250 hover:bg-white/[0.04] cursor-pointer shrink-0">
          {collapsed ? (
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-accent-primary/20 to-info/20 border border-border-glass-strong">
              <Activity aria-hidden="true" className="h-4 w-4 text-accent-primary" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-accent-primary/20 to-info/20 border border-border-glass-strong text-xs font-semibold text-accent-primary shrink-0">
                CS
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-text-primary truncate">
                  agent-status
                </div>
                <div className="text-[10px] text-text-muted truncate">
                  Local Instance
                </div>
              </div>
              <span className="text-text-muted text-xs opacity-60">⋯</span>
            </>
          )}
        </div>

        {/* Collapse Toggle — desktop only */}
        <button
          onClick={toggle}
          className="hidden lg:flex items-center justify-center w-full rounded-md p-1.5 text-text-muted transition-colors duration-150 hover:bg-white/5 hover:text-text-primary border border-transparent hover:border-border-glass"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
      </aside>
    </>
  );
}
