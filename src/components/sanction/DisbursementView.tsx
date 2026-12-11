"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Banknote, Camera, CheckCircle2, Lock, PackageCheck, ShieldCheck } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInr } from "@/lib/formatters";
import { STAGE_STATUS_LABELS } from "@/lib/stageMachine";

export function DisbursementView({ appId }: { appId: string }) {
  const { t } = useTranslation();
  const { getAppById, updateApplication } = useLosStore();
  const app = getAppById(appId);

  if (!app) {
    return (
      <div className="min-h-full bg-canvas">
        <AppHeader backHref="/applications" title={t.sanction.disbursementTitle} />
        <div className="p-6 text-center text-sm text-ink-muted">{t.common.noData}</div>
      </div>
    );
  }

  const signingComplete =
    app.kfs.borrowerAcknowledged && app.postSanction.eSignDone && app.postSanction.eNachDone;
  const allDisbursed = app.disbursementTranches.every((tr) => tr.status === "disbursed");
  const anyDisbursed = app.disbursementTranches.some((tr) => tr.status === "disbursed");

  const capturePhoto = (trancheId: string) => {
    if (!signingComplete) return;
    updateApplication(app.id, (prev) => ({
      ...prev,
      disbursementTranches: prev.disbursementTranches.map((tr) =>
        tr.id === trancheId ? { ...tr, stagePhotoCaptured: true } : tr
      ),
    }));
  };

  const releaseTranche = (trancheId: string) => {
    if (!signingComplete) return;
    updateApplication(app.id, (prev) => {
      const idx = prev.disbursementTranches.findIndex((tr) => tr.id === trancheId);
      const nextTranches = prev.disbursementTranches.map((tr, i) => {
        if (i === idx) {
          return {
            ...tr,
            status: "disbursed" as const,
            utrNumber: `MGHF${Math.floor(100000000 + Math.random() * 899999999)}`,
            disbursedAt: "Just now",
          };
        }
        if (i === idx + 1 && tr.status === "locked") {
          return { ...tr, status: "eligible" as const };
        }
        return tr;
      });

      const finished = nextTranches.every((tr) => tr.status === "disbursed");
      const nextStage = finished ? "disbursed" : "disbursement_checker";
      return {
        ...prev,
        stage: nextStage,
        statusLabel: STAGE_STATUS_LABELS[nextStage],
        disbursementTranches: nextTranches,
      };
    });
  };

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader
        backHref={`/applications/${app.id}`}
        title={t.sanction.disbursementTitle}
        subtitle={`#${app.shortNo} · ${app.applicantName}`}
      />

      <div className="flex-1 space-y-3.5 px-3.5 pt-3.5 pb-24">
        {!signingComplete ? (
          <div className="rounded-2xl border border-amber-200 bg-warning-tint p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-bold text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t.workspace.pendingRules.eSignEnach}</span>
            </p>
            <Link
              href={`/applications/${app.id}/post-sanction`}
              className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-3 font-semibold text-white"
            >
              <span>{t.appOverview.postSanctionAction}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        {/* RBI Direct Bank Transfer Notice */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-brand-tint/70 p-3.5 text-xs text-ink">
          <ShieldCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand" />
          <p className="leading-relaxed font-medium">{t.sanction.directBankNote}</p>
        </div>

        {/* Tranches */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-bold text-ink">{t.sanction.trancheTitle}</h2>
          {app.disbursementTranches.map((tr) => (
            <div
              key={tr.id}
              className="rounded-2xl border border-border bg-surface p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-ink">{tr.stageName}</p>
                  <p className="mt-0.5 text-base font-bold text-brand tabular-nums">
                    {formatInr(tr.amount)}
                  </p>
                </div>
                <StatusChip
                  variant={
                    tr.status === "disbursed"
                      ? "success"
                      : tr.status === "eligible"
                        ? "brand"
                        : "neutral"
                  }
                  label={
                    tr.status === "disbursed"
                      ? t.sanction.disbursedLabel
                      : tr.status === "eligible"
                        ? t.sanction.eligibleLabel
                        : t.sanction.lockedLabel
                  }
                />
              </div>

              {tr.status === "disbursed" ? (
                <div className="mt-2.5 flex items-center justify-between rounded-xl bg-success-tint px-3 py-2 text-xs font-semibold text-success">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    UTR: <span className="font-mono">{tr.utrNumber}</span>
                  </span>
                  <span>{tr.disbursedAt}</span>
                </div>
              ) : null}

              {tr.status === "eligible" ? (
                <div className="mt-3 space-y-2">
                  {!tr.stagePhotoCaptured ? (
                    <button
                      type="button"
                      disabled={!signingComplete}
                      onClick={() => capturePhoto(tr.id)}
                      className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand bg-brand-tint/40 text-xs font-semibold text-brand disabled:opacity-45"
                    >
                      <Camera className="h-4 w-4" />
                      <span>{t.sanction.captureStagePhoto}</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-success">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{t.sanction.photoVerifiedLabel}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={!tr.stagePhotoCaptured || !signingComplete}
                    onClick={() => releaseTranche(tr.id)}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-success text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-45"
                  >
                    <Banknote className="h-4 w-4" />
                    <span>{t.sanction.releaseTranche}</span>
                  </button>
                </div>
              ) : null}

              {tr.status === "locked" ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-muted">
                  <Lock className="h-3.5 w-3.5" />
                  {t.sanction.unlocksAfterLabel}
                </p>
              ) : null}
            </div>
          ))}
        </section>

        {/* Digital Loan Kit Card */}
        {anyDisbursed ? (
          <section className="rounded-2xl border border-emerald-200 bg-success-tint/60 p-4">
            <div className="flex items-start gap-2.5">
              <PackageCheck className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <div>
                <h3 className="text-sm font-bold text-success">{t.sanction.loanKitTitle}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-ink">
                  {t.sanction.loanKitReady}
                </p>
                {allDisbursed ? (
                  <p className="mt-1.5 text-[11px] font-semibold text-success">
                    {t.sanction.allCompleteLabel}
                  </p>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}
      </div>

      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        <Link
          href="/"
          className="flex min-h-[46px] w-full items-center justify-center rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-strong"
        >
          {t.sanction.backToHome}
        </Link>
      </div>
    </div>
  );
}
