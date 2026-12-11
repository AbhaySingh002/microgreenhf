"use client";

import { useState } from "react";
import {
  CheckCircle2,
  FilePlus2,
  Landmark,
  Plus,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInr } from "@/lib/formatters";
import type { Application } from "@/types/los";

export function CreditBureauTab({ app }: { app: Application }) {
  const { t } = useTranslation();
  const { addBureauRecord, syncAaBanking } = useLosStore();

  const [addFormOpen, setAddFormOpen] = useState(false);
  const [bureauType, setBureauType] = useState<"CIBIL" | "CRIF" | "Experian">("CIBIL");
  const [score, setScore] = useState<number>(789);
  const [fileName, setFileName] = useState("cibil_report_verified.pdf");
  const [aaSyncing, setAaSyncing] = useState(false);

  const handleSaveManualBureau = (e: React.FormEvent) => {
    e.preventDefault();
    if (score < 300 || score > 900) return;
    addBureauRecord(app.id, {
      customerName: `${app.applicantName} (Applicant)`,
      bureauType,
      score,
      generatedAt: "Just now",
      reportFile: fileName || "manual_bureau.pdf",
    });
    setAddFormOpen(false);
  };

  const handleQuickPull = (type: "CIBIL" | "CRIF") => {
    addBureauRecord(app.id, {
      customerName: `${app.applicantName} (Applicant)`,
      bureauType: type,
      score: type === "CIBIL" ? 768 : 744,
      generatedAt: "Just now",
      reportFile: `${type.toLowerCase()}_api_pull.pdf`,
    });
  };

  const handleAaSync = () => {
    setAaSyncing(true);
    setTimeout(() => {
      syncAaBanking(app.id, {
        bankName: app.aaBanking.bankName || "State Bank of India",
        accountType: "Savings",
        monthsAnalyzed: 12,
        avgMonthlyCredit: 142_000,
        avgMonthlyBalance: 38_500,
        bounceCount: 0,
        fetchedViaAa: true,
        lastSyncedAt: "Just now",
      });
      setAaSyncing(false);
    }, 550);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">{t.bureau.title}</h2>
        <button
          type="button"
          onClick={() => setAddFormOpen(true)}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t.bureau.addBureauBtn}</span>
        </button>
      </div>

      {/* Bureau Records with direct 1-tap CIBIL / CRIF pull */}
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-ink">{app.applicantName}</p>
            <p className="text-xs text-ink-muted">Applicant</p>
          </div>
          <StatusChip
            variant={app.bureaus.length > 0 ? "success" : "warning"}
            label={app.bureaus.length > 0 ? `${app.bureaus.length} Report` : t.common.pending}
          />
        </div>

        {app.bureaus.length === 0 ? (
          <p className="mt-3 text-xs text-ink-muted">
            Pull CIBIL or CRIF directly via API, or attach a manual report.
          </p>
        ) : (
          <div className="mt-3 space-y-2 border-t border-border pt-3">
            {app.bureaus.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between rounded-xl border border-emerald-200 bg-success-tint/40 px-3 py-2.5"
              >
                <div>
                  <p className="text-xs font-bold text-ink">
                    {b.bureauType} · <span className="font-mono text-success">{b.score}</span>
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {b.reportFile} · {b.generatedAt}
                  </p>
                </div>
                <ShieldCheck className="h-5 w-5 text-success" />
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleQuickPull("CIBIL")}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-strong"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{t.bureau.generateCibil}</span>
          </button>
          <button
            type="button"
            onClick={() => handleQuickPull("CRIF")}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <FilePlus2 className="h-4 w-4 shrink-0 text-brand" />
            <span className="truncate">{t.bureau.generateCrif}</span>
          </button>
        </div>
      </div>

      {/* RBI Account Aggregator (AA) Banking Card */}
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <Landmark className="h-4.5 w-4.5" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-ink">{t.bureau.aaTitle}</h3>
              <p className="mt-0.5 text-[11px] text-ink-muted">{t.bureau.aaSubtitle}</p>
            </div>
          </div>
          {app.aaBanking.fetchedViaAa ? (
            <StatusChip variant="success" label={t.bureau.aaSynced} />
          ) : null}
        </div>

        {app.aaBanking.fetchedViaAa ? (
          <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
            <div className="rounded-xl bg-surface-subtle p-2">
              <span className="block text-[10px] text-ink-subtle">{t.bureau.avgMonthlyCredit}</span>
              <span className="mt-0.5 block text-xs font-bold text-ink tabular-nums">
                {formatInr(app.aaBanking.avgMonthlyCredit)}
              </span>
            </div>
            <div className="rounded-xl bg-surface-subtle p-2">
              <span className="block text-[10px] text-ink-subtle">{t.bureau.avgBalance}</span>
              <span className="mt-0.5 block text-xs font-bold text-ink tabular-nums">
                {formatInr(app.aaBanking.avgMonthlyBalance)}
              </span>
            </div>
            <div className="rounded-xl bg-success-tint p-2">
              <span className="block text-[10px] text-success">{t.bureau.bounces}</span>
              <span className="mt-0.5 block text-xs font-bold text-success tabular-nums">
                {app.aaBanking.bounceCount} ({app.aaBanking.monthsAnalyzed}m)
              </span>
            </div>
          </div>
        ) : (
          <button
            type="button"
            disabled={aaSyncing}
            onClick={handleAaSync}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${aaSyncing ? "animate-spin" : ""}`} />
            <span>{aaSyncing ? t.common.loading : t.bureau.aaSyncBtn}</span>
          </button>
        )}
      </div>

      {/* Manual Add Bureau Form Sheet */}
      <BottomSheet
        open={addFormOpen}
        onClose={() => setAddFormOpen(false)}
        title={t.bureau.addFormTitle}
        subtitle={t.bureau.addFormDesc}
      >
        <form onSubmit={handleSaveManualBureau} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.bureau.customerLabel}
            </label>
            <input
              type="text"
              readOnly
              value={`${app.applicantName} (Applicant)`}
              className="min-h-[44px] w-full rounded-xl border border-border bg-surface-subtle px-3 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.bureau.bureauTypeLabel}
              </label>
              <select
                value={bureauType}
                onChange={(e) => setBureauType(e.target.value as "CIBIL" | "CRIF" | "Experian")}
                className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface px-2.5 text-sm text-ink"
              >
                <option value="CIBIL">CIBIL</option>
                <option value="CRIF">CRIF</option>
                <option value="Experian">Experian</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.bureau.scoreLabel}
              </label>
              <input
                type="number"
                min={300}
                max={900}
                value={score}
                onChange={(e) => setScore(Number(e.target.value) || 0)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 font-mono text-sm font-bold text-ink tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.bureau.uploadReportLabel}
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-border-strong px-3 py-2 focus-within:border-brand">
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="min-w-0 flex-1 text-xs text-ink"
              />
              <span className="rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-semibold text-brand">
                {t.bureau.browseFile}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-brand text-sm font-semibold text-white hover:bg-brand-strong"
          >
            {t.common.save}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
