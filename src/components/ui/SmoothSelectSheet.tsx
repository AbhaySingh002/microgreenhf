"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { cn } from "@/lib/cn";

export type SmoothSelectOption<T extends string = string> = {
  value: T;
  label: string;
  subtitle?: string;
  badge?: string;
  searchKeywords?: string;
};

type SmoothSelectSheetProps<T extends string = string> = {
  id: string;
  label: string;
  placeholder?: string;
  value: T;
  options: SmoothSelectOption<T>[];
  onChange: (value: T) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  required?: boolean;
  error?: string;
  disabled?: boolean;
  sheetTitle?: string;
  helperText?: string;
};

/**
 * Mobile-first accessible dropdown that opens a smooth BottomSheet picker with instant
 * search filtering, structured ID/name metadata, and >= 48px touch targets.
 */
export function SmoothSelectSheet<T extends string = string>({
  id,
  label,
  placeholder = "Select an option",
  value,
  options,
  onChange,
  searchable = false,
  searchPlaceholder = "Search by name or ID…",
  required = false,
  error,
  disabled = false,
  sheetTitle,
  helperText,
}: SmoothSelectSheetProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const haystack = `${opt.label} ${opt.subtitle ?? ""} ${opt.badge ?? ""} ${
        opt.searchKeywords ?? ""
      }`.toLowerCase();
      return haystack.includes(q);
    });
  }, [options, query]);

  const handleOpen = () => {
    if (disabled) return;
    setQuery("");
    setOpen(true);
  };

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-ink">
        {label} {required ? <span className="text-danger">*</span> : null}
      </label>

      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={handleOpen}
        className={cn(
          "flex min-h-[50px] w-full items-center justify-between gap-2.5 rounded-xl border bg-surface px-3.5 py-2 text-left transition-all duration-150",
          disabled
            ? "cursor-not-allowed bg-surface-subtle/70 opacity-75"
            : "active:scale-[0.995] hover:border-brand/50",
          error
            ? "border-danger"
            : open
              ? "border-brand ring-2 ring-brand/15"
              : "border-border-strong"
        )}
      >
        <div className="min-w-0 flex-1">
          {selected ? (
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="truncate text-base font-medium text-ink">{selected.label}</span>
                {selected.badge ? (
                  <span className="shrink-0 rounded-md bg-brand-tint px-1.5 py-0.5 font-mono text-[10px] font-bold text-brand">
                    {selected.badge}
                  </span>
                ) : null}
              </div>
              {selected.subtitle ? (
                <span className="truncate text-[11px] text-ink-muted">{selected.subtitle}</span>
              ) : null}
            </div>
          ) : (
            <span className="text-base text-ink-subtle">{placeholder}</span>
          )}
        </div>

        <ChevronDown
          className={cn(
            "h-4.5 w-4.5 shrink-0 text-ink-muted transition-transform duration-200",
            open && "rotate-180 text-brand"
          )}
        />
      </button>

      {helperText && !error ? (
        <p className="mt-1 text-[11px] text-ink-muted">{helperText}</p>
      ) : null}
      {error ? <p className="mt-1 text-xs font-medium text-danger">{error}</p> : null}

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title={sheetTitle ?? label}
        subtitle={selected ? `${selected.label}${selected.badge ? ` · ${selected.badge}` : ""}` : undefined}
      >
        <div className="space-y-3">
          {searchable ? (
            <div className="relative">
              <Search className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 text-ink-subtle" />
              <input
                type="search"
                aria-label={searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface-subtle/50 pr-10 pl-10 text-base text-ink focus:border-brand focus:bg-surface"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          ) : null}

          <div
            role="listbox"
            aria-label={label}
            className="max-h-[48dvh] space-y-1.5 overflow-y-auto overscroll-contain pr-0.5"
          >
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface-subtle p-4 text-center text-xs text-ink-muted">
                No matching records for &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.99]",
                      isSelected
                        ? "border-brand bg-brand-tint/45 shadow-xs"
                        : "border-border bg-surface hover:bg-surface-subtle"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "text-sm font-semibold",
                            isSelected ? "text-brand-strong" : "text-ink"
                          )}
                        >
                          {opt.label}
                        </span>
                        {opt.badge ? (
                          <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-muted border border-border">
                            {opt.badge}
                          </span>
                        ) : null}
                      </div>
                      {opt.subtitle ? (
                        <p className="mt-0.5 text-xs text-ink-muted">{opt.subtitle}</p>
                      ) : null}
                    </div>

                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors",
                        isSelected
                          ? "border-brand bg-brand text-white"
                          : "border-border-strong bg-surface"
                      )}
                    >
                      {isSelected ? <Check className="h-3.5 w-3.5" /> : null}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
