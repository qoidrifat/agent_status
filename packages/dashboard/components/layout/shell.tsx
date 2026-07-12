"use client";

import { Sidebar } from "@/components/layout/sidebar";
import { useSidebarStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function Shell({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebarStore();

  return (
    <div className="relative h-screen flex flex-col bg-bg-deep">
      {/* Ambient background */}
      <div className="ambient-bg" />

      <Sidebar />
      <main
        className={cn(
          "relative z-10 h-full flex flex-col transition-all duration-300 pl-0",
          collapsed ? "lg:pl-16" : "lg:pl-[232px]"
        )}
      >
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
