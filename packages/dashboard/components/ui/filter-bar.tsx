"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

export interface SortOption {
  value: string;
  label: string;
}

export interface FilterBarProps {
  // Search
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;

  // Filter buttons (optional)
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (value: string) => void;

  // Sort dropdown (optional)
  sortOptions?: SortOption[];
  sortValue?: string;
  onSortChange?: (value: string) => void;
  sortLabel?: string;

  // Count display
  totalCount: number;
  filteredCount: number;
  countLabel?: string;

  // Appearance
  compact?: boolean;
  className?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function FilterBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Search...",

  filters,
  activeFilter,
  onFilterChange,

  sortOptions,
  sortValue,
  onSortChange,
  sortLabel,

  totalCount,
  filteredCount,
  countLabel = "of",

  compact = false,
  className,
}: FilterBarProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-slate-card p-3",
        className,
      )}
    >
      {/* Left side: filter buttons + count */}
      <div className="flex items-center gap-3">
        {filters && onFilterChange && (
          <div className="flex gap-1">
            {filters.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => onFilterChange(f.value)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150",
                  activeFilter === f.value
                    ? "bg-accent-primary/15 text-accent-primary"
                    : "text-text-secondary hover:text-text-primary hover:bg-white/[0.04]",
                )}
              >
                {f.label}
                {f.count !== undefined && (
                  <span
                    className={cn(
                      "ml-0.5 rounded-sm px-1 py-0.5 text-[10px] tabular-nums",
                      activeFilter === f.value
                        ? "bg-accent-primary/20 text-accent-primary"
                        : "bg-slate-dark text-text-muted",
                    )}
                  >
                    {f.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Count indicator */}
        <span className="text-xs text-text-muted whitespace-nowrap tabular-nums">
          <span className="font-medium text-text-secondary">{filteredCount}</span>
          {" "}{countLabel}{" "}
          <span className="text-text-muted">{totalCount}</span>
        </span>
      </div>

      {/* Right side: sort + search */}
      <div className="flex items-center gap-2">
        {/* Sort dropdown */}
        {sortOptions && onSortChange && (
          <div className="flex items-center gap-1.5">
            {sortLabel && (
              <span className="hidden text-xs text-text-muted sm:inline">
                {sortLabel}
              </span>
            )}
            <select
              value={sortValue}
              onChange={(e) => onSortChange(e.target.value)}
              className={cn(
                "rounded-md border border-border-subtle bg-slate-dark text-text-secondary focus:border-accent-primary focus:outline-none",
                compact ? "h-7 text-[11px] px-2" : "h-8 text-xs px-2",
              )}
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Search input */}
        <SearchInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          compact={compact}
        />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Internal SearchInput — same UX as the standalone component but kept inline
// to avoid circular imports and keep FilterBar self-contained.
// ---------------------------------------------------------------------------

interface SearchInputInnerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  compact?: boolean;
}

function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  compact = false,
}: SearchInputInnerProps) {
  const inputHeight = compact ? "h-7" : "h-8";
  const iconSize = compact ? "h-3 w-3" : "h-3.5 w-3.5";
  const iconOffset = compact ? "left-2" : "left-2.5";
  const paddingLeft = compact ? "pl-7" : "pl-8";
  const fontSize = compact ? "text-[11px]" : "text-xs";
  const inputWidth = compact ? "w-32" : "w-40 sm:w-48";

  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className={cn(
          "absolute top-1/2 -translate-y-1/2 text-text-muted",
          iconSize,
          iconOffset,
        )}
      />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "rounded-md border border-border-subtle bg-slate-dark text-text-primary placeholder:text-text-muted focus:border-accent-primary focus:outline-none",
          inputHeight,
          paddingLeft,
          fontSize,
          inputWidth,
          value ? "pr-7" : "pr-2",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className={cn(
            "absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center rounded text-text-muted hover:text-text-primary transition-colors duration-150",
            compact ? "h-5 w-5" : "h-6 w-6",
          )}
          aria-label="Clear search"
        >
          <X aria-hidden="true" className={iconSize} />
        </button>
      )}
    </div>
  );
}
