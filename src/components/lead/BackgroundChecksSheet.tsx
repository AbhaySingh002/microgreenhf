"use client";

import { AlertTriangle, CheckCircle2, Clock3, MapPin, ShieldCheck } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import type { BranchOfficeOption } from "@/lib/leadCatalog";
import type { DncConsentLog, PincodeMeta } from "@/types/los";

type BackgroundChecksSheetProps = {
  open: boolean;
  onClose: () => void;
  phone: string;
  dedupe: { duplicate: boolean; matchingLeadName?: string; matchingLeadNo?: string };
  pincodeMeta: PincodeMeta | null;
  branch: BranchOfficeOption;
  dncLog: DncConsentLog | null;
};

/**
 * Non-blocking slide-up drawer surfacing silent backend validations
 * (Dedupe, Pincode Serviceability, Branch Geo-Lock, DNC Readiness) without page redirects.
 */
export function BackgroundChecksSheet({
  open,
  onClose,
  phone,
  dedupe,
  pincodeMeta,
  branch,
  dncLog,
}: BackgroundChecksSheetProps) {
  const { t } = useTranslation();

  const rows = [
    {
      id: "dedupe",
      label: t.leadHub.checksDedupeLabel,
      detail: !phone
        ? "Waiting for 10-digit mobile number"
        : dedupe.duplicate
          ? `${t.leadIntake.dedupeMatchPrefix} ${dedupe.matchingLeadName} (${dedupe.matchingLeadNo})`
          : `${t.leadIntake.dedupeClear} (+91 ${phone})`,
      state: !phone ? "pending" : dedupe.duplicate ? "warn" : "ok",
    },
    {
      id: "pincode",
      label: t.leadHub.checksPinLabel,
      detail: !pincodeMeta
        ? "Enter 6-digit pincode to auto-resolve cluster"
        : pincodeMeta.serviceable
          ? `${pincodeMeta.city}, ${pincodeMeta.state} · ${pincodeMeta.zone} Zone`
          : `${pincodeMeta.city} · ${t.leadHub.pincodeOutOfArea}`,
      state: !pincodeMeta ? "pending" : pincodeMeta.serviceable ? "ok" : "warn",
    },
    {
      id: "geo",
      label: t.leadHub.checksGeoLabel,
      detail: `${branch.name} · GPS ${branch.lat}° N, ${branch.lng}° E`,
      state: "ok" as const,
    },
    {
      id: "dnd",
      label: t.leadHub.checksDndLabel,
      detail: dncLog
        ? `${dncLog.otpRef} · ${dncLog.acceptedAt}`
        : "Pending scroll-to-bottom DNC override & OTP",
      state: dncLog ? ("ok" as const) : ("pending" as const),
    },
  ];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.leadHub.checksSheetTitle}
      subtitle={t.leadHub.hubSubtitle}
    >
      <div className="space-y-2.5">
        {rows.map((row) => (
          <div
            key={row.id}
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-3.5",
              row.state === "ok"
                ? "border-success/25 bg-success-tint/30"
                : row.state === "warn"
                  ? "border-warning/35 bg-warning-tint/35"
                  : "border-border bg-surface-subtle/50"
            )}
          >
            <div className="mt-0.5 shrink-0">
              {row.state === "ok" ? (
                row.id === "geo" ? (
                  <MapPin className="h-4.5 w-4.5 text-success" />
                ) : (
                  <CheckCircle2 className="h-4.5 w-4.5 text-success" />
                )
              ) : row.state === "warn" ? (
                <AlertTriangle className="h-4.5 w-4.5 text-warning" />
              ) : (
                <Clock3 className="h-4.5 w-4.5 text-ink-muted" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-ink">{row.label}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">{row.detail}</p>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={onClose}
          className="mt-2 flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <ShieldCheck className="h-4 w-4" />
          <span>{t.common.ok}</span>
        </button>
      </div>
    </BottomSheet>
  );
}
