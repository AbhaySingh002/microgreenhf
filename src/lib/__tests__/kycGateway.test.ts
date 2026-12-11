import { describe, expect, test } from "bun:test";
import {
  CONSENT_LINK_TTL_MS,
  DEMO_CONSENT_OTP,
  applyDigiLockerResultToApp,
  applyDigiLockerResultToLead,
  kycGateway,
} from "@/lib/kycGateway";
import type { Application, Lead } from "@/types/los";

function makeLead(): Lead {
  return {
    id: "lead-test-1",
    leadNo: "55500109999",
    customerName: "Suresh Kirana Store",
    customerType: "Individual",
    phone: "9876543210",
    phoneVerified: false,
    product: "Self-Construction",
    scheme: "Micro Housing (EWS/LIG)",
    pincode: "411002",
    address: "Shop 4, Raviwar Peth, Pune",
    distanceKm: 2.4,
    requestedAmount: 800_000,
    purpose: "Self-Construction",
    tenureMonths: 120,
    channelType: "RO",
    channelCode: "1001",
    nature: "hot",
    followUpDate: "2026-12-12",
    remarks: "Pending remote consent",
    createdAt: "09-Dec-2026",
    branch: "Pune - (411)",
    spokeBranch: "-",
    generatedBy: "Sales Officer - 1001",
    leadSource: "MGHF Mobile App",
    consents: {
      bureauPull: false,
      accountAggregator: false,
      ckycDigiLocker: false,
      geoLocation: true,
      consentLanguage: "mr",
    },
    tasks: [],
    activities: [],
  };
}

function makeApp(lead: Lead): Application {
  return {
    id: "app-test-1",
    appNo: "55500010999",
    shortNo: "10999",
    leadId: lead.id,
    applicantName: lead.customerName,
    phone: lead.phone,
    branch: lead.branch,
    product: lead.product,
    scheme: lead.scheme,
    requestedAmount: lead.requestedAmount,
    tenureMonths: lead.tenureMonths,
    nature: "hot",
    stage: "eligibility_check",
    statusLabel: "Eligibility Check",
    assignedTo: "1001",
    generatedBy: "1001",
    tatHours: 1,
    updatedAgo: "1m ago",
    followUpDate: "2026-12-12",
    pmayEligible: true,
    kyc: {
      status: "in_progress",
      profilePhotoCaptured: true,
      livenessScore: 96,
      faceMatchScore: 0,
      digiLockerDone: false,
      riskCategory: "Low",
      panVerified: false,
      panDocUploaded: false,
    },
    addresses: {
      currentAddress: lead.address,
      currentPincode: lead.pincode,
      currentCity: "Pune",
      currentState: "Maharashtra",
      permanentSameAsCurrent: true,
      permanentAddress: lead.address,
      shopAddress: lead.address,
      residenceYears: 5,
      residenceOwned: true,
    },
    coApplicants: [],
    bureaus: [],
    aaBanking: {
      bankName: "SBI",
      accountType: "Savings",
      monthsAnalyzed: 12,
      avgMonthlyCredit: 42000,
      avgMonthlyBalance: 14000,
      bounceCount: 0,
      fetchedViaAa: false,
    },
    shopCashFlow: {
      shopName: lead.customerName,
      tradeCategory: "Kirana / General Store",
      shopOwnership: "Owned",
      vintageYears: 6,
      operatingDaysPerMonth: 28,
      dailyCashSales: 3500,
      dailyUpiSales: 2400,
      tradeMarginPct: 22,
      estimatedStockValue: 250000,
      wholesalerName: "Market Yard Traders",
      khataVerified: true,
      neighborChecksDone: 2,
      fiPhotos: [],
    },
    householdFoir: {
      livingExpensesMonthly: 12000,
      existingEmisMonthly: 0,
      maxAllowedFoirPct: 50,
    },
    collateral: {
      propertyType: "Self-Construction",
      ownershipDocType: "Registered Sale Deed",
      estimatedMarketValue: 1_500_000,
      distressValue: 1_150_000,
      roadWidthFt: 15,
      legalStatus: "Pending",
      legalAdvocate: "Panel Advocate",
      technicalStatus: "Pending",
      technicalEngineer: "Panel Valuer",
      cersaiClear: false,
      geoLat: "18.5204",
      geoLng: "73.8567",
    },
    documents: [
      { id: "doc-pan", bucket: "kyc", name: "PAN Card / Form 60", required: true, status: "pending" },
      {
        id: "doc-aadhaar",
        bucket: "kyc",
        name: "Aadhaar Card (DigiLocker XML)",
        required: true,
        status: "pending",
      },
      {
        id: "doc-shop-act",
        bucket: "continuity",
        name: "Shop & Establishment (Gumasta) / Trade License",
        required: true,
        status: "pending",
      },
    ],
    loginFee: { amount: 2500, collected: false },
    deviations: [],
    kfs: {
      sanctionedAmount: 800000,
      tenureMonths: 120,
      roiPct: 14.5,
      benchmarkName: "MGHF RLLR",
      benchmarkPct: 9.25,
      spreadPct: 5.25,
      resetCycle: "Quarterly",
      processingFee: 12000,
      legalTechFee: 3500,
      cersaiFee: 150,
      aprPct: 15.1,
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

describe("Signzy Two-Way Consent & DigiLocker Gateway", () => {
  test("creates tokenized consent link with 30-min TTL and tracks expiry & revocation", () => {
    const startMs = Date.parse("2026-12-09T10:00:00.000Z");
    const session = kycGateway.createConsentSession({
      leadId: "lead-test-1",
      applicationId: "app-test-1",
      channel: "whatsapp",
      nowMs: startMs,
    });

    expect(session.token.startsWith("cns_")).toBe(true);
    expect(session.shortUrl).toBe(`/consent/${session.token}`);
    expect(session.resendCount).toBe(0);
    expect(kycGateway.isSessionExpired(session, startMs + 5 * 60_000)).toBe(false);
    expect(kycGateway.isSessionExpired(session, startMs + CONSENT_LINK_TTL_MS + 1000)).toBe(true);
    expect(kycGateway.isSessionExpired({ ...session, status: "revoked" }, startMs)).toBe(true);
  });

  test("validates 6-digit OTP rules strictly", () => {
    expect(kycGateway.verifyOtp(DEMO_CONSENT_OTP).valid).toBe(true);
    expect(kycGateway.verifyOtp("123").reason).toBe("length");
    expect(kycGateway.verifyOtp("000000").reason).toBe("mismatch");
  });

  test("discovers all 6 DigiLocker documents and syncs KYC + 5-bucket Docs Vault cleanly", () => {
    const lead = makeLead();
    const app = makeApp(lead);
    const ctx = {
      leadId: lead.id,
      applicationId: app.id,
      customerName: lead.customerName,
      phone: lead.phone,
      address: lead.address,
      pincode: lead.pincode,
    };

    const catalog = kycGateway.discoverDigiLockerCatalog(ctx);
    expect(catalog.map((c) => c.docType)).toEqual([
      "aadhaar",
      "pan",
      "udyam",
      "driving_license",
      "vehicle_rc",
      "ration_card",
    ]);

    const pulled = kycGateway.pullDigiLockerDocuments(
      ["aadhaar", "pan", "udyam", "driving_license", "vehicle_rc", "ration_card"],
      ctx,
      "2026-12-09T10:05:00.000Z"
    );
    expect(pulled.pulledDocs.length).toBe(6);

    const nextApp = applyDigiLockerResultToApp(app, pulled);
    expect(nextApp.kyc.digiLockerDone).toBe(true);
    expect(nextApp.kyc.panVerified).toBe(true);
    expect(nextApp.kyc.udyamNumber?.startsWith("UDYAM-MH-18-")).toBe(true);
    expect(nextApp.kyc.drivingLicenseNumber?.startsWith("MH12-")).toBe(true);
    expect(nextApp.kyc.vehicleRcNumber?.startsWith("MH12-TR-")).toBe(true);
    expect(nextApp.kyc.rationCardNumber?.startsWith("RC-MH-")).toBe(true);
    expect(nextApp.kyc.status).toBe("completed");

    const panVault = nextApp.documents.find((d) => d.id === "doc-pan");
    const aadhaarVault = nextApp.documents.find((d) => d.id === "doc-aadhaar");
    const shopVault = nextApp.documents.find((d) => d.id === "doc-shop-act");
    const dlUdyam = nextApp.documents.find((d) => d.id === "doc-dl-udyam");
    expect(panVault?.status).toBe("verified");
    expect(panVault?.source).toBe("digilocker");
    expect(aadhaarVault?.status).toBe("verified");
    expect(shopVault?.status).toBe("verified");
    expect(dlUdyam?.bucket).toBe("continuity");

    const session = kycGateway.createConsentSession({
      leadId: lead.id,
      applicationId: app.id,
      channel: "sms",
    });
    const receipt = kycGateway.buildDpdpConsentReceipt({
      mode: "remote_consent_link",
      locale: "mr",
      purposes: ["DigiLocker Document Fetch", "Soft Credit Bureau Check"],
    });
    const nextLead = applyDigiLockerResultToLead(
      { ...lead, consentSession: session },
      {
        mode: "remote_consent_link",
        locale: "mr",
        pulledDocs: pulled.pulledDocs,
        receipt,
        webhookEventId: pulled.webhookEventId,
        token: session.token,
      }
    );
    expect(nextLead.phoneVerified).toBe(true);
    expect(nextLead.consents.preferredMode).toBe("remote_consent_link");
    expect(nextLead.consents.dpdpReceipt?.consentId.startsWith("DPDP-")).toBe(true);
    expect(nextLead.consentSession?.status).toBe("digilocker_completed");
    expect(nextLead.consentSession?.webhookEventId).toBe(pulled.webhookEventId);
  });

  test("handles partial DigiLocker pull (Aadhaar only) without falsely marking PAN verified", () => {
    const lead = makeLead();
    const app = makeApp(lead);
    const pulled = kycGateway.pullDigiLockerDocuments(["aadhaar"], {
      leadId: lead.id,
      customerName: lead.customerName,
      phone: lead.phone,
    });
    const nextApp = applyDigiLockerResultToApp(app, pulled);
    expect(nextApp.kyc.digiLockerDone).toBe(true);
    expect(nextApp.kyc.panVerified).toBe(false);
    expect(nextApp.kyc.status).toBe("in_progress");
    expect(nextApp.documents.find((d) => d.id === "doc-aadhaar")?.status).toBe("verified");
    expect(nextApp.documents.find((d) => d.id === "doc-pan")?.status).toBe("pending");
  });
});
