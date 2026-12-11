"use client";

import { ArrowLeft, Loader2, WifiOff } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { cn } from "@/lib/cn";

type StepShellProps = {
  title: string;
  stepNumber?: number;
  totalSteps?: number;
  stepLabel?: string;
  onBack?: () => void;
  backLabel?: string;
  headerAction?: React.ReactNode;
  isOffline?: boolean;
  offlineLabel?: string;
  ctaLabel?: string;
  ctaDisabled?: boolean;
  ctaLoading?: boolean;
  ctaVariant?: "brand" | "success";
  ctaHelperText?: string;
  onCtaClick?: () => void;
  ctaFormSubmit?: boolean;
  secondaryLabel?: string;
  onSecondaryClick?: () => void;
  hideFooter?: boolean;
  children: React.ReactNode;
};

/**
 * Shared mobile thumb-zone shell (360-430px) anchoring a sticky header with progress bar,
 * optional offline banner, scrollable content body, and sticky bottom 52px primary CTA.
 */
export function StepShell({
  title,
  stepNumber,
  totalSteps,
  stepLabel,
  onBack,
  backLabel = "Back",
  headerAction,
  isOffline = false,
  offlineLabel = "Offline mode · drafts saved locally",
  ctaLabel,
  ctaDisabled = false,
  ctaLoading = false,
  ctaVariant = "brand",
  ctaHelperText,
  onCtaClick,
  ctaFormSubmit = false,
  secondaryLabel,
  onSecondaryClick,
  hideFooter = false,
  children,
}: StepShellProps) {
  const showProgress =
    typeof stepNumber === "number" &&
    typeof totalSteps === "number" &&
    totalSteps > 0;
  const pct = showProgress ? Math.min(100, Math.round((stepNumber / totalSteps) * 100)) : 0;

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
        <div className="flex h-14 items-center justify-between gap-2 px-3">
          <div className="flex min-w-0 items-center gap-1.5">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                aria-label={backLabel}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink transition-colors hover:bg-surface-subtle active:scale-95"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{title}</p>
              {stepLabel ? (
                <p className="font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                  {stepLabel}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {headerAction}
            <LanguageSwitcher size="compact" />
          </div>
        </div>

        {showProgress ? (
          <div
            role="progressbar"
            aria-label={stepLabel ?? `Step ${stepNumber} of ${totalSteps}`}
            aria-valuemin={1}
            aria-valuemax={totalSteps}
            aria-valuenow={stepNumber}
            className="h-[3px] w-full bg-surface-subtle"
          >
            <div
              className="h-full bg-brand transition-[width] duration-200 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        ) : null}

        {isOffline ? (
          <div
            role="status"
            className="flex items-center justify-center gap-1.5 border-t border-amber-200 bg-warning-tint px-3 py-1.5 text-[11px] font-semibold text-warning"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{offlineLabel}</span>
          </div>
        ) : null}
      </header>

      <div className="flex-1 px-4 pt-4 pb-6">{children}</div>

      {!hideFooter && ctaLabel ? (
        <footer className="sticky bottom-0 z-25 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur-xs">
          {ctaHelperText && ctaDisabled ? (
            <p className="mb-2 text-center text-[11px] font-medium text-ink-muted">
              {ctaHelperText}
            </p>
          ) : null}

          <button
            type={ctaFormSubmit ? "submit" : "button"}
            disabled={ctaDisabled || ctaLoading}
            onClick={!ctaFormSubmit ? onCtaClick : undefined}
            className={cn(
              "flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-4 text-base font-bold text-white shadow-xs transition-colors active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45",
              ctaVariant === "success"
                ? "bg-success hover:bg-emerald-800"
                : "bg-brand hover:bg-brand-dark"
            )}
          >
            {ctaLoading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
            <span>{ctaLabel}</span>
          </button>

          {secondaryLabel && onSecondaryClick ? (
            <button
              type="button"
              onClick={onSecondaryClick}
              className="mt-2 flex min-h-[44px] w-full items-center justify-center rounded-xl text-xs font-semibold text-ink-muted hover:bg-surface-subtle hover:text-ink"
            >
              {secondaryLabel}
            </button>
          ) : null}
        </footer>
      ) : null}
    </div>
  );
}
