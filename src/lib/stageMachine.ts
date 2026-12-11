import { computeShopAssessedIncome, getRbiMaxLtvPct, getStageIndex, LOS_STAGE_ORDER } from "@/lib/formatters";
import { evaluatePendingWork } from "@/lib/pendingRules";
import type { Application, Lead, LosStageId, PendingWorkItem, WorkspaceStepId } from "@/types/los";

export const STAGE_STATUS_LABELS: Record<LosStageId, string> = {
  enquiry: "New Lead",
  eligibility_check: "Person & Credit Check",
  dde: "Shop & House Data Entry",
  review: "Branch Review",
  pd: "Shop Visit Verification",
  recommendation: "Ready for Approval",
  sanction: "Loan Approved (KFS)",
  post_sanction: "Signing & Auto-Debit",
  disbursement_maker: "Payout Ready",
  disbursement_checker: "Part Disbursed",
  disbursed: "Loan Disbursed",
};

/**
 * Pure stage-gate validator: enforces sequential non-regressing progression in mobile UI.
 * Never allows jumping ahead of unmet prerequisites in standard mode.
 */
export function validateStageTransition(
  app: Application,
  lead: Lead | undefined,
  targetStage: LosStageId,
  boardOverride = false
): { allowed: boolean; missingItems: PendingWorkItem[] } {
  if (boardOverride) {
    return { allowed: true, missingItems: [] };
  }

  const currentIdx = getStageIndex(app.stage);
  const targetIdx = getStageIndex(targetStage);

  if (targetIdx <= currentIdx) {
    return { allowed: false, missingItems: [] };
  }

  const rules = evaluatePendingWork(app, lead);

  if (targetIdx >= getStageIndex("dde") && rules.eligibilityBlockers.length > 0) {
    return { allowed: false, missingItems: rules.eligibilityBlockers };
  }

  if (targetIdx >= getStageIndex("review") && rules.ddeBlockers.length > 0) {
    return { allowed: false, missingItems: rules.ddeBlockers };
  }

  if (targetIdx >= getStageIndex("sanction") && rules.reviewPdBlockers.length > 0) {
    return { allowed: false, missingItems: rules.reviewPdBlockers };
  }

  if (targetIdx >= getStageIndex("post_sanction") && rules.sanctionBlockers.length > 0) {
    return { allowed: false, missingItems: rules.sanctionBlockers };
  }

  if (targetIdx >= getStageIndex("disbursement_maker") && rules.postSanctionBlockers.length > 0) {
    return { allowed: false, missingItems: rules.postSanctionBlockers };
  }

  return { allowed: true, missingItems: [] };
}

export type TaskStepSummary = {
  id: WorkspaceStepId;
  stepNumber: 1 | 2 | 3 | 4;
  doneItems: number;
  totalItems: number;
  isComplete: boolean;
  missingCount: number;
};

/** Computes progress for the 4 simplified plain-language field tasks. */
export function getTaskHubSummary(
  app: Application,
  lead?: Lead
): {
  steps: TaskStepSummary[];
  completedSteps: number;
  recommendedStep: WorkspaceStepId;
  nextMilestoneStage: LosStageId | null;
  readyForNextMilestone: boolean;
  missingForNextMilestone: PendingWorkItem[];
} {
  // Step 1: Person & Family KYC (4 checks: Photo+Aadhaar, PAN, Addresses, Consent)
  const consentOk = lead ? lead.consents.bureauPull && lead.consents.ckycDigiLocker : true;
  const s1Checks = [
    app.kyc.profilePhotoCaptured && app.kyc.digiLockerDone,
    app.kyc.panVerified,
    Boolean(app.addresses.currentAddress.trim() && app.addresses.shopAddress.trim()),
    consentOk,
  ];
  const s1Done = s1Checks.filter(Boolean).length;

  // Step 2: Shop Visit & Daily Sales (2 checks: Assessed Income > 0, 4 Geo FI Photos)
  const { assessedNetIncome } = computeShopAssessedIncome(app.shopCashFlow);
  const allFi = app.shopCashFlow.fiPhotos.every((p) => p.captured);
  const s2Checks = [assessedNetIncome > 0, allFi];
  const s2Done = s2Checks.filter(Boolean).length;

  // Step 3: House Value & Papers (2 checks: Collateral+LTV+Legal/Tech, Mandatory Docs)
  const maxLtv = getRbiMaxLtvPct(app.requestedAmount);
  const actualLtv =
    app.collateral.estimatedMarketValue > 0
      ? (app.requestedAmount / app.collateral.estimatedMarketValue) * 100
      : 999;
  const collateralOk =
    app.collateral.estimatedMarketValue > 0 &&
    actualLtv <= maxLtv &&
    app.collateral.legalStatus === "Cleared" &&
    app.collateral.technicalStatus === "Cleared";
  const docsOk = !app.documents.some((d) => d.required && d.status === "pending");
  const s3Checks = [collateralOk, docsOk];
  const s3Done = s3Checks.filter(Boolean).length;

  // Step 4: Credit Check & Login Fee (2 checks: Bureau report, Login fee)
  const s4Checks = [app.bureaus.length > 0, app.loginFee.collected];
  const s4Done = s4Checks.filter(Boolean).length;

  const steps: TaskStepSummary[] = [
    {
      id: "person_kyc",
      stepNumber: 1,
      doneItems: s1Done,
      totalItems: s1Checks.length,
      isComplete: s1Done === s1Checks.length,
      missingCount: s1Checks.length - s1Done,
    },
    {
      id: "shop_pd",
      stepNumber: 2,
      doneItems: s2Done,
      totalItems: s2Checks.length,
      isComplete: s2Done === s2Checks.length,
      missingCount: s2Checks.length - s2Done,
    },
    {
      id: "house_docs",
      stepNumber: 3,
      doneItems: s3Done,
      totalItems: s3Checks.length,
      isComplete: s3Done === s3Checks.length,
      missingCount: s3Checks.length - s3Done,
    },
    {
      id: "credit_fee",
      stepNumber: 4,
      doneItems: s4Done,
      totalItems: s4Checks.length,
      isComplete: s4Done === s4Checks.length,
      missingCount: s4Checks.length - s4Done,
    },
  ];

  const firstIncomplete = steps.find((s) => !s.isComplete);
  const recommendedStep: WorkspaceStepId = firstIncomplete ? firstIncomplete.id : "person_kyc";
  const completedSteps = steps.filter((s) => s.isComplete).length;

  const currentIdx = getStageIndex(app.stage);
  const rules = evaluatePendingWork(app, lead);

  let nextMilestoneStage: LosStageId | null = null;
  let missingForNextMilestone: PendingWorkItem[] = [];

  if (currentIdx < getStageIndex("dde")) {
    nextMilestoneStage = "dde";
    missingForNextMilestone = rules.eligibilityBlockers;
  } else if (currentIdx < getStageIndex("review")) {
    nextMilestoneStage = "review";
    missingForNextMilestone = rules.ddeBlockers;
  } else if (currentIdx < getStageIndex("sanction")) {
    nextMilestoneStage = "sanction";
    missingForNextMilestone = [...rules.ddeBlockers, ...rules.reviewPdBlockers];
  } else if (currentIdx < getStageIndex("post_sanction")) {
    nextMilestoneStage = "post_sanction";
    missingForNextMilestone = rules.sanctionBlockers;
  } else if (currentIdx < getStageIndex("disbursement_maker")) {
    nextMilestoneStage = "disbursement_maker";
    missingForNextMilestone = rules.postSanctionBlockers;
  } else if (currentIdx < getStageIndex("disbursed")) {
    nextMilestoneStage = "disbursed";
  }

  return {
    steps,
    completedSteps,
    recommendedStep,
    nextMilestoneStage,
    readyForNextMilestone: missingForNextMilestone.length === 0,
    missingForNextMilestone,
  };
}

/** Map legacy ?tab= query strings cleanly onto one of the 4 Task Hub steps. */
export function resolveStepFromQuery(
  stepParam: string | null,
  tabParam: string | null
): WorkspaceStepId | null {
  if (
    stepParam === "person_kyc" ||
    stepParam === "shop_pd" ||
    stepParam === "house_docs" ||
    stepParam === "credit_fee"
  ) {
    return stepParam;
  }
  switch (tabParam) {
    case "kyc":
    case "customers":
    case "address":
      return "person_kyc";
    case "shop_pd":
      return "shop_pd";
    case "collateral":
    case "documents":
    case "deviations":
      return "house_docs";
    case "bureau":
      return "credit_fee";
    default:
      return null;
  }
}

/** Returns the exact route + plain-language CTA key for an application's current stage. */
export function getNextActionRoute(app: Application): {
  href: string;
  actionKind: "start" | "tasks" | "kfs" | "signing" | "payout" | "done";
} {
  const idx = getStageIndex(app.stage);
  if (idx === getStageIndex("enquiry")) {
    return { href: `/applications/${app.id}`, actionKind: "start" };
  }
  if (idx < getStageIndex("sanction")) {
    return { href: `/applications/${app.id}/workspace`, actionKind: "tasks" };
  }
  if (idx === getStageIndex("sanction")) {
    return { href: `/applications/${app.id}/kfs-sanction`, actionKind: "kfs" };
  }
  if (idx === getStageIndex("post_sanction")) {
    return { href: `/applications/${app.id}/post-sanction`, actionKind: "signing" };
  }
  if (idx < getStageIndex("disbursed")) {
    return { href: `/applications/${app.id}/disbursement`, actionKind: "payout" };
  }
  return { href: `/applications/${app.id}/disbursement`, actionKind: "done" };
}

export function getNextSequentialStage(stage: LosStageId): LosStageId | null {
  const idx = getStageIndex(stage);
  return idx >= 0 && idx < LOS_STAGE_ORDER.length - 1 ? LOS_STAGE_ORDER[idx + 1] : null;
}
