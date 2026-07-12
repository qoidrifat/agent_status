"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Search, X } from "lucide-react";

export interface SortOption {
  value: string;
  label: string;
}

export interface SearchInputProps {
  /** Current search query value */
  value: string;
  /** Called when the search query changes */
  onChange: (value: string) => void;
  /** Placeholder text for the input */
  placeholder?: string;
  /** Class name for the wrapper */
  className?: string;
  /** If true, shows a clear button when value is not empty */
  clearable?: boolean;
  /** Optional sort options rendered as a dropdown */
  sortOptions?: SortOption[];
  /** Current sort value */
  sortValue?: string;
  /** Called when sort changes */
  onSortChange?: (value: string) => void;
  /** Label for the sort dropdown */
  sortLabel?: string;
  /** Compact mode - smaller sizing for tight spaces */
  compact?: boolean;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  className,
  clearable = true,
  sortOptions,
  sortValue,
  onSortChange,
  sortLabel,
  compact = false,
}: SearchInputProps) {
  const inputHeight = compact ? "h-7" : "h-8";
  const iconSize = compact ? "h-3 w-3" : "h-3.5 w-3.5";
  const iconOffset = compact ? "left-2" : "left-2.5";
  const paddingLeft = compact ? "pl-7" : "pl-8";
  const fontSize = compact ? "text-[11px]" : "text-xs";
  const inputWidth = compact ? "w-32" : "w-40 sm:w-48";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {/* Search Input */}
      <div className="relative">
        <Search
          aria-hidden="true"
          className={cn(
            "absolute top-1/2 -translate-y-1/2 text-text-muted",
            iconSize,
            iconOffset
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
            clearable && value ? "pr-7" : "pr-2"
          )}
        />
        {clearable && value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className={cn(
              "absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center rounded text-text-muted hover:text-text-primary transition-colors duration-150",
              compact ? "h-5 w-5" : "h-6 w-6"
            )}
            aria-label="Clear search"
          >
            <X aria-hidden="true" className={iconSize} />
          </button>
        )}
      </div>

      {/* Sort Dropdown */}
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
              inputHeight,
              fontSize,
              "px-2"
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
    </div>
  );
}
