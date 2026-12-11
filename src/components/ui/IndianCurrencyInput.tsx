"use client";

import { AlertCircle } from "lucide-react";
import { useTranslation } from "@/i18n/LocaleProvider";
import { amountToIndianWords, formatInr } from "@/lib/formatters";
import { cn } from "@/lib/cn";

type IndianCurrencyInputProps = {
  id: string;
  label: string;
  value: number;
  onChange: (next: number) => void;
  required?: boolean;
  error?: string;
  placeholder?: string;
  onBlur?: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
};

/**
 * Accessible rupee currency input using `type="text" inputMode="numeric"` (per WCAG form best practices),
 * linked error descriptions via `aria-describedby`, `aria-invalid`, and live Indian wording.
 */
export function IndianCurrencyInput({
  id,
  label,
  value,
  onChange,
  required,
  error,
  placeholder = "6,00,000",
  onBlur,
  inputRef,
}: IndianCurrencyInputProps) {
  const { locale } = useTranslation();
  const words = value > 0 ? amountToIndianWords(value, locale) : "";
  const hintId = `${id}-hint`;
  const displayValue = value > 0 ? new Intl.NumberFormat("en-IN").format(value) : "";

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required ? (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <div className="relative">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-base font-semibold text-ink-muted"
        >
          ₹
        </span>
        <input
          ref={inputRef}
          id={id}
          name={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required={required}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={hintId}
          value={displayValue}
          placeholder={placeholder}
          onBlur={onBlur}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
            const parsed = digits ? Number(digits) : 0;
            onChange(Number.isFinite(parsed) ? parsed : 0);
          }}
          className={cn(
            "min-h-[50px] w-full rounded-xl border bg-surface pr-3.5 pl-8 text-lg font-semibold text-ink tabular-nums transition-colors",
            error ? "border-danger bg-danger-tint/30" : "border-border-strong focus:border-brand"
          )}
        />
      </div>
      <div id={hintId} className="mt-1.5 flex items-center justify-between gap-2 text-xs">
        {error ? (
          <span className="inline-flex items-center gap-1 font-medium text-danger">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
        ) : words ? (
          <span className="font-semibold text-brand">
            {formatInr(value)} · {words}
          </span>
        ) : (
          <span className="text-ink-subtle">INR</span>
        )}
      </div>
    </div>
  );
}
