"use client";

import { CheckCircle2, Lock } from "lucide-react";
import { useTranslation } from "@/i18n/LocaleProvider";
import { getStageIndex, LOS_STAGE_ORDER } from "@/lib/formatters";
import { cn } from "@/lib/cn";
import type { LosStageId } from "@/types/los";

/**
 * Interactive 11-stage pipeline stepper:
 * Completed/current stages can be inspected freely; future locked stages explain prerequisites.
 */
export function StageStepper11({
  currentStage,
  onSelectStage,
}: {
  currentStage: LosStageId;
  onSelectStage?: (stage: LosStageId, isLocked: boolean) => void;
}) {
  const { t } = useTranslation();
  const currentIndex = getStageIndex(currentStage);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-ink">{t.appOverview.pipelineTitle}</span>
        <span className="font-mono font-bold text-brand tabular-nums">
          {t.common.stepOf
            .replace("{current}", String(currentIndex + 1))
            .replace("{total}", String(LOS_STAGE_ORDER.length))}
        </span>
      </div>

      <div className="no-scrollbar flex items-stretch gap-2 overflow-x-auto pb-1">
        {LOS_STAGE_ORDER.map((stage, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const isLocked = idx > currentIndex;

          return (
            <button
              key={stage}
              type="button"
              onClick={() => onSelectStage?.(stage, isLocked)}
              className={cn(
                "flex min-w-[116px] shrink-0 flex-col items-start justify-between rounded-xl border p-2.5 text-left transition-colors",
                isCurrent
                  ? "border-brand bg-brand-tint/70 shadow-xs"
                  : isDone
                    ? "border-emerald-200 bg-success-tint/60 hover:bg-emerald-100/70"
                    : "border-border bg-surface-subtle/60 text-ink-muted hover:border-border-strong"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold tabular-nums",
                    isCurrent
                      ? "bg-brand text-white"
                      : isDone
                        ? "bg-success text-white"
                        : "bg-surface text-ink-subtle border border-border"
                  )}
                >
                  {isDone ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : isLocked ? (
                    <Lock className="h-3 w-3" />
                  ) : (
                    idx + 1
                  )}
                </span>
                {isCurrent ? (
                  <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
                ) : null}
              </div>
              <span
                className={cn(
                  "mt-2 line-clamp-2 text-[11px] font-semibold leading-tight",
                  isCurrent ? "text-brand" : isDone ? "text-success" : "text-ink-muted"
                )}
              >
                {t.stages[stage]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
