"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Home,
  MapPin,
  QrCode,
  Send,
  ShieldAlert,
  Sparkles,
  Store,
  UserCheck,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { LoginFeeUpiSheet } from "@/components/application/LoginFeeUpiSheet";
import { KycOverviewTab } from "@/components/kyc/KycOverviewTab";
import { CreditBureauTab } from "@/components/bureau/CreditBureauTab";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInr, getStageIndex } from "@/lib/formatters";
import { getTaskHubSummary, resolveStepFromQuery } from "@/lib/stageMachine";
import { cn } from "@/lib/cn";
import type { WorkspaceStepId } from "@/types/los";

const ShopCashFlowPdTab = dynamic(
  () =>
    import("@/components/underwriting/ShopCashFlowPdTab").then(
      (m) => m.ShopCashFlowPdTab
    ),
  { ssr: false }
);
const CollateralLegalTechTab = dynamic(
  () =>
    import("@/components/underwriting/CollateralLegalTechTab").then(
      (m) => m.CollateralLegalTechTab
    ),
  { ssr: false }
);
const MicroHousingDocsVault = dynamic(
  () =>
    import("@/components/underwriting/MicroHousingDocsVault").then(
      (m) => m.MicroHousingDocsVault
    ),
  { ssr: false }
);

/**
 * Simplified 4-Step Guided Task Hub replacing the 8 confusing horizontal tabs.
 * Enforces forward-only stage progression via stageMachine.
 */
export function EligibilityWorkspaceView({ appId }: { appId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { t } = useTranslation();
  const { getAppById, getLeadById, updateApplication, advanceStage, startApplication } =
    useLosStore();
  const app = getAppById(appId);
  const lead = app ? getLeadById(app.leadId) : undefined;

  const [activeStep, setActiveStep] = useState<WorkspaceStepId | null>(null);
  const [pendingOpen, setPendingOpen] = useState(false);
  const [loginFeeOpen, setLoginFeeOpen] = useState(false);
  const [editingHomeAddress, setEditingHomeAddress] = useState(false);
  const [editingShopAddress, setEditingShopAddress] = useState(false);

  const stepQuery = searchParams.get("step");
  const tabQuery = searchParams.get("tab");

  useEffect(() => {
    const resolved = resolveStepFromQuery(stepQuery, tabQuery);
    if (resolved) setActiveStep(resolved);
  }, [stepQuery, tabQuery]);

  // If user enters workspace while file is still in "enquiry", auto-activate Eligibility Check
  useEffect(() => {
    if (app && app.stage === "enquiry") {
      startApplication(app.id);
    }
  }, [app, startApplication]);

  if (!app) {
    return (
      <div className="min-h-full bg-canvas">
        <AppHeader backHref="/applications" title={t.workspace.hubTitle} />
        <div className="p-6 text-center text-sm text-ink-muted">{t.common.noData}</div>
      </div>
    );
  }

  const topScore = app.bureaus[0]?.score ?? 0;
  const hub = getTaskHubSummary(app, lead);

  const stepMeta: Record<
    WorkspaceStepId,
    { title: string; sub: string; icon: typeof UserCheck }
  > = {
    person_kyc: {
      title: t.workspace.step1Title,
      sub: t.workspace.step1Sub,
      icon: UserCheck,
    },
    shop_pd: {
      title: t.workspace.step2Title,
      sub: t.workspace.step2Sub,
      icon: Store,
    },
    house_docs: {
      title: t.workspace.step3Title,
      sub: t.workspace.step3Sub,
      icon: Home,
    },
    credit_fee: {
      title: t.workspace.step4Title,
      sub: t.workspace.step4Sub,
      icon: CreditCard,
    },
  };

  const handleMilestoneSubmit = () => {
    const target = hub.nextMilestoneStage;
    if (!target) {
      router.push(`/applications/${app.id}/kfs-sanction`);
      return;
    }

    if (!hub.readyForNextMilestone) {
      setPendingOpen(true);
      return;
    }

    const res = advanceStage(app.id, target);
    if (!res.ok) {
      setPendingOpen(true);
      return;
    }

    if (getStageIndex(target) >= getStageIndex("sanction")) {
      router.push(`/applications/${app.id}/kfs-sanction`);
    }
  };

  const primaryMilestoneLabel =
    hub.nextMilestoneStage === null ||
    getStageIndex(app.stage) >= getStageIndex("sanction")
      ? t.workspace.proceedToKfs
      : hub.nextMilestoneStage === "dde"
        ? t.workspace.sendForDde
        : hub.nextMilestoneStage === "review"
          ? t.workspace.sendForReview
          : t.workspace.proceedToKfs;

  const stepOrder: WorkspaceStepId[] = ["person_kyc", "shop_pd", "house_docs", "credit_fee"];
  const currentStepIdx = activeStep ? stepOrder.indexOf(activeStep) : -1;
  const nextStepId =
    currentStepIdx >= 0 && currentStepIdx < stepOrder.length - 1
      ? stepOrder[currentStepIdx + 1]
      : null;

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader
        backHref={`/applications/${app.id}`}
        title={app.appNo}
        subtitle={`${app.applicantName} · ${t.stages[app.stage]}`}
        quickCibilScore={topScore}
      />

      {activeStep === null ? (
        /* GUIDED 4-STEP TASK HUB */
        <div className="flex-1 space-y-3.5 px-3.5 pt-3.5 pb-24">
          {/* Recommended Next Step Highlight */}
          <section className="rounded-2xl bg-gradient-to-br from-[#0F3D8A] to-[#1D4ED8] p-4 text-white shadow-sm">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-blue-100">
                <Sparkles className="h-3.5 w-3.5" />
                {t.workspace.recommendedNext}
              </span>
              <span className="font-mono font-bold tabular-nums">
                {hub.completedSteps} / 4 {t.workspace.doneBadge}
              </span>
            </div>
            <h1 className="mt-1.5 text-base font-bold">
              {hub.completedSteps === 4
                ? t.workspace.pendingEmpty
                : stepMeta[hub.recommendedStep].title}
            </h1>
            <p className="mt-0.5 text-xs text-blue-100">
              {hub.completedSteps === 4
                ? primaryMilestoneLabel
                : stepMeta[hub.recommendedStep].sub}
            </p>
            <button
              type="button"
              onClick={() =>
                hub.completedSteps === 4
                  ? handleMilestoneSubmit()
                  : setActiveStep(hub.recommendedStep)
              }
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-xs font-bold text-brand shadow-xs hover:bg-blue-50"
            >
              <span>
                {hub.completedSteps === 4
                  ? primaryMilestoneLabel
                  : `${t.workspace.resolveNow}: ${stepMeta[hub.recommendedStep].title}`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </section>

          <div>
            <h2 className="text-sm font-bold text-ink">{t.workspace.hubTitle}</h2>
            <p className="text-[11px] text-ink-muted">{t.workspace.hubSub}</p>
          </div>

          {/* 4 Big Clear Task Cards */}
          <div className="space-y-2.5">
            {hub.steps.map((st) => {
              const meta = stepMeta[st.id];
              const Icon = meta.icon;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStep(st.id)}
                  className={cn(
                    "flex min-h-[78px] w-full items-center justify-between gap-3 rounded-2xl border bg-surface p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 active:scale-[0.99]",
                    st.isComplete
                      ? "border-emerald-200 bg-success-tint/30"
                      : "border-border hover:border-brand/50"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                        st.isComplete
                          ? "bg-success-tint text-success"
                          : "bg-brand-tint text-brand"
                      )}
                    >
                      {st.isComplete ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-ink">{meta.title}</p>
                      <p className="mt-0.5 truncate text-xs text-ink-muted">{meta.sub}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <StatusChip
                      variant={st.isComplete ? "success" : "warning"}
                      label={
                        st.isComplete
                          ? t.workspace.doneBadge
                          : `${st.missingCount} ${t.workspace.leftBadge}`
                      }
                    />
                    <ArrowRight className="h-4 w-4 text-ink-subtle" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* FOCUSED SINGLE-STEP VIEW */
        <div className="flex-1 pb-24">
          <div className="sticky top-14 z-20 flex items-center justify-between gap-2 border-b border-border bg-surface px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => setActiveStep(null)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-surface-subtle px-3 text-xs font-bold text-ink hover:bg-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t.workspace.backToTasks}</span>
            </button>
            <span className="truncate text-xs font-bold text-brand">
              {stepMeta[activeStep].title}
            </span>
          </div>

          <div className="space-y-4 px-3.5 pt-4">
            {activeStep === "person_kyc" ? (
              <>
                <KycOverviewTab app={app} />

                {/* Home & Shop Address Card — shows captured addresses cleanly instead of re-asking */}
                <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
                  <h3 className="text-sm font-bold text-ink">{t.workspace.tabs.address}</h3>

                  {app.addresses.currentAddress.trim() && !editingHomeAddress ? (
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-success-tint/40 px-3 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 text-[11px] font-semibold text-success">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.workspace.homeAddressLabel} · {t.common.verified}</span>
                        </p>
                        <p className="mt-0.5 font-medium text-ink">
                          {app.addresses.currentAddress}
                          {app.addresses.currentPincode ? ` (${app.addresses.currentPincode})` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingHomeAddress(true)}
                        className="shrink-0 text-[11px] font-semibold text-brand hover:underline"
                      >
                        {t.common.update}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">
                        {t.workspace.homeAddressLabel} *
                      </label>
                      <input
                        type="text"
                        value={app.addresses.currentAddress}
                        onChange={(e) =>
                          updateApplication(app.id, (prev) => ({
                            ...prev,
                            addresses: { ...prev.addresses, currentAddress: e.target.value },
                          }))
                        }
                        className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink"
                      />
                      {editingHomeAddress ? (
                        <button
                          type="button"
                          onClick={() => setEditingHomeAddress(false)}
                          className="mt-1.5 rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-semibold text-brand"
                        >
                          {t.common.save}
                        </button>
                      ) : null}
                    </div>
                  )}

                  {app.addresses.shopAddress.trim() && !editingShopAddress ? (
                    <div className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-success-tint/40 px-3 py-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 text-[11px] font-semibold text-success">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.workspace.shopAddressLabel} · {t.common.verified}</span>
                        </p>
                        <p className="mt-0.5 font-medium text-ink">{app.addresses.shopAddress}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingShopAddress(true)}
                        className="shrink-0 text-[11px] font-semibold text-brand hover:underline"
                      >
                        {t.common.update}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-ink">
                        {t.workspace.shopAddressLabel} *
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={app.addresses.shopAddress}
                          placeholder="e.g. Shop 14, Main Sabzi Mandi Road"
                          onChange={(e) =>
                            updateApplication(app.id, (prev) => ({
                              ...prev,
                              addresses: { ...prev.addresses, shopAddress: e.target.value },
                            }))
                          }
                          className="min-h-[44px] w-full rounded-xl border border-border-strong pr-9 pl-3 text-sm text-ink"
                        />
                        <MapPin className="pointer-events-none absolute top-3.5 right-3 h-4 w-4 text-brand" />
                      </div>
                      {!app.addresses.shopAddress.trim() ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateApplication(app.id, (prev) => ({
                              ...prev,
                              addresses: {
                                ...prev.addresses,
                                shopAddress: `Shop 12, ${prev.addresses.currentAddress}`,
                              },
                            }))
                          }
                          className="mt-1.5 rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-semibold text-brand"
                        >
                          {t.workspace.fillGeoAddressBtn}
                        </button>
                      ) : editingShopAddress ? (
                        <button
                          type="button"
                          onClick={() => setEditingShopAddress(false)}
                          className="mt-1.5 rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-semibold text-brand"
                        >
                          {t.common.save}
                        </button>
                      ) : null}
                    </div>
                  )}
                </section>

                {/* Family / Co-Applicant Summary */}
                <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs text-xs">
                  <p className="font-bold text-ink">{t.workspace.coApplicantsLabel}</p>
                  <p className="mt-1 text-ink-muted">
                    {app.coApplicants.length > 0
                      ? app.coApplicants.map((c) => `${c.name} (${c.relation})`).join(", ")
                      : t.workspace.noCoApplicantHint}
                  </p>
                </section>
              </>
            ) : null}

            {activeStep === "shop_pd" ? <ShopCashFlowPdTab app={app} /> : null}

            {activeStep === "house_docs" ? (
              <>
                <CollateralLegalTechTab app={app} />
                <MicroHousingDocsVault app={app} />
                <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs text-xs">
                  <p className="font-bold text-ink">{t.workspace.tabs.deviations}</p>
                  {app.deviations.length === 0 ? (
                    <p className="mt-1 text-ink-muted">{t.workspace.noDeviationsHint}</p>
                  ) : (
                    app.deviations.map((d) => (
                      <div key={d.id} className="mt-2 rounded-xl bg-surface-subtle p-2.5">
                        <p className="font-semibold text-ink">{d.title}</p>
                        <p className="text-[11px] text-ink-muted">{d.mitigant}</p>
                      </div>
                    ))
                  )}
                </section>
              </>
            ) : null}

            {activeStep === "credit_fee" ? (
              <>
                <CreditBureauTab app={app} />
                {/* Inline Login Fee UPI Card right inside Step 4 */}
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
                        <h3 className="text-sm font-bold text-ink">
                          {t.appOverview.loginFeeCardTitle}
                        </h3>
                        <p className="text-xs text-ink-muted">
                          {app.loginFee.collected
                            ? `${t.appOverview.loginFeePaid} ${app.loginFee.mode}`
                            : t.appOverview.loginFeeDue}
                        </p>
                      </div>
                    </div>
                    {app.loginFee.collected ? (
                      <StatusChip variant="success" label={formatInr(app.loginFee.amount)} />
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLoginFeeOpen(true)}
                        className="min-h-[42px] shrink-0 rounded-xl bg-brand px-3 text-xs font-semibold text-white"
                      >
                        {t.appOverview.collectUpiBtn}
                      </button>
                    )}
                  </div>
                </section>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Sticky Bottom Readiness / Next-Step Bar */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        {activeStep === null ? (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setPendingOpen(true)}
              className={cn(
                "flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold",
                hub.missingForNextMilestone.length > 0
                  ? "border-amber-200 bg-warning-tint text-warning"
                  : "border-emerald-200 bg-success-tint text-success"
              )}
            >
              {hub.missingForNextMilestone.length > 0 ? (
                <ShieldAlert className="h-4 w-4" />
              ) : (
                <ClipboardCheck className="h-4 w-4" />
              )}
              <span>{t.workspace.pendingWork}</span>
              <span className="rounded-full bg-surface px-1.5 py-0.5 text-[11px] tabular-nums">
                {hub.missingForNextMilestone.length}
              </span>
            </button>

            <button
              type="button"
              onClick={handleMilestoneSubmit}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-strong"
            >
              <Send className="h-4 w-4" />
              <span>{primaryMilestoneLabel}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveStep(null)}
              className="min-h-[46px] rounded-xl border border-border-strong bg-surface text-xs font-semibold text-ink"
            >
              {t.workspace.backToTasks}
            </button>
            <button
              type="button"
              onClick={() => setActiveStep(nextStepId)}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-brand text-xs font-semibold text-white hover:bg-brand-strong"
            >
              <span>{nextStepId ? t.common.next : t.workspace.backToTasks}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Pending Work Sheet */}
      <BottomSheet
        open={pendingOpen}
        onClose={() => setPendingOpen(false)}
        title={`${t.workspace.pendingWork} (${hub.missingForNextMilestone.length})`}
        subtitle={t.workspace.readinessTitle}
      >
        {hub.missingForNextMilestone.length === 0 ? (
          <div className="space-y-4 py-3 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
            <p className="text-sm font-bold text-ink">{t.workspace.pendingEmpty}</p>
            <button
              type="button"
              onClick={() => {
                setPendingOpen(false);
                handleMilestoneSubmit();
              }}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-success text-sm font-semibold text-white"
            >
              <span>{primaryMilestoneLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {hub.missingForNextMilestone.map((item) => {
              const label =
                t.workspace.pendingRules[
                  item.labelKey as keyof typeof t.workspace.pendingRules
                ] ?? item.fallbackLabel;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-border bg-surface-subtle/50 p-3 text-xs"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    <span className="font-medium text-ink">{label}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingOpen(false);
                      setActiveStep(item.targetStep);
                    }}
                    className="shrink-0 rounded-lg bg-brand px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    {t.workspace.resolveNow}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </BottomSheet>

      <LoginFeeUpiSheet
        open={loginFeeOpen}
        onClose={() => setLoginFeeOpen(false)}
        appId={app.id}
        applicantName={app.applicantName}
        amount={app.loginFee.amount}
      />
    </div>
  );
}
