"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  ListChecks,
  Phone,
  Plus,
  QrCode,
  User,
  UserPlus,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { LoginFeeUpiSheet } from "@/components/application/LoginFeeUpiSheet";
import { StageStepper11 } from "@/components/application/StageStepper11";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { StatusChip, TemperatureBadge } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInrCompact, getStageIndex } from "@/lib/formatters";
import { getNextActionRoute, getTaskHubSummary, validateStageTransition } from "@/lib/stageMachine";
import type { CoApplicant, LeadTemperature, LosStageId, PendingWorkItem } from "@/types/los";

export function ApplicationOverviewView({ appId }: { appId: string }) {
  const router = useRouter();
  const { locale, t } = useTranslation();
  const {
    getAppById,
    getLeadById,
    startApplication,
    updateApplication,
    updateLeadType,
    addCoApplicant,
  } = useLosStore();
  const app = getAppById(appId);
  const lead = app ? getLeadById(app.leadId) : undefined;

  const [loginFeeOpen, setLoginFeeOpen] = useState(false);
  const [coAppOpen, setCoAppOpen] = useState(false);
  const [todoOpen, setTodoOpen] = useState(false);
  const [lockedSheetItems, setLockedSheetItems] = useState<PendingWorkItem[] | null>(null);

  const [coName, setCoName] = useState("Sunita Devi");
  const [coRelation, setCoRelation] = useState<CoApplicant["relation"]>("Spouse");
  const [coIncome, setCoIncome] = useState(12000);
  const [coFemaleOwner, setCoFemaleOwner] = useState(true);
  const [newTodoTitle, setNewTodoTitle] = useState("");

  if (!app) {
    return (
      <div className="min-h-full bg-canvas">
        <AppHeader backHref="/applications" title={t.applications.title} />
        <div className="p-6 text-center text-sm text-ink-muted">{t.common.noData}</div>
      </div>
    );
  }

  const topScore = app.bureaus[0]?.score ?? 0;
  const stageIdx = getStageIndex(app.stage);
  const hub = getTaskHubSummary(app, lead);
  const nextRoute = getNextActionRoute(app);

  const tempLabel =
    app.nature === "hot"
      ? t.applications.hot
      : app.nature === "warm"
        ? t.applications.warm
        : t.applications.cold;

  const handleStartApp = () => {
    startApplication(app.id);
    router.push(`/applications/${app.id}/workspace`);
  };

  const handleSelectStage = (stage: LosStageId, isLocked: boolean) => {
    if (isLocked) {
      const check = validateStageTransition(app, lead, stage, false);
      setLockedSheetItems(
        check.missingItems.length > 0
          ? check.missingItems
          : hub.missingForNextMilestone
      );
      return;
    }

    const idx = getStageIndex(stage);
    if (idx === getStageIndex("sanction")) {
      router.push(`/applications/${app.id}/kfs-sanction`);
    } else if (idx === getStageIndex("post_sanction")) {
      router.push(`/applications/${app.id}/post-sanction`);
    } else if (idx >= getStageIndex("disbursement_maker")) {
      router.push(`/applications/${app.id}/disbursement`);
    } else if (idx >= getStageIndex("eligibility_check")) {
      router.push(`/applications/${app.id}/workspace`);
    }
  };

  const handleCycleNature = () => {
    const order: LeadTemperature[] = ["cold", "warm", "hot"];
    const next = order[(order.indexOf(app.nature) + 1) % order.length];
    if (lead) {
      updateLeadType(lead.id, next, "Updated from application overview");
    } else {
      updateApplication(app.id, (prev) => ({ ...prev, nature: next }));
    }
  };

  const handleSaveCoApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coName.trim()) return;
    addCoApplicant(app.id, {
      name: coName.trim(),
      relation: coRelation,
      isFemaleOwner: coFemaleOwner,
      monthlyIncome: coIncome,
      kycCompleted: true,
    });
    setCoAppOpen(false);
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoTitle.trim()) return;
    updateApplication(app.id, (prev) => ({
      ...prev,
      todos: [
        {
          id: `todo-${Date.now()}`,
          title: newTodoTitle.trim(),
          dueDate: "10-Dec-2026",
          completed: false,
        },
        ...prev.todos,
      ],
    }));
    setNewTodoTitle("");
    setTodoOpen(false);
  };

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader
        backHref="/applications"
        title={app.appNo}
        subtitle={app.assignedTo}
        quickCibilScore={topScore}
      />

      <div className="flex-1 space-y-3.5 px-3.5 pt-3.5 pb-24">
        {/* Top Summary Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-tint text-brand">
              <User className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <h1 className="text-base font-bold text-ink">{app.applicantName}</h1>
                <TemperatureBadge nature={app.nature} label={tempLabel} />
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">
                {app.product} · {app.scheme}
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-brand-tint/60 px-3 py-2">
              <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-brand">
                <Clock className="h-3 w-3" />
                {t.appOverview.waitTime}
              </p>
              <p className="mt-0.5 text-sm font-bold text-ink tabular-nums">{app.tatHours}h</p>
            </div>
            <div className="rounded-xl bg-brand-tint/60 px-3 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-brand">
                {t.appOverview.fileNo}
              </p>
              <p className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
                #{app.shortNo}
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCycleNature}
              className="min-h-[38px] rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-brand hover:bg-brand-tint"
            >
              {t.appOverview.changeNature}
            </button>
            <StatusChip variant="brand" label={t.stages[app.stage]} />
          </div>
        </section>

        {/* Locked/Guided 11-Stage Stepper */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <StageStepper11
            currentStage={app.stage}
            onSelectStage={handleSelectStage}
          />
        </section>

        {/* Guided 4-Step Verification Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-ink">{t.workspace.hubTitle}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {app.stage === "enquiry"
                    ? t.appOverview.appFormStartDesc
                    : `${hub.completedSteps}/4 ${t.workspace.doneBadge} · ${t.appOverview.appFormViewDesc}`}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 space-y-2">
            {app.stage === "enquiry" ? (
              <button
                type="button"
                onClick={handleStartApp}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong"
              >
                <span>{t.appOverview.startApplicationBtn}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <Link
                href={`/applications/${app.id}/workspace`}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong"
              >
                <span>{t.dashboard.ctaTasks}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            {/* Strictly gated stage actions — never shown prematurely */}
            {stageIdx >= getStageIndex("sanction") ? (
              <Link
                href={`/applications/${app.id}/kfs-sanction`}
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-emerald-200 bg-success-tint px-3.5 text-xs font-semibold text-success hover:bg-emerald-100"
              >
                <span>{t.appOverview.kfsSanctionAction}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}

            {stageIdx >= getStageIndex("post_sanction") ? (
              <Link
                href={`/applications/${app.id}/post-sanction`}
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-border bg-surface-subtle px-3.5 text-xs font-semibold text-ink hover:bg-slate-200"
              >
                <span>{t.appOverview.postSanctionAction}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}

            {stageIdx >= getStageIndex("disbursement_maker") ? (
              <Link
                href={`/applications/${app.id}/disbursement`}
                className="flex min-h-[44px] items-center justify-between rounded-xl border border-border bg-surface-subtle px-3.5 text-xs font-semibold text-ink hover:bg-slate-200"
              >
                <span>{t.appOverview.disbursalAction}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : null}
          </div>
        </section>

        {/* Login Fee / UPI Collection Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  app.loginFee.collected
                    ? "bg-success-tint text-success"
                    : "bg-warning-tint text-warning"
                }`}
              >
                <QrCode className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">{t.appOverview.loginFeeCardTitle}</h2>
                <p className="text-xs text-ink-muted">
                  {app.loginFee.collected
                    ? `${t.appOverview.loginFeePaid} ${app.loginFee.mode} · ${app.loginFee.referenceNo}`
                    : t.appOverview.loginFeeDue}
                </p>
              </div>
            </div>

            {app.loginFee.collected ? (
              <StatusChip variant="success" label={`₹${app.loginFee.amount}`} />
            ) : (
              <button
                type="button"
                onClick={() => setLoginFeeOpen(true)}
                className="min-h-[42px] shrink-0 rounded-xl bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-strong"
              >
                {t.appOverview.collectUpiBtn}
              </button>
            )}
          </div>
        </section>

        {/* Co-Applicant & PMAY-U 2.0 Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-ink">{t.appOverview.coApplicantTitle}</h2>
            {app.pmayEligible ? (
              <StatusChip variant="success" label={t.appOverview.pmayBadge} />
            ) : null}
          </div>

          {app.coApplicants.length > 0 ? (
            <div className="mt-3 space-y-2">
              {app.coApplicants.map((co) => (
                <div
                  key={co.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/60 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-ink">
                      {co.name} ({co.relation})
                    </p>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      ₹{co.monthlyIncome.toLocaleString("en-IN")} / mo
                    </p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 text-success" />
                </div>
              ))}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setCoAppOpen(true)}
            className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-brand/50 bg-brand-tint/40 px-3 text-xs font-semibold text-brand hover:bg-brand-tint"
          >
            <UserPlus className="h-4 w-4" />
            <span>{t.appOverview.addCoApplicant}</span>
          </button>
        </section>

        {/* Loan Amount & Meeting Snapshot */}
        <section className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-ink-subtle">
              {t.addLead.requestedAmount}
            </p>
            <p className="mt-1 text-lg font-bold text-ink tabular-nums">
              {formatInrCompact(app.requestedAmount, locale)}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              {app.tenureMonths} mo
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-xs">
            <p className="flex items-center gap-1 text-[11px] font-semibold uppercase text-ink-subtle">
              <Calendar className="h-3 w-3 text-brand" />
              {t.appOverview.meetingTitle}
            </p>
            <p className="mt-1 text-sm font-bold text-ink">{app.followUpDate}</p>
            <p className="mt-0.5 truncate text-xs text-ink-muted">{app.shopCashFlow.shopName}</p>
          </div>
        </section>

        {/* To-Dos Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-ink">
              <ListChecks className="h-4 w-4 text-brand" />
              {t.appOverview.todosTitle}
            </h2>
            <button
              type="button"
              onClick={() => setTodoOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-brand-tint px-2.5 text-xs font-semibold text-brand"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.appOverview.createTodo}
            </button>
          </div>
          {app.todos.length === 0 ? (
            <p className="mt-2 text-xs text-ink-muted">{t.common.noData}</p>
          ) : (
            <div className="mt-2.5 space-y-1.5">
              {app.todos.map((td) => (
                <div
                  key={td.id}
                  className="flex items-center justify-between rounded-xl bg-surface-subtle px-3 py-2 text-xs"
                >
                  <span className="font-medium text-ink">{td.title}</span>
                  <span className="text-[11px] text-ink-subtle">{td.dueDate}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Sticky Footer — Direct 1-tap Primary CTA instead of redundant Action sheet */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={`tel:${app.phone}`}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface text-sm font-semibold text-brand hover:bg-brand-tint"
          >
            <Phone className="h-4 w-4" />
            <span>{t.common.call}</span>
          </a>
          {app.stage === "enquiry" ? (
            <button
              type="button"
              onClick={handleStartApp}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              <span className="truncate">{t.appOverview.startApplicationBtn}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
          ) : (
            <Link
              href={nextRoute.href}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              <span className="truncate">
                {nextRoute.actionKind === "kfs"
                  ? t.dashboard.ctaKfs
                  : nextRoute.actionKind === "signing"
                    ? t.dashboard.ctaSigning
                    : nextRoute.actionKind === "payout"
                      ? t.dashboard.ctaPayout
                      : t.dashboard.ctaTasks}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          )}
        </div>
      </div>

      {/* Locked Stage Explanation Sheet */}
      <BottomSheet
        open={lockedSheetItems !== null}
        onClose={() => setLockedSheetItems(null)}
        title={t.appOverview.stageLockedTitle}
        subtitle={t.appOverview.stageLockedDesc}
      >
        <div className="space-y-2">
          {(lockedSheetItems ?? []).map((item) => {
            const label =
              t.workspace.pendingRules[
                item.labelKey as keyof typeof t.workspace.pendingRules
              ] ?? item.fallbackLabel;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-surface-subtle/60 p-3 text-xs"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <span className="font-medium text-ink">{label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLockedSheetItems(null);
                    if (app.stage === "enquiry") startApplication(app.id);
                    router.push(`/applications/${app.id}/workspace?step=${item.targetStep}`);
                  }}
                  className="shrink-0 rounded-lg bg-brand px-2.5 py-1.5 text-[11px] font-semibold text-white"
                >
                  {t.workspace.resolveNow}
                </button>
              </div>
            );
          })}
        </div>
      </BottomSheet>



      <LoginFeeUpiSheet
        open={loginFeeOpen}
        onClose={() => setLoginFeeOpen(false)}
        appId={app.id}
        applicantName={app.applicantName}
        amount={app.loginFee.amount}
      />

      <BottomSheet
        open={coAppOpen}
        onClose={() => setCoAppOpen(false)}
        title={t.appOverview.coApplicantTitle}
      >
        <form onSubmit={handleSaveCoApp} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.kyc.fullName}
            </label>
            <input
              type="text"
              value={coName}
              onChange={(e) => setCoName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.kyc.relationType}
              </label>
              <select
                value={coRelation}
                onChange={(e) => setCoRelation(e.target.value as CoApplicant["relation"])}
                className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface px-2.5 text-sm text-ink"
              >
                <option value="Spouse">Spouse</option>
                <option value="Mother">Mother</option>
                <option value="Father">Father</option>
                <option value="Son">Son</option>
                <option value="Daughter">Daughter</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.underwriting.coAppIncome} (₹)
              </label>
              <input
                type="number"
                value={coIncome}
                onChange={(e) => setCoIncome(Number(e.target.value) || 0)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
              />
            </div>
          </div>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-emerald-200 bg-success-tint px-3 text-xs font-semibold text-success">
            <input
              type="checkbox"
              checked={coFemaleOwner}
              onChange={(e) => setCoFemaleOwner(e.target.checked)}
              className="h-4.5 w-4.5 accent-success"
            />
            <span>{t.appOverview.pmayCoOwnerHint}</span>
          </label>
          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-brand text-sm font-semibold text-white"
          >
            {t.common.save}
          </button>
        </form>
      </BottomSheet>

      <BottomSheet open={todoOpen} onClose={() => setTodoOpen(false)} title={t.appOverview.createTodo}>
        <form onSubmit={handleAddTodo} className="space-y-3">
          <input
            type="text"
            value={newTodoTitle}
            onChange={(e) => setNewTodoTitle(e.target.value)}
            placeholder="e.g. Collect Gumasta license copy"
            className="min-h-[46px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink"
          />
          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-brand text-sm font-semibold text-white"
          >
            {t.common.save}
          </button>
        </form>
      </BottomSheet>


    </div>
  );
}
