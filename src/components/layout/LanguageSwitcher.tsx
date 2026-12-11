"use client";

import { motion } from "motion/react";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import type { Locale } from "@/types/los";

const LOCALE_OPTIONS: { code: Locale; label: string; nativeTitle: string }[] = [
  { code: "en", label: "EN", nativeTitle: "English" },
  { code: "hi", label: "हिं", nativeTitle: "हिन्दी" },
  { code: "mr", label: "मरा", nativeTitle: "मराठी" },
];

type LanguageSwitcherProps = {
  size?: "compact" | "comfortable";
  idPrefix?: string;
  className?: string;
};

/** Persistent 3-language toggle (English / Hindi / Marathi) with shared Motion indicator. */
export function LanguageSwitcher({
  size = "compact",
  idPrefix = "lang",
  className,
}: LanguageSwitcherProps) {
  const { locale, setLocale } = useTranslation();

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cn(
        "inline-flex items-center rounded-lg border border-border bg-surface-subtle p-0.5",
        className
      )}
    >
      {LOCALE_OPTIONS.map((opt) => {
        const active = locale === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLocale(opt.code)}
            title={opt.nativeTitle}
            aria-pressed={active}
            className={cn(
              "relative z-10 rounded-md font-medium transition-colors select-none",
              size === "comfortable"
                ? "min-h-[44px] px-3.5 text-sm"
                : "min-h-[32px] px-2.5 text-xs",
              active ? "text-brand-ink" : "text-ink-muted hover:text-ink"
            )}
          >
            {active ? (
              <motion.span
                layoutId={`${idPrefix}-pill`}
                transition={{ type: "spring", stiffness: 460, damping: 34 }}
                className="absolute inset-0 -z-10 rounded-md bg-brand shadow-xs"
              />
            ) : null}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
