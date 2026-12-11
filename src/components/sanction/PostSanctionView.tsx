"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, CheckCircle2, FileSignature, Landmark, ShieldCheck } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { getStageIndex } from "@/lib/formatters";
import { STAGE_STATUS_LABELS } from "@/lib/stageMachine";

export function PostSanctionView({ appId }: { appId: string }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { getAppById, updateApplication } = useLosStore();
  const app = getAppById(appId);

  if (!app) {
    return (
      <div className="min-h-full bg-canvas">
        <AppHeader backHref="/applications" title={t.sanction.postSanctionTitle} />
        <div className="p-6 text-center text-sm text-ink-muted">{t.common.noData}</div>
      </div>
    );
  }

  const { postSanction } = app;
  const kfsDone = app.kfs.borrowerAcknowledged;
  const readyForDisbursal = kfsDone && postSanction.eSignDone && postSanction.eNachDone;

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader
        backHref={`/applications/${app.id}`}
        title={t.sanction.postSanctionTitle}
        subtitle={`#${app.shortNo} · ${app.applicantName}`}
      />

      <div className="flex-1 space-y-3.5 px-3.5 pt-3.5 pb-24">
        {!kfsDone ? (
          <div className="rounded-2xl border border-amber-200 bg-warning-tint p-3.5 text-xs">
            <p className="flex items-center gap-1.5 font-bold text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{t.workspace.pendingRules.kfsAck}</span>
            </p>
            <Link
              href={`/applications/${app.id}/kfs-sanction`}
              className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-3 font-semibold text-white"
            >
              <span>{t.appOverview.kfsSanctionAction}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : null}

        {/* Aadhaar e-Sign Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <FileSignature className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">{t.sanction.eSignTitle}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">{t.sanction.eSignDesc}</p>
              </div>
            </div>
            <StatusChip
              variant={postSanction.eSignDone ? "success" : "warning"}
              label={postSanction.eSignDone ? t.common.completed : t.common.pending}
            />
          </div>
          {!postSanction.eSignDone ? (
            <button
              type="button"
              disabled={!kfsDone}
              onClick={() =>
                updateApplication(app.id, (prev) => ({
                  ...prev,
                  postSanction: { ...prev.postSanction, eSignDone: true },
                }))
              }
              className="mt-3 min-h-[44px] w-full rounded-xl bg-brand text-xs font-semibold text-white hover:bg-brand-strong disabled:opacity-45"
            >
              {t.sanction.eSignBtn}
            </button>
          ) : null}
        </section>

        {/* e-NACH Mandate Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <Landmark className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">{t.sanction.eNachTitle}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {t.sanction.eNachDesc} · {postSanction.mandateBank}
                </p>
              </div>
            </div>
            <StatusChip
              variant={postSanction.eNachDone ? "success" : "warning"}
              label={postSanction.eNachDone ? t.common.verified : t.common.pending}
            />
          </div>
          {!postSanction.eNachDone ? (
            <button
              type="button"
              disabled={!kfsDone}
              onClick={() =>
                updateApplication(app.id, (prev) => ({
                  ...prev,
                  postSanction: { ...prev.postSanction, eNachDone: true },
                }))
              }
              className="mt-3 min-h-[44px] w-full rounded-xl bg-brand text-xs font-semibold text-white hover:bg-brand-strong disabled:opacity-45"
            >
              {t.sanction.eNachBtn}
            </button>
          ) : null}
        </section>

        {/* MODT & CERSAI */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-brand" />
              <span>{t.sanction.modtCersaiTitle}</span>
            </h2>
            <button
              type="button"
              disabled={!kfsDone}
              onClick={() =>
                updateApplication(app.id, (prev) => ({
                  ...prev,
                  postSanction: {
                    ...prev.postSanction,
                    modtDone: true,
                    cersaiFiled: true,
                  },
                }))
              }
              className="rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-semibold text-brand disabled:opacity-45"
            >
              {postSanction.modtDone && postSanction.cersaiFiled
                ? t.sanction.filedLabel
                : t.sanction.markFiledBtn}
            </button>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-surface-subtle p-2.5">
              <span className="text-ink-muted">{t.sanction.modtLabel}</span>
              <p className="mt-0.5 font-bold text-ink">
                {postSanction.modtDone ? t.sanction.executedLabel : t.common.pending}
              </p>
            </div>
            <div className="rounded-xl bg-surface-subtle p-2.5">
              <span className="text-ink-muted">{t.sanction.cersaiFilingLabel}</span>
              <p className="mt-0.5 font-bold text-ink">
                {postSanction.cersaiFiled ? t.sanction.registeredLabel : t.sanction.scheduledLabel}
              </p>
            </div>
          </div>
        </section>

        {/* OTC / PDD Items */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <h2 className="mb-2.5 text-sm font-bold text-ink">{t.sanction.otcPddTitle}</h2>
          <div className="space-y-2">
            {postSanction.otcItems.map((otc) => (
              <button
                key={otc.id}
                type="button"
                onClick={() =>
                  updateApplication(app.id, (prev) => ({
                    ...prev,
                    postSanction: {
                      ...prev.postSanction,
                      otcItems: prev.postSanction.otcItems.map((i) =>
                        i.id === otc.id ? { ...i, cleared: !i.cleared } : i
                      ),
                    },
                  }))
                }
                className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-border px-3 text-left text-xs"
              >
                <span className="font-medium text-ink">
                  <span className="mr-1.5 rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-bold">
                    {otc.type}
                  </span>
                  {otc.label}
                </span>
                <CheckCircle2
                  className={`h-4.5 w-4.5 ${otc.cleared ? "text-success" : "text-slate-300"}`}
                />
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        <button
          type="button"
          disabled={!readyForDisbursal}
          onClick={() => {
            updateApplication(app.id, (prev) => {
              const targetIdx = getStageIndex("disbursement_maker");
              const currIdx = getStageIndex(prev.stage);
              const nextStage = currIdx < targetIdx ? "disbursement_maker" : prev.stage;
              return {
                ...prev,
                stage: nextStage,
                statusLabel: STAGE_STATUS_LABELS[nextStage],
              };
            });
            router.push(`/applications/${app.id}/disbursement`);
          }}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-success px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-45"
        >
          <span>{t.appOverview.disbursalAction}</span>
          <ArrowRight className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  );
}
