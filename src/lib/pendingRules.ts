import { computeShopAssessedIncome, getRbiMaxLtvPct } from "@/lib/formatters";
import type { Application, Lead, PendingWorkItem } from "@/types/los";

/**
 * Evaluate stage-gate requirements across the 11-stage LOS pipeline.
 * Maps every missing requirement directly to one of the 4 plain-language Task Hub steps.
 */
export function evaluatePendingWork(
  app: Application,
  lead?: Lead
): {
  eligibilityBlockers: PendingWorkItem[];
  ddeBlockers: PendingWorkItem[];
  reviewPdBlockers: PendingWorkItem[];
  sanctionBlockers: PendingWorkItem[];
  postSanctionBlockers: PendingWorkItem[];
  allPending: PendingWorkItem[];
} {
  const eligibilityBlockers: PendingWorkItem[] = [];
  const ddeBlockers: PendingWorkItem[] = [];
  const reviewPdBlockers: PendingWorkItem[] = [];
  const sanctionBlockers: PendingWorkItem[] = [];
  const postSanctionBlockers: PendingWorkItem[] = [];

  if (lead) {
    const { consents } = lead;
    if (!consents.bureauPull || !consents.ckycDigiLocker) {
      eligibilityBlockers.push({
        id: "consent",
        labelKey: "consent",
        fallbackLabel: "Get customer agreement (RBI consent)",
        targetStep: "person_kyc",
        targetSub: "consent",
        blockingFor: "dde",
      });
    }
  }

  if (!app.kyc.profilePhotoCaptured || !app.kyc.digiLockerDone) {
    eligibilityBlockers.push({
      id: "aadhaar",
      labelKey: "aadhaar",
      fallbackLabel: "Take customer photo & check Aadhaar",
      targetStep: "person_kyc",
      targetSub: "kyc",
      blockingFor: "dde",
    });
  }

  if (!app.kyc.panVerified) {
    eligibilityBlockers.push({
      id: "pan",
      labelKey: "pan",
      fallbackLabel: "Check PAN card details",
      targetStep: "person_kyc",
      targetSub: "kyc",
      blockingFor: "dde",
    });
  }

  if (!app.addresses.currentAddress.trim()) {
    eligibilityBlockers.push({
      id: "currentAddress",
      labelKey: "currentAddress",
      fallbackLabel: "Confirm home address",
      targetStep: "person_kyc",
      targetSub: "address",
      blockingFor: "dde",
    });
  }

  if (!app.addresses.shopAddress.trim()) {
    eligibilityBlockers.push({
      id: "shopAddress",
      labelKey: "shopAddress",
      fallbackLabel: "Confirm shop address",
      targetStep: "person_kyc",
      targetSub: "address",
      blockingFor: "dde",
    });
  }

  if (app.bureaus.length === 0) {
    eligibilityBlockers.push({
      id: "bureau",
      labelKey: "bureau",
      fallbackLabel: "Check credit score (CIBIL / CRIF)",
      targetStep: "credit_fee",
      targetSub: "bureau",
      blockingFor: "dde",
    });
  }

  if (!app.loginFee.collected) {
    ddeBlockers.push({
      id: "loginFee",
      labelKey: "loginFee",
      fallbackLabel: "Collect ₹1,180 login fee via UPI or receipt",
      targetStep: "credit_fee",
      targetSub: "fee",
      blockingFor: "review",
    });
  }

  const { assessedNetIncome } = computeShopAssessedIncome(app.shopCashFlow);
  if (assessedNetIncome <= 0) {
    ddeBlockers.push({
      id: "shopPd",
      labelKey: "shopPd",
      fallbackLabel: "Enter shop daily cash & UPI sales",
      targetStep: "shop_pd",
      targetSub: "sales",
      blockingFor: "review",
    });
  }

  const missingMandatoryDocs = app.documents.some(
    (d) => d.required && d.status === "pending"
  );
  if (missingMandatoryDocs) {
    ddeBlockers.push({
      id: "docs",
      labelKey: "docs",
      fallbackLabel: "Upload required shop & house papers",
      targetStep: "house_docs",
      targetSub: "docs",
      blockingFor: "review",
    });
  }

  const allFiCaptured = app.shopCashFlow.fiPhotos.every((p) => p.captured);
  if (!allFiCaptured) {
    reviewPdBlockers.push({
      id: "fiPhotos",
      labelKey: "fiPhotos",
      fallbackLabel: "Take 4 geo-tagged shop & home photos",
      targetStep: "shop_pd",
      targetSub: "photos",
      blockingFor: "sanction",
    });
  }

  const maxLtv = getRbiMaxLtvPct(app.requestedAmount);
  const actualLtv =
    app.collateral.estimatedMarketValue > 0
      ? (app.requestedAmount / app.collateral.estimatedMarketValue) * 100
      : 999;

  if (
    app.collateral.estimatedMarketValue <= 0 ||
    actualLtv > maxLtv ||
    app.collateral.legalStatus !== "Cleared" ||
    app.collateral.technicalStatus !== "Cleared"
  ) {
    reviewPdBlockers.push({
      id: "collateral",
      labelKey: "collateral",
      fallbackLabel: "Complete house valuation, legal & technical checks",
      targetStep: "house_docs",
      targetSub: "collateral",
      blockingFor: "sanction",
    });
  }

  if (!app.kfs.borrowerAcknowledged) {
    sanctionBlockers.push({
      id: "kfsAck",
      labelKey: "kfsAck",
      fallbackLabel: "Explain & confirm Loan Summary Sheet (KFS)",
      targetStep: "house_docs",
      blockingFor: "post_sanction",
    });
  }

  if (!app.postSanction.eSignDone || !app.postSanction.eNachDone) {
    postSanctionBlockers.push({
      id: "eSignEnach",
      labelKey: "eSignEnach",
      fallbackLabel: "Complete Aadhaar e-Sign & auto-debit mandate",
      targetStep: "house_docs",
      blockingFor: "disbursement",
    });
  }

  return {
    eligibilityBlockers,
    ddeBlockers,
    reviewPdBlockers,
    sanctionBlockers,
    postSanctionBlockers,
    allPending: [...eligibilityBlockers, ...ddeBlockers, ...reviewPdBlockers],
  };
}
