"use client";

import { AlertTriangle, CheckCircle2, Pencil } from "lucide-react";

export type ReadOnlyFieldRow = {
  label: string;
  value: string;
  mono?: boolean;
  missingActionLabel?: string;
  onMissingAction?: () => void;
};

type ReadOnlySummaryCardProps = {
  badgeLabel: string;
  title: string;
  rows: ReadOnlyFieldRow[];
  editLabel: string;
  onEdit: () => void;
  missingWarning?: string;
};

/**
 * Authoritative compact read-only summary card for DigiLocker/OCR data with a single Edit icon
 * and inline missing-address warning slot (`VerifiedCard`).
 */
export function ReadOnlySummaryCard({
  badgeLabel,
  title,
  rows,
  editLabel,
  onEdit,
  missingWarning,
}: ReadOnlySummaryCardProps) {
  return (
    <div className="rounded-2xl border border-success/35 bg-success-tint/30 p-3.5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-success/20 bg-surface px-2.5 py-0.5 text-[10px] font-bold text-success">
            <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{badgeLabel}</span>
          </div>
          <h2 className="mt-1.5 truncate text-sm font-bold text-ink">{title}</h2>
        </div>

        <button
          type="button"
          onClick={onEdit}
          aria-label={editLabel}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-brand shadow-xs transition-colors hover:bg-brand-tint/30 active:scale-95"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{editLabel}</span>
        </button>
      </div>

      {missingWarning ? (
        <div
          role="alert"
          className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-warning-tint px-3 py-2 text-xs font-semibold text-warning"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{missingWarning}</span>
        </div>
      ) : null}

      <dl className="mt-3 space-y-2.5 rounded-xl border border-border/70 bg-surface p-3 text-xs">
        {rows.map((row) => {
          const isEmpty = !row.value.trim();
          return (
            <div key={row.label} className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <dt className="text-[11px] font-medium text-ink-muted">{row.label}</dt>
                <dd
                  className={`mt-0.5 break-words font-semibold ${
                    isEmpty
                      ? "text-warning"
                      : row.mono
                        ? "font-mono text-ink tabular-nums"
                        : "text-ink"
                  }`}
                >
                  {isEmpty ? "Missing" : row.value}
                </dd>
              </div>
              {row.missingActionLabel && row.onMissingAction ? (
                <button
                  type="button"
                  onClick={row.onMissingAction}
                  className="min-h-[44px] shrink-0 rounded-lg border border-brand/30 bg-brand-tint/40 px-3 text-[11px] font-bold text-brand hover:bg-brand-tint"
                >
                  {row.missingActionLabel}
                </button>
              ) : null}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
