/// <reference types="bun" />
import { describe, expect, it } from "bun:test";
import { LOS_STAGE_ORDER } from "@/lib/formatters";
import { evaluatePendingWork } from "@/lib/pendingRules";
import {
  getNextActionRoute,
  getTaskHubSummary,
  resolveStepFromQuery,
  STAGE_STATUS_LABELS,
  validateStageTransition,
} from "@/lib/stageMachine";
import type { Application, Lead } from "@/types/los";

function makeBaseLead(): Lead {
  return {
    id: "lead-1",
    leadNo: "555001",
    customerName: "Test Shop",
    customerType: "Individual",
    phone: "9829000001",
    phoneVerified: true,
    product: "Self-Construction",
    scheme: "Micro Housing",
    pincode: "302019",
    address: "Shop 1, Jaipur",
    distanceKm: 1.2,
    requestedAmount: 600_000,
    purpose: "Construction",
    tenureMonths: 120,
    channelType: "RO",
    channelCode: "1001",
    nature: "hot",
    followUpDate: "2026-12-10",
    remarks: "",
    createdAt: "Today",
    branch: "Jaipur HO",
    spokeBranch: "-",
    generatedBy: "RO-1001",
    leadSource: "App",
    consents: {
      bureauPull: true,
      accountAggregator: true,
      ckycDigiLocker: true,
      geoLocation: true,
      consentLanguage: "en",
    },
    tasks: [],
    activities: [],
  };
}

function makeIncompleteApp(): Application {
  return {
    id: "app-1",
    appNo: "5550001",
    shortNo: "10001",
    leadId: "lead-1",
    applicantName: "Test Shop",
    phone: "9829000001",
    branch: "Jaipur HO",
    product: "Self-Construction",
    scheme: "Micro Housing",
    requestedAmount: 600_000,
    tenureMonths: 120,
    nature: "hot",
    stage: "eligibility_check",
    statusLabel: "Person & Credit Check",
    assignedTo: "RO-1001",
    generatedBy: "RO-1001",
    tatHours: 1,
    updatedAgo: "Now",
    followUpDate: "10 Dec",
    pmayEligible: true,
    kyc: {
      status: "not_initiated",
      profilePhotoCaptured: false,
      livenessScore: 0,
      faceMatchScore: 0,
      digiLockerDone: false,
      riskCategory: "Low",
      panVerified: false,
      panDocUploaded: false,
    },
    addresses: {
      currentAddress: "House 1, Jaipur",
      currentPincode: "302019",
      currentCity: "Jaipur",
      currentState: "Rajasthan",
      permanentSameAsCurrent: true,
      permanentAddress: "House 1, Jaipur",
      shopAddress: "",
      residenceYears: 5,
      residenceOwned: true,
    },
    coApplicants: [],
    bureaus: [],
    aaBanking: {
      bankName: "SBI",
      accountType: "Savings",
      monthsAnalyzed: 0,
      avgMonthlyCredit: 0,
      avgMonthlyBalance: 0,
      bounceCount: 0,
      fetchedViaAa: false,
    },
    shopCashFlow: {
      shopName: "Test Kirana",
      tradeCategory: "Kirana / General Store",
      shopOwnership: "Rented",
      vintageYears: 4,
      operatingDaysPerMonth: 26,
      dailyCashSales: 2000,
      dailyUpiSales: 2000,
      tradeMarginPct: 15,
      estimatedStockValue: 200_000,
      wholesalerName: "ABC",
      khataVerified: false,
      neighborChecksDone: 1,
      fiPhotos: [
        { id: "shop_exterior", captured: false },
        { id: "shop_stock", captured: false },
        { id: "residence", captured: false },
        { id: "property_site", captured: false },
      ],
    },
    householdFoir: {
      livingExpensesMonthly: 10_000,
      existingEmisMonthly: 1_000,
      maxAllowedFoirPct: 50,
    },
    collateral: {
      propertyType: "Self-Construction",
      ownershipDocType: "Registered Sale Deed",
      estimatedMarketValue: 1_000_000,
      distressValue: 800_000,
      roadWidthFt: 20,
      legalStatus: "Pending",
      legalAdvocate: "Adv. X",
      technicalStatus: "Pending",
      technicalEngineer: "Er. Y",
      cersaiClear: true,
      geoLat: "26.9",
      geoLng: "75.7",
    },
    documents: [
      { id: "d1", bucket: "kyc", name: "PAN", required: true, status: "pending" },
      { id: "d2", bucket: "property", name: "Deed", required: true, status: "pending" },
    ],
    loginFee: { amount: 1180, collected: false },
    deviations: [],
    kfs: {
      sanctionedAmount: 600_000,
      tenureMonths: 120,
      roiPct: 12.5,
      benchmarkName: "MGHF-PLR",
      benchmarkPct: 10.25,
      spreadPct: 2.25,
      resetCycle: "Quarterly",
      processingFee: 6000,
      legalTechFee: 3000,
      cersaiFee: 118,
      aprPct: 13.5,
      coolingOffDays: 3,
      penalChargePctMonthly: 2,
      docReleaseSlaDays: 30,
      borrowerAcknowledged: false,
    },
    postSanction: {
      eSignDone: false,
      eNachDone: false,
      mandateBank: "SBI",
      modtDone: false,
      cersaiFiled: false,
      otcItems: [],
    },
    disbursementTranches: [],
    todos: [],
  };
}

describe("LOS Stage State Machine", () => {
  it("defines status labels for every one of the 11 stages", () => {
    for (const stage of LOS_STAGE_ORDER) {
      expect(STAGE_STATUS_LABELS[stage]).toBeTruthy();
    }
  });

  it("blocks jumping directly from eligibility_check to dde, sanction, or disbursed when checks are missing", () => {
    const app = makeIncompleteApp();
    const lead = makeBaseLead();

    const toDde = validateStageTransition(app, lead, "dde", false);
    expect(toDde.allowed).toBe(false);
    expect(toDde.missingItems.length).toBeGreaterThan(0);

    const toDisbursed = validateStageTransition(app, lead, "disbursed", false);
    expect(toDisbursed.allowed).toBe(false);
  });

  it("prevents backward stage regression without boardOverride", () => {
    const app = { ...makeIncompleteApp(), stage: "sanction" as const };
    const lead = makeBaseLead();

    const backToDde = validateStageTransition(app, lead, "dde", false);
    expect(backToDde.allowed).toBe(false);

    const overrideJump = validateStageTransition(app, lead, "dde", true);
    expect(overrideJump.allowed).toBe(true);
  });

  it("unlocks stages progressively as KYC, shop PD, house valuation, and fees complete", () => {
    const lead = makeBaseLead();
    const app = makeIncompleteApp();

    // Complete Eligibility blockers
    app.kyc.profilePhotoCaptured = true;
    app.kyc.digiLockerDone = true;
    app.kyc.panVerified = true;
    app.addresses.shopAddress = "Shop 1, Jaipur";
    app.bureaus.push({
      id: "b1",
      customerName: "Test Shop",
      bureauType: "CIBIL",
      score: 760,
      generatedAt: "Now",
      reportFile: "cibil.pdf",
    });

    expect(validateStageTransition(app, lead, "dde").allowed).toBe(true);
    expect(validateStageTransition(app, lead, "review").allowed).toBe(false);

    // Complete DDE blockers
    app.loginFee.collected = true;
    app.documents = app.documents.map((d) => ({ ...d, status: "verified" as const }));
    expect(validateStageTransition(app, lead, "review").allowed).toBe(true);
    expect(validateStageTransition(app, lead, "sanction").allowed).toBe(false);

    // Complete PD & Legal/Tech blockers
    app.shopCashFlow.fiPhotos = app.shopCashFlow.fiPhotos.map((p) => ({
      ...p,
      captured: true,
    }));
    app.collateral.legalStatus = "Cleared";
    app.collateral.technicalStatus = "Cleared";

    const hub = getTaskHubSummary(app, lead);
    expect(hub.completedSteps).toBe(4);
    expect(validateStageTransition(app, lead, "sanction").allowed).toBe(true);
    expect(validateStageTransition(app, lead, "post_sanction").allowed).toBe(false);

    // Complete KFS Ack
    app.kfs.borrowerAcknowledged = true;
    expect(validateStageTransition(app, lead, "post_sanction").allowed).toBe(true);
    expect(validateStageTransition(app, lead, "disbursement_maker").allowed).toBe(false);

    // Complete eSign + eNACH
    app.postSanction.eSignDone = true;
    app.postSanction.eNachDone = true;
    expect(validateStageTransition(app, lead, "disbursement_maker").allowed).toBe(true);
  });

  it("maps legacy ?tab= and ?step= query params accurately", () => {
    expect(resolveStepFromQuery("shop_pd", null)).toBe("shop_pd");
    expect(resolveStepFromQuery(null, "deviations")).toBe("house_docs");
    expect(resolveStepFromQuery(null, "collateral")).toBe("house_docs");
    expect(resolveStepFromQuery(null, "bureau")).toBe("credit_fee");
    expect(resolveStepFromQuery(null, "kyc")).toBe("person_kyc");
  });

  it("routes applications to the right next action route per stage", () => {
    const app = makeIncompleteApp();
    expect(getNextActionRoute({ ...app, stage: "enquiry" }).actionKind).toBe("start");
    expect(getNextActionRoute({ ...app, stage: "dde" }).actionKind).toBe("tasks");
    expect(getNextActionRoute({ ...app, stage: "sanction" }).actionKind).toBe("kfs");
    expect(getNextActionRoute({ ...app, stage: "post_sanction" }).actionKind).toBe("signing");
    expect(getNextActionRoute({ ...app, stage: "disbursement_maker" }).actionKind).toBe("payout");
    expect(getNextActionRoute({ ...app, stage: "disbursed" }).actionKind).toBe("done");
    expect(evaluatePendingWork(app, makeBaseLead()).allPending.length).toBeGreaterThan(0);
  });
});
