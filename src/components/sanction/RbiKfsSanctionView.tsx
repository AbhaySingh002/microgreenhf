"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, FileText, Info, ShieldCheck } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { calculateEmi, formatInr, getStageIndex } from "@/lib/formatters";
import { STAGE_STATUS_LABELS } from "@/lib/stageMachine";

export function RbiKfsSanctionView({ appId }: { appId: string }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { getAppById, updateApplication } = useLosStore();
  const app = getAppById(appId);
  const [ackChecked, setAckChecked] = useState(Boolean(app?.kfs.borrowerAcknowledged));

  if (!app) {
    return (
      <div className="min-h-full bg-canvas">
        <AppHeader backHref="/applications" title={t.sanction.kfsTitle} />
        <div className="p-6 text-center text-sm text-ink-muted">{t.common.noData}</div>
      </div>
    );
  }

  const { kfs } = app;
  const stageIdx = getStageIndex(app.stage);
  const isSanctionUnlocked = stageIdx >= getStageIndex("sanction");
  const baseEmi = calculateEmi(kfs.sanctionedAmount, kfs.roiPct, kfs.tenureMonths);
  const plus25Emi = calculateEmi(kfs.sanctionedAmount, kfs.roiPct + 0.25, kfs.tenureMonths);

  const handleAcceptKfs = () => {
    if (!ackChecked || !isSanctionUnlocked) return;
    updateApplication(app.id, (prev) => {
      const nextIdx = getStageIndex("post_sanction");
      const currIdx = getStageIndex(prev.stage);
      const nextStage = currIdx < nextIdx ? "post_sanction" : prev.stage;
      return {
        ...prev,
        stage: nextStage,
        statusLabel: STAGE_STATUS_LABELS[nextStage],
        kfs: {
          ...prev.kfs,
          borrowerAcknowledged: true,
          acknowledgedAt: prev.kfs.acknowledgedAt ?? "Just now",
        },
        documents: prev.documents.map((d) =>
          d.id === "doc-kfs" ? { ...d, status: "verified", fileName: "signed_kfs_rbi.pdf" } : d
        ),
      };
    });
    router.push(`/applications/${app.id}/post-sanction`);
  };

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader
        backHref={`/applications/${app.id}`}
        title={t.sanction.kfsTitle}
        subtitle={`#${app.shortNo} · ${app.applicantName}`}
      />

      <div className="flex-1 space-y-3.5 px-3.5 pt-3.5 pb-24">
        {!isSanctionUnlocked ? (
          <div className="rounded-2xl border border-amber-200 bg-warning-tint p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-bold text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t.appOverview.stageLockedTitle}</span>
            </p>
            <p className="mt-1 text-ink-muted">{t.appOverview.stageLockedDesc}</p>
            <Link
              href={`/applications/${app.id}/workspace`}
              className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-3 font-semibold text-white"
            >
              <span>{t.dashboard.ctaTasks}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        {/* Regulatory Header + Vernacular Borrower Switch */}
        <section className="rounded-2xl border border-blue-200 bg-brand-tint/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusChip variant="brand" label={t.sanction.rbiMandateBadge} />
            <LanguageSwitcher idPrefix="kfs" size="comfortable" />
          </div>
          <h1 className="mt-2.5 text-base font-bold text-ink">{t.sanction.kfsTitle}</h1>
          <p className="mt-0.5 text-xs text-ink-muted">{t.sanction.kfsSubtitle}</p>
        </section>

        {/* Core Sanction Terms */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-surface-subtle p-3">
              <span className="text-ink-muted">{t.sanction.sanctionedAmount}</span>
              <p className="mt-0.5 text-lg font-bold text-ink tabular-nums">
                {formatInr(kfs.sanctionedAmount)}
              </p>
            </div>
            <div className="rounded-xl bg-brand-tint/60 p-3">
              <span className="text-brand">{t.sanction.monthlyEmi}</span>
              <p className="mt-0.5 text-lg font-bold text-brand tabular-nums">
                {formatInr(baseEmi)}
              </p>
            </div>
          </div>

          <div className="mt-3.5 space-y-2.5 border-t border-border pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">{t.sanction.tenure}</span>
              <span className="font-semibold text-ink tabular-nums">
                {kfs.tenureMonths} mo ({(kfs.tenureMonths / 12).toFixed(1)} yrs)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">{t.sanction.interestRate}</span>
              <span className="font-bold text-ink tabular-nums">{kfs.roiPct}% p.a.</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ink-muted">{t.sanction.benchmarkSpread}</span>
              <span className="font-mono text-[11px] font-semibold text-ink tabular-nums">
                {kfs.benchmarkName} ({kfs.benchmarkPct}%) + {kfs.spreadPct}%
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-surface-subtle px-2.5 py-1.5">
              <span className="text-ink-muted">{t.sanction.rateSensitivity}</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatInr(plus25Emi)} (+{formatInr(plus25Emi - baseEmi)}/mo)
              </span>
            </div>
          </div>
        </section>

        {/* Itemized Fees & True APR */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <h2 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold text-ink">
            <FileText className="h-4 w-4 text-brand" />
            <span>{t.sanction.feesHeading}</span>
          </h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.sanction.processingFee}</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatInr(kfs.processingFee)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.sanction.legalTechFee}</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatInr(kfs.legalTechFee)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.sanction.cersaiFee}</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatInr(kfs.cersaiFee)}
              </span>
            </div>
          </div>

          <div className="mt-3 rounded-xl border border-emerald-200 bg-success-tint/60 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-success">{t.sanction.aprLabel}</span>
              <span className="font-mono text-lg font-bold text-success tabular-nums">
                {kfs.aprPct}% p.a.
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted">{t.sanction.aprNote}</p>
          </div>
        </section>

        {/* RBI Borrower Protections */}
        <section className="space-y-2 rounded-2xl border border-border bg-surface p-4 shadow-xs text-xs">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <div>
              <p className="font-semibold text-ink">
                {t.sanction.coolingOffLabel}: {kfs.coolingOffDays} {t.sanction.daysUnit}
              </p>
              <p className="text-ink-muted">{t.sanction.kfsCoolingNote}</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 border-t border-border pt-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <div>
              <p className="font-semibold text-ink">
                {t.sanction.penalChargeLabel}: {kfs.penalChargePctMonthly}% / mo
              </p>
              <p className="text-ink-muted">
                {t.sanction.docReleaseLabel}: {kfs.docReleaseSlaDays} {t.sanction.daysUnit}
              </p>
            </div>
          </div>
        </section>

        {/* Borrower KFS Acknowledgment */}
        <label className="flex min-h-[54px] cursor-pointer items-start gap-3 rounded-2xl border border-brand/30 bg-surface p-3.5 shadow-xs">
          <input
            type="checkbox"
            disabled={!isSanctionUnlocked}
            checked={ackChecked}
            onChange={(e) => setAckChecked(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-brand"
          />
          <span className="text-xs leading-relaxed font-semibold text-ink">
            {t.sanction.ackCheckbox}
          </span>
        </label>
      </div>

      {/* Sticky Action */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        <button
          type="button"
          disabled={!ackChecked || !isSanctionUnlocked}
          onClick={handleAcceptKfs}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-success px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-45"
        >
          {app.kfs.borrowerAcknowledged ? (
            <>
              <CheckCircle2 className="h-4.5 w-4.5" />
              <span>{t.appOverview.postSanctionAction}</span>
            </>
          ) : (
            <>
              <span>{t.sanction.acceptKfsBtn}</span>
              <ArrowRight className="h-4.5 w-4.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
