"use client";

import { CheckCircle2, ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

type OptionCardBaseProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  metaRight?: string;
  badge?: string;
  badgeTone?: "brand" | "success" | "warning" | "neutral";
  selected?: boolean;
  className?: string;
};

type OptionCardRadioProps = OptionCardBaseProps & {
  mode: "radio";
  name: string;
  value: string;
  onSelect: () => void;
};

type OptionCardActionProps = OptionCardBaseProps & {
  mode: "action";
  onClick: () => void;
};

const BADGE_CLASSES = {
  brand: "bg-brand-tint text-brand border-blue-200",
  success: "bg-success-tint text-success border-emerald-200",
  warning: "bg-warning-tint text-warning border-amber-200",
  neutral: "bg-surface-subtle text-ink-muted border-border",
};

/**
 * Tactile single-tap card (`>= 60px` touch target) obeying concentric outer/inner radius geometry.
 * Supports semantic native `<input type="radio">` groups or immediate tap action cards.
 */
export function OptionCard(props: OptionCardRadioProps | OptionCardActionProps) {
  const {
    icon: Icon,
    title,
    description,
    metaRight,
    badge,
    badgeTone = "brand",
    selected = false,
    className,
  } = props;

  const inner = (
    <div className="flex w-full items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {Icon ? (
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors",
              selected ? "bg-brand text-white" : "bg-surface-subtle text-brand"
            )}
          >
            <Icon className="h-5 w-5" strokeWidth={selected ? 2.2 : 1.8} aria-hidden="true" />
          </span>
        ) : null}

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-bold text-ink">{title}</span>
            {badge ? (
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                  BADGE_CLASSES[badgeTone]
                )}
              >
                {badge}
              </span>
            ) : null}
          </div>
          {description ? (
            <p className="mt-0.5 text-xs leading-snug text-ink-muted">{description}</p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {metaRight ? (
          <span className="font-mono text-[11px] font-semibold text-ink-muted tabular-nums">
            {metaRight}
          </span>
        ) : null}
        {props.mode === "radio" ? (
          <span
            aria-hidden="true"
            className={cn(
              "flex h-6 w-6 items-center justify-center rounded-full border transition-colors",
              selected
                ? "border-brand bg-brand text-white"
                : "border-border-strong bg-surface"
            )}
          >
            {selected ? <CheckCircle2 className="h-4 w-4" /> : null}
          </span>
        ) : (
          <ChevronRight className="h-5 w-5 text-ink-subtle" aria-hidden="true" />
        )}
      </div>
    </div>
  );

  const shellClass = cn(
    "block w-full min-h-[64px] cursor-pointer rounded-2xl border p-3.5 text-left transition-all duration-150 [-webkit-tap-highlight-color:transparent] active:scale-[0.99]",
    selected
      ? "border-brand bg-brand-tint/40 shadow-xs"
      : "border-border bg-surface hover:border-border-strong",
    "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-strong",
    className
  );

  if (props.mode === "radio") {
    return (
      <label className={shellClass}>
        <input
          type="radio"
          name={props.name}
          value={props.value}
          checked={selected}
          onChange={props.onSelect}
          className="sr-only"
        />
        {inner}
      </label>
    );
  }

  return (
    <button type="button" onClick={props.onClick} className={shellClass}>
      {inner}
    </button>
  );
}
