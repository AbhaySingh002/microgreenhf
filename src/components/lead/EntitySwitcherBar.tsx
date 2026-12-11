"use client";

import { Plus, User, Users } from "lucide-react";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import type { CoApplicantDraft } from "@/types/los";

type EntitySwitcherBarProps = {
  primaryName: string;
  coApplicants: CoApplicantDraft[];
  activeEntityId: "primary" | string;
  onSelectEntity: (entityId: "primary" | string) => void;
  onAddCoApplicant: () => void;
};

/**
 * Sticky horizontal entity switcher rail allowing officers to toggle between Primary Applicant
 * and Co-Applicants cleanly without duplicating screens.
 */
export function EntitySwitcherBar({
  primaryName,
  coApplicants,
  activeEntityId,
  onSelectEntity,
  onAddCoApplicant,
}: EntitySwitcherBarProps) {
  const { t } = useTranslation();

  return (
    <div className="sticky top-[94px] z-20 border-b border-border bg-surface/95 px-3.5 py-2 backdrop-blur-xs">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => onSelectEntity("primary")}
          className={cn(
            "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors",
            activeEntityId === "primary"
              ? "border-brand bg-brand text-white"
              : "border-border bg-surface-subtle text-ink hover:border-brand/40"
          )}
        >
          <User className="h-3.5 w-3.5" />
          <span className="max-w-[140px] truncate">
            {t.leadHub.entityPrimary}: {primaryName || "Applicant"}
          </span>
        </button>

        {coApplicants.map((co) => (
          <button
            key={co.id}
            type="button"
            onClick={() => onSelectEntity(co.id)}
            className={cn(
              "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors",
              activeEntityId === co.id
                ? "border-brand bg-brand text-white"
                : "border-border bg-surface-subtle text-ink hover:border-brand/40"
            )}
          >
            <Users className="h-3.5 w-3.5" />
            <span className="max-w-[130px] truncate">{co.name}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={onAddCoApplicant}
          className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full border border-dashed border-brand/50 bg-brand-tint/30 px-3 text-xs font-bold text-brand hover:bg-brand-tint/55"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t.leadHub.entityAddCoApp}</span>
        </button>
      </div>
    </div>
  );
}
