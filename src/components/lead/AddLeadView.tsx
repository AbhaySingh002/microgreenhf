"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useReducer, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  Plus,
  RefreshCw,
  WifiOff,
  Zap,
} from "lucide-react";
import {
  ScreenBmAssign,
  ScreenS1CustomerMobile,
  ScreenS2ProductLeadType,
  ScreenS3Sourcing,
} from "@/components/lead/steps/QuickLeadScreens";
import {
  ScreenF1BranchSourcing,
  ScreenF2ProductLeadType,
  ScreenF3MobileConsentKyc,
  ScreenF4CustomerDetails,
  ScreenF5LiveCapture,
  ScreenF6Ownership,
} from "@/components/lead/steps/AssistedLeadScreens";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { OptionCard } from "@/components/ui/OptionCard";
import { StatusChip, TemperatureBadge } from "@/components/ui/StatusBadge";
import { StepShell } from "@/components/ui/StepShell";
import {
  PRODUCT_POLICY_META,
  findLoanProductById,
  resolveRegClass,
} from "@/config/loanProducts";
import { useLosStore } from "@/data/mockLosStore";
import { useLeadDraft } from "@/hooks/useLeadDraft";
import { useTranslation } from "@/i18n/LocaleProvider";
import {
  BRANCH_OFFICERS,
  CHANNEL_PARTNERS,
  MGHF_BRANCHES,
  SOURCING_CHANNELS,
  checkPhoneDedupe,
  maskAadhaarStrict,
  resolvePincodeIntelligence,
  splitSingleFullName,
} from "@/lib/leadCatalog";
import {
  FLOW_STEPS_BY_PATH,
  canAdvanceFromStep,
  createInitialMachineState,
  getActiveStepId,
  getStepProgressMeta,
  leadFlowReducer,
} from "@/lib/leadFlowMachine";
import type { KycMode, LeadDraftState, LeadTemperature } from "@/types/los";

type DoneSummary = {
  queuedOffline: boolean;
  leadId?: string;
  leadNo: string;
  appId?: string;
  leadType: LeadTemperature;
  kycMode: KycMode;
  assignedName: string;
  customerName: string;
  path: "bm_quick" | "so_20sec" | "so_full";
};

/**
 * Role-Aware Sequential Intake Orchestrator (Revision 2).
 * Supports BM Quick (S1 -> S2 -> S3 -> Assign), SO 20-sec (S1 -> S2 -> S3),
 * and SO Full (F1 -> F2 -> F3 -> F4 -> F5 -> F6) via strictly linear FSM.
 */
export function AddLeadView() {
  const router = useRouter();
  const { locale, t } = useTranslation();
  const {
    leads,
    activeRole,
    setActiveRole,
    currentOfficer,
    isOffline,
    submitLeadOrQueue,
    startApplication,
  } = useLosStore();

  const {
    draft,
    hydrated,
    resumedBanner,
    dismissResumedBanner,
    updateDraft,
    discardDraft,
  } = useLeadDraft();

  const [machine, dispatch] = useReducer(
    leadFlowReducer,
    activeRole,
    createInitialMachineState
  );
  const [doneSummary, setDoneSummary] = useState<DoneSummary | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  // Sync defaults cleanly on role toggle
  useEffect(() => {
    dispatch({ type: "INIT_ROLE", role: activeRole });
    if (activeRole === "bm") {
      updateDraft({
        flowPath: "bm_quick",
        sourcingChannelId: "branch_walk_in",
        assignedOfficerId: BRANCH_OFFICERS[0].id,
      });
    } else {
      updateDraft({
        sourcingChannelId: "dst",
        assignedOfficerId: currentOfficer.id,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRole]);

  // Restore draft step cleanly when saved Revision-2 progress matches known path
  useEffect(() => {
    if (!hydrated || !resumedBanner) return;
    if (
      draft.flowPath &&
      FLOW_STEPS_BY_PATH[draft.flowPath] &&
      typeof draft.currentStep === "number"
    ) {
      dispatch({
        type: "HYDRATE_PROGRESS",
        path: draft.flowPath,
        stepIndex: Math.max(0, draft.currentStep - 1),
        showSoChooser: false,
      });
    }
  }, [hydrated, resumedBanner, draft.flowPath, draft.currentStep]);

  const activeStepId = getActiveStepId(machine);
  const progress = getStepProgressMeta(machine);

  const selectedProduct = useMemo(
    () => findLoanProductById(draft.productCategoryId),
    [draft.productCategoryId]
  );
  const selectedPolicy = PRODUCT_POLICY_META[selectedProduct.id];
  const selectedChannel = useMemo(
    () =>
      SOURCING_CHANNELS.find((c) => c.id === draft.sourcingChannelId) ??
      SOURCING_CHANNELS[0],
    [draft.sourcingChannelId]
  );
  const selectedPartner = useMemo(
    () => CHANNEL_PARTNERS.find((p) => p.id === draft.partnerId),
    [draft.partnerId]
  );
  const selectedBranch = useMemo(
    () => MGHF_BRANCHES.find((b) => b.id === draft.branchId) ?? MGHF_BRANCHES[0],
    [draft.branchId]
  );

  const handlePatch = (patch: Partial<LeadDraftState>) => {
    dispatch({ type: "MARK_DIRTY" });
    updateDraft((prev) => ({
      ...prev,
      ...patch,
      flowPath: machine.path,
      currentStep: (machine.stepIndex + 1) as 1 | 2 | 3 | 4 | 5 | 6,
    }));
  };

  const commitFinalLead = (overrideDraft?: LeadDraftState) => {
    const finalDraft = overrideDraft ?? draft;
    const isSelfAssignedFlow = machine.path === "so_20sec";
    const assignedId = isSelfAssignedFlow
      ? currentOfficer.id
      : finalDraft.assignedOfficerId || currentOfficer.id;
    const officerObj =
      BRANCH_OFFICERS.find((o) => o.id === assignedId) ?? currentOfficer;

    const split = splitSingleFullName(
      finalDraft.customerNameSingle ||
        `${finalDraft.firstName} ${finalDraft.lastName}`
    );
    const resolvedFirst =
      finalDraft.firstName.trim() || split.firstName || "Borrower";
    const resolvedLast = finalDraft.lastName.trim() || split.lastName || "";
    const resolvedFullName = [resolvedFirst, finalDraft.middleName, resolvedLast]
      .filter((s) => s && s.trim())
      .join(" ");

    const effectivePresentAddr = finalDraft.presentSameAsPermanent
      ? finalDraft.permanentAddress.trim()
      : finalDraft.presentAddress.trim() ||
        finalDraft.currentAddress.trim() ||
        `${selectedBranch.city} Market Area`;
    const effectivePresentPin = finalDraft.presentSameAsPermanent
      ? finalDraft.permanentPincode.trim()
      : finalDraft.presentPincode.trim() ||
        finalDraft.currentPincode.trim() ||
        "302019";

    const resolvedPermAddr =
      finalDraft.permanentAddress.trim() || effectivePresentAddr;
    const resolvedPermPin =
      finalDraft.permanentPincode.trim() || effectivePresentPin;

    const dedupe = checkPhoneDedupe(finalDraft.phone, leads);
    const pincodeMeta =
      resolvePincodeIntelligence(effectivePresentPin) ?? undefined;

    // Strictly manual Lead Type — zero automatic derivation anywhere
    const explicitLeadType: LeadTemperature =
      finalDraft.leadType ?? finalDraft.nature ?? "warm";

    // Silent KYC mode: quick paths default to MANUAL; Full flow preserves chosen DIGILOCKER/MANUAL
    const resolvedKycMode: KycMode =
      machine.path === "so_full" ? finalDraft.kyc_mode : "MANUAL";

    const resolvedRegClass = resolveRegClass(
      selectedProduct.id,
      finalDraft.subCategoryId,
      finalDraft.endUse
    );

    const submitResult = submitLeadOrQueue({
      productId: selectedProduct.id,
      product: selectedProduct.label,
      productCategory: selectedProduct.label,
      productSubCategory: finalDraft.subCategoryId,
      purpose: finalDraft.subCategoryId || selectedProduct.purposes[0],
      endUse: finalDraft.endUse,
      regClass: resolvedRegClass,
      scheme: selectedPolicy.scheme,
      customerType: "Individual",
      customerName: resolvedFullName,
      firstName: resolvedFirst,
      middleName: finalDraft.middleName.trim(),
      lastName: resolvedLast,
      phone: finalDraft.phone.trim(),
      email: finalDraft.email.trim() || undefined,
      panNumber: finalDraft.panNumber.trim() || undefined,
      pincode: effectivePresentPin,
      pincodeMeta,
      address: effectivePresentAddr,
      permanentAddress: resolvedPermAddr,
      permanentPincode: resolvedPermPin,
      propertyFinalized: finalDraft.propertyFinalized,
      propertyType: finalDraft.propertyType,
      propertyValueEstimate: finalDraft.propertyValueEstimate,
      ownsShopOrBusiness: finalDraft.ownsShopOrBusiness,
      shopOwnership: finalDraft.shopOwnership,
      coApplicants: finalDraft.coApplicants,
      existingObligations: finalDraft.obligations,
      requestedAmount: finalDraft.requestedAmount,
      tenureMonths: selectedPolicy.defaultTenureMonths,
      sourcingChannel: selectedChannel.label,
      channelType: selectedChannel.code,
      channelCode: finalDraft.partnerId || selectedPartner?.id || "1001",
      channelPartnerId: finalDraft.partnerId || undefined,
      channelPartnerName: selectedPartner?.name,
      branchId: selectedBranch.id,
      branchName: selectedBranch.name,
      branchAddress: selectedBranch.pinpointAddress,
      branchGeo: { lat: selectedBranch.lat, lng: selectedBranch.lng },
      leadType: explicitLeadType,
      nature: explicitLeadType,
      kyc_mode: resolvedKycMode,
      intakeVerificationMode: resolvedKycMode === "DIGILOCKER" ? "digilocker" : "manual",
      gender: finalDraft.gender,
      digiLockerPhotoUrl: finalDraft.digiLockerPhotoUrl,
      liveCaptures: finalDraft.liveCaptures,
      dedupeStatus: dedupe.duplicate ? "possible_match" : "clear",
      phoneVerified: Boolean(
        finalDraft.dncConsentLog && finalDraft.consentMode !== "remote_link"
      ),
      consentLanguage: locale,
      consentMode: finalDraft.consentMode ?? "desk_otp",
      consentTextVersion: "MGHF-DNC-DPDP-v2.1",
      dncConsentLog: finalDraft.dncConsentLog ?? undefined,
      digiLockerPrefill:
        resolvedKycMode === "DIGILOCKER" && finalDraft.digiLockerStatus === "pulled"
          ? {
              aadhaarMasked: maskAadhaarStrict(
                finalDraft.digiLockerAadhaarMasked ?? finalDraft.phone.slice(-4)
              ),
              ckycId: finalDraft.digiLockerCkycId ?? "10040012994421",
              panNumber:
                finalDraft.digiLockerPan || finalDraft.panNumber || undefined,
            }
          : undefined,
      dob: finalDraft.dob,
      assignedToOfficerId: officerObj.id,
      assignedToOfficerName: `${officerObj.name} (${officerObj.id})`,
      assignedByBm: activeRole === "bm",
      assignedInstruction: finalDraft.assignedInstruction,
      followUpDate: finalDraft.followUpDate,
      remarks: finalDraft.remarks,
    });

    discardDraft();
    dispatch({ type: "MARK_DONE" });

    if (submitResult.queued) {
      setDoneSummary({
        queuedOffline: true,
        leadNo: submitResult.queueItem.leadPreviewNo,
        leadType: explicitLeadType,
        kycMode: resolvedKycMode,
        assignedName: officerObj.name,
        customerName: resolvedFullName,
        path: machine.path,
      });
      return;
    }

    setDoneSummary({
      queuedOffline: false,
      leadId: submitResult.lead.id,
      leadNo: submitResult.lead.leadNo,
      appId: submitResult.app.id,
      leadType: submitResult.lead.leadType ?? submitResult.lead.nature,
      kycMode: resolvedKycMode,
      assignedName: officerObj.name,
      customerName: resolvedFullName,
      path: machine.path,
    });
  };

  const handleStepCta = () => {
    const steps = FLOW_STEPS_BY_PATH[machine.path].length;
    if (machine.stepIndex + 1 >= steps) {
      commitFinalLead();
      return;
    }
    const nextIdx = machine.stepIndex + 1;
    updateDraft({
      flowPath: machine.path,
      currentStep: (nextIdx + 1) as 1 | 2 | 3 | 4 | 5 | 6,
    });
    dispatch({ type: "ADVANCE", draft });
  };

  const handleBack = () => {
    if (doneSummary) {
      router.push("/");
      return;
    }
    if (!machine.showSoChooser && machine.stepIndex > 0) {
      dispatch({ type: "GO_BACK" });
      return;
    }
    if (!machine.showSoChooser && machine.role === "sales_officer") {
      dispatch({ type: "GO_BACK" });
      return;
    }
    if (machine.dirty) {
      setLeaveConfirmOpen(true);
      return;
    }
    router.push("/");
  };

  const handleResetAll = () => {
    discardDraft();
    setDoneSummary(null);
    dispatch({ type: "RESET", role: activeRole });
  };

  const isFinalStep =
    (machine.path === "bm_quick" && activeStepId === "bm_assign") ||
    (machine.path === "so_20sec" && activeStepId === "s3_sourcing") ||
    (machine.path === "so_full" && activeStepId === "f6_ownership");

  const ctaValid = canAdvanceFromStep(activeStepId, draft);
  const ctaLabel =
    activeStepId === "bm_assign"
      ? t.leadFlows.a3SubmitBtn
      : machine.path === "so_20sec" && activeStepId === "s3_sourcing"
        ? t.leadFlows.doneSelfAssignBtn
        : isFinalStep
          ? t.leadIntake.createLeadBtn
          : t.common.continue;

  const roleHeaderPill = !doneSummary ? (
    <button
      type="button"
      onClick={() => setActiveRole(activeRole === "bm" ? "sales_officer" : "bm")}
      aria-label="Switch demo role between Branch Manager and Sales Officer"
      className="min-h-[44px] min-w-[44px] rounded-lg border border-border bg-surface-subtle px-2.5 text-[11px] font-bold text-brand hover:bg-brand-tint/40"
    >
      {activeRole === "bm" ? "BM" : "SO"}
    </button>
  ) : null;

  /* ==================== SUCCESS SCREEN ==================== */
  if (doneSummary) {
    const typeLabel =
      doneSummary.leadType === "hot"
        ? t.applications.hot
        : doneSummary.leadType === "warm"
          ? t.applications.warm
          : t.applications.cold;

    return (
      <StepShell
        title={t.leadWizard.pageTitle}
        headerAction={roleHeaderPill}
        isOffline={isOffline}
        hideFooter
      >
        <div className="my-4 space-y-5 rounded-2xl border border-border bg-surface p-5 text-center shadow-xs">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${
              doneSummary.queuedOffline
                ? "bg-warning-tint text-warning"
                : "bg-success-tint text-success"
            }`}
          >
            {doneSummary.queuedOffline ? (
              <WifiOff className="h-7 w-7" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            )}
          </div>

          <div>
            <h1 className="text-xl font-bold text-ink">
              {doneSummary.queuedOffline
                ? t.leadFlows.doneOfflineTitle
                : t.leadWizard.doneHeading}
            </h1>
            <p className="mt-1 text-xs text-ink-muted">
              {doneSummary.queuedOffline
                ? t.leadFlows.doneOfflineSub
                : t.leadFlows.doneQueueSent.replace("{officer}", doneSummary.assignedName)}
            </p>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/60 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">{t.leadDetail.leadNo}</span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {doneSummary.leadNo}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">{t.leadFlows.leadTypeLabel}</span>
              <TemperatureBadge nature={doneSummary.leadType} label={typeLabel} />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-ink-muted">{t.leadFlows.doneKycStatusLabel}</span>
              <StatusChip
                variant={doneSummary.kycMode === "DIGILOCKER" ? "success" : "warning"}
                label={
                  doneSummary.kycMode === "DIGILOCKER"
                    ? t.leadFlows.f4DigiVerifiedChip
                    : t.leadFlows.f4ManualChip
                }
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            {!doneSummary.queuedOffline &&
            doneSummary.appId &&
            doneSummary.path !== "bm_quick" ? (
              <button
                type="button"
                onClick={() => {
                  startApplication(doneSummary.appId!);
                  router.push(`/applications/${doneSummary.appId}/workspace`);
                }}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white shadow-sm hover:bg-brand-dark"
              >
                <Camera className="h-4.5 w-4.5" aria-hidden="true" />
                <span>
                  {doneSummary.kycMode === "DIGILOCKER"
                    ? t.dashboard.ctaTasks
                    : t.leadFlows.doneStartKyc}
                </span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleResetAll}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-brand/30 bg-brand-tint/35 px-4 text-sm font-bold text-brand hover:bg-brand-tint/55"
            >
              <Plus className="h-4.5 w-4.5" aria-hidden="true" />
              <span>{t.leadFlows.doneCreateAnother}</span>
            </button>

            <button
              type="button"
              onClick={() => router.push("/")}
              className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-subtle"
            >
              {t.leadWizard.doneGoHome}
            </button>
          </div>
        </div>
      </StepShell>
    );
  }

  /* ==================== SO MODE CHOOSER SCREEN ==================== */
  if (machine.showSoChooser) {
    return (
      <StepShell
        title={t.leadWizard.pageTitle}
        stepLabel={t.leadFlows.soRoleChip}
        onBack={handleBack}
        backLabel={t.common.back}
        headerAction={roleHeaderPill}
        isOffline={isOffline}
        hideFooter
      >
        <div className="space-y-5">
          {resumedBanner ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs">
              <span className="font-semibold text-ink-muted">
                {t.leadWizard.resumedNote}
              </span>
              <button
                type="button"
                onClick={() => {
                  discardDraft();
                  dismissResumedBanner();
                }}
                className="inline-flex min-h-[44px] items-center gap-1 font-bold text-brand underline"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>{t.leadWizard.startOver}</span>
              </button>
            </div>
          ) : null}

          <div>
            <h1 className="text-xl font-bold text-ink">{t.leadFlows.chooserTitle}</h1>
            <p className="mt-1 text-xs text-ink-muted">{t.leadFlows.chooserSub}</p>
          </div>

          <div className="space-y-3">
            <OptionCard
              mode="action"
              icon={Zap}
              title={t.leadFlows.so20Title}
              description={t.leadFlows.so20Desc}
              badge={t.leadFlows.so20Badge}
              badgeTone="brand"
              onClick={() => {
                updateDraft({
                  flowPath: "so_20sec",
                  currentStep: 1,
                  sourcingChannelId: "dst",
                  kyc_mode: "MANUAL",
                  assignedOfficerId: currentOfficer.id,
                });
                dispatch({ type: "SELECT_SO_PATH", path: "so_20sec" });
              }}
            />

            <OptionCard
              mode="action"
              icon={ClipboardList}
              title={t.leadFlows.soFullTitle}
              description={t.leadFlows.soFullDesc}
              badge={t.leadFlows.soFullBadge}
              badgeTone="success"
              onClick={() => {
                updateDraft({
                  flowPath: "so_full",
                  currentStep: 1,
                  sourcingChannelId: "dst",
                  assignedOfficerId: currentOfficer.id,
                });
                dispatch({ type: "SELECT_SO_PATH", path: "so_full" });
              }}
            />
          </div>
        </div>
      </StepShell>
    );
  }

  const stepLabel = t.leadWizard.stepProgress
    .replace("{current}", String(progress.current))
    .replace("{total}", String(progress.total));

  return (
    <>
      <StepShell
        title={t.leadWizard.pageTitle}
        stepNumber={progress.current}
        totalSteps={progress.total}
        stepLabel={`${
          activeRole === "bm" ? t.leadFlows.bmRoleChip : t.leadFlows.soRoleChip
        } · ${stepLabel}`}
        onBack={handleBack}
        backLabel={t.common.back}
        headerAction={roleHeaderPill}
        isOffline={isOffline}
        ctaLabel={ctaLabel}
        ctaDisabled={!ctaValid}
        ctaVariant={isFinalStep ? "success" : "brand"}
        onCtaClick={handleStepCta}
      >
        <div role="status" aria-live="polite" className="sr-only">
          {stepLabel}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeStepId}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.16 }}
          >
            {activeStepId === "s1_customer_mobile" ? (
              <ScreenS1CustomerMobile
                draft={draft}
                leads={leads}
                onPatch={handlePatch}
                onAutoAdvance={(nextDraft) => {
                  const nextIdx = machine.stepIndex + 1;
                  updateDraft({
                    flowPath: machine.path,
                    currentStep: (nextIdx + 1) as 1 | 2 | 3 | 4 | 5 | 6,
                  });
                  dispatch({ type: "ADVANCE", draft: nextDraft });
                }}
              />
            ) : activeStepId === "s2_product_lead_type" ? (
              <ScreenS2ProductLeadType draft={draft} onPatch={handlePatch} />
            ) : activeStepId === "s3_sourcing" ? (
              <ScreenS3Sourcing draft={draft} onPatch={handlePatch} />
            ) : activeStepId === "bm_assign" ? (
              <ScreenBmAssign
                draft={draft}
                currentOfficer={currentOfficer}
                onPatch={handlePatch}
              />
            ) : activeStepId === "f1_branch_sourcing" ? (
              <ScreenF1BranchSourcing draft={draft} onPatch={handlePatch} />
            ) : activeStepId === "f2_product_lead_type" ? (
              <ScreenF2ProductLeadType draft={draft} onPatch={handlePatch} />
            ) : activeStepId === "f3_mobile_consent_kyc" ? (
              <ScreenF3MobileConsentKyc draft={draft} leads={leads} onPatch={handlePatch} />
            ) : activeStepId === "f4_customer_details" ? (
              <ScreenF4CustomerDetails draft={draft} onPatch={handlePatch} />
            ) : activeStepId === "f5_live_capture" ? (
              <ScreenF5LiveCapture draft={draft} onPatch={handlePatch} />
            ) : activeStepId === "f6_ownership" ? (
              <ScreenF6Ownership
                draft={draft}
                currentOfficer={currentOfficer}
                onPatch={handlePatch}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </StepShell>

      <ModalDialog
        open={leaveConfirmOpen}
        onClose={() => setLeaveConfirmOpen(false)}
        title={t.leadFlows.leaveConfirmTitle}
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-ink-muted">
            {t.leadFlows.leaveConfirmDesc}
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setLeaveConfirmOpen(false)}
              className="min-h-[44px] rounded-xl border border-border-strong bg-surface text-xs font-semibold text-ink"
            >
              {t.leadFlows.leaveStay}
            </button>
            <button
              type="button"
              onClick={() => {
                setLeaveConfirmOpen(false);
                router.push("/");
              }}
              className="min-h-[44px] rounded-xl bg-brand text-xs font-bold text-white"
            >
              {t.leadFlows.leaveSaveExit}
            </button>
          </div>
        </div>
      </ModalDialog>
    </>
  );
}
