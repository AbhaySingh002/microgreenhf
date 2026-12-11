import { Flame, Snowflake, SunMedium, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";
import type { LeadTemperature } from "@/types/los";

export function TemperatureBadge({
  nature,
  label,
}: {
  nature: LeadTemperature;
  label: string;
}) {
  const styles =
    nature === "hot"
      ? "bg-danger-tint text-danger border-red-200"
      : nature === "warm"
        ? "bg-warning-tint text-warning border-amber-200"
        : "bg-brand-tint text-brand border-blue-200";
  const Icon = nature === "hot" ? Flame : nature === "warm" ? SunMedium : Snowflake;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
        styles
      )}
    >
      <Icon className="h-3 w-3" />
      <span>{label}</span>
    </span>
  );
}

export function StatusChip({
  variant,
  label,
}: {
  variant: "success" | "warning" | "danger" | "brand" | "neutral";
  label: string;
}) {
  const map = {
    success: "bg-success-tint text-success border-emerald-200",
    warning: "bg-warning-tint text-warning border-amber-200",
    danger: "bg-danger-tint text-danger border-red-200",
    brand: "bg-brand-tint text-brand border-blue-200",
    neutral: "bg-surface-subtle text-ink-muted border-border",
  };
  const Icon =
    variant === "success"
      ? CheckCircle2
      : variant === "warning" || variant === "danger"
        ? AlertTriangle
        : Clock;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
        map[variant]
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{label}</span>
    </span>
  );
}
