"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { useSidebarStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Shell({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebarStore();

  return (
    <div className="relative h-screen flex flex-col bg-[#060a13]">
      {/* Ambient background */}
      <div className="ambient-bg" />

      <Sidebar />
      <main
        className={cn(
          "relative z-10 h-full flex flex-col transition-all duration-300",
          collapsed ? "pl-16" : "pl-[232px]"
        )}
      >
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
