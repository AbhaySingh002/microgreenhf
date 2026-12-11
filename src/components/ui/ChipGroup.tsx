"use client";

import { cn } from "@/lib/cn";

export type ChipOption<T extends string = string> = {
  value: T;
  label: string;
  badge?: string;
};

type ChipGroupProps<T extends string = string> = {
  name: string;
  legend: string;
  options: ChipOption<T>[];
  value: T;
  onChange: (next: T) => void;
  columns?: "wrap" | 2 | 3 | 4;
};

/** Accessible visual chip / segmented radio selector (`>= 44px` touch target). */
export function ChipGroup<T extends string = string>({
  name,
  legend,
  options,
  value,
  onChange,
  columns = "wrap",
}: ChipGroupProps<T>) {
  const layoutClass =
    columns === "wrap"
      ? "flex flex-wrap gap-2"
      : columns === 2
        ? "grid grid-cols-2 gap-2"
        : columns === 3
          ? "grid grid-cols-3 gap-2"
          : "grid grid-cols-2 min-[360px]:grid-cols-4 gap-2";

  return (
    <fieldset className="space-y-1.5">
      <legend className="text-xs font-bold text-ink-muted">{legend}</legend>
      <div className={layoutClass}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <label
              key={opt.value}
              className={cn(
                "flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-center text-xs font-semibold transition-colors [-webkit-tap-highlight-color:transparent] active:scale-[0.98]",
                active
                  ? "border-brand bg-brand-tint text-brand-strong shadow-2xs"
                  : "border-border bg-surface text-ink-muted hover:border-border-strong hover:text-ink",
                "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-strong"
              )}
            >
              <input
                type="radio"
                name={name}
                value={opt.value}
                checked={active}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span>{opt.label}</span>
              {opt.badge ? (
                <span className="rounded-md bg-surface px-1.5 py-0.5 text-[10px] font-bold text-brand">
                  {opt.badge}
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
