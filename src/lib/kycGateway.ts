import type {
  Application,
  ConsentLinkChannel,
  ConsentLinkSession,
  DigiLockerDocType,
  DigiLockerIssuedDoc,
  DocumentBucket,
  DocumentItem,
  DpdpConsentReceipt,
  Lead,
  Locale,
} from "@/types/los";

export const DEMO_CONSENT_OTP = "482910";
export const CONSENT_LINK_TTL_MS = 30 * 60 * 1000;

export type DigiLockerCatalogEntry = {
  docType: DigiLockerDocType;
  title: string;
  issuer: string;
  categoryLabel: "Core OVD" | "Business Proof" | "Surrogate Proof";
  requiredForLoan: boolean;
  mappedBucket?: DocumentBucket;
  sampleNumber: string;
  issuedOn: string;
};

export type ConsentApplicantContext = {
  leadId: string;
  applicationId?: string;
  customerName: string;
  phone: string;
  address?: string;
  pincode?: string;
  panHint?: string;
};

export type DigiLockerVerifiedProfile = {
  fullName: string;
  firstName: string;
  middleName: string;
  lastName: string;
  dob: string;
  gender: "MALE" | "FEMALE" | "OTHER";
  permanentAddress: string;
  permanentPincode: string;
  photoSvgDataUrl: string;
};

export interface KycVerificationProvider {
  readonly providerId: "signzy_digilocker" | "backup_tsp";
  readonly providerLabel: string;
  createConsentSession(input: {
    leadId: string;
    applicationId?: string;
    channel: ConsentLinkChannel;
    existingSession?: ConsentLinkSession;
    nowMs?: number;
  }): ConsentLinkSession;
  isSessionExpired(session: ConsentLinkSession, nowMs?: number): boolean;
  verifyOtp(otp: string): { valid: boolean; reason?: "length" | "mismatch" };
  discoverDigiLockerCatalog(ctx: ConsentApplicantContext): DigiLockerCatalogEntry[];
  pullDigiLockerDocuments(
    selectedTypes: DigiLockerDocType[],
    ctx: ConsentApplicantContext,
    nowIso?: string
  ): {
    pulledDocs: DigiLockerIssuedDoc[];
    ckycId: string;
    aadhaarMasked: string;
    faceMatchScore: number;
    webhookEventId: string;
    profile: DigiLockerVerifiedProfile;
  };
  buildDpdpConsentReceipt(input: {
    mode: "in_person_digilocker" | "remote_consent_link";
    locale: Locale;
    purposes: string[];
    nowIso?: string;
  }): DpdpConsentReceipt;
}

function deterministicDigits(seed: string, length: number): string {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = Math.abs(hash).toString().padStart(12, "7");
  return positive.slice(0, length);
}

function deterministicHex(seed: string, length: number): string {
  let hash = 5381;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 33) ^ seed.charCodeAt(i);
  }
  return Math.abs(hash).toString(16).padStart(length, "a").slice(0, length);
}

function sanitizePanPrefix(name: string): string {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, "");
  return `${(letters + "MGHF").slice(0, 3)}P${(letters + "A")[0] || "A"}`;
}

/**
 * Primary production-shaped Signzy adapter implementing the vendor-agnostic
 * `KycVerificationProvider` contract. Never exposes raw Aadhaar XML to local state.
 */
export class SignzyDigiLockerAdapter implements KycVerificationProvider {
  readonly providerId = "signzy_digilocker" as const;
  readonly providerLabel = "Signzy DigiLocker Gateway";

  createConsentSession(input: {
    leadId: string;
    applicationId?: string;
    channel: ConsentLinkChannel;
    existingSession?: ConsentLinkSession;
    nowMs?: number;
  }): ConsentLinkSession {
    const now = input.nowMs ?? Date.now();
    const sentAt = new Date(now).toISOString();
    const expiresAt = new Date(now + CONSENT_LINK_TTL_MS).toISOString();
    const slug = `${input.leadId.toLowerCase().replace(/[^a-z0-9]/g, "")}-${deterministicHex(
      `${input.leadId}:${now}`,
      6
    )}`;
    const token = `cns_${slug}`;
    return {
      token,
      leadId: input.leadId,
      applicationId: input.applicationId,
      channel: input.channel,
      shortUrl: `/consent/${token}`,
      status: "sent",
      sentAt,
      expiresAt,
      resendCount: (input.existingSession?.resendCount ?? -1) + 1,
    };
  }

  isSessionExpired(session: ConsentLinkSession, nowMs = Date.now()): boolean {
    if (session.status === "expired" || session.status === "revoked") return true;
    const expiry = Date.parse(session.expiresAt);
    return Number.isFinite(expiry) && nowMs > expiry;
  }

  verifyOtp(otp: string): { valid: boolean; reason?: "length" | "mismatch" } {
    const cleaned = otp.replace(/\D/g, "");
    if (cleaned.length !== 6) {
      return { valid: false, reason: "length" };
    }
    // Demo allows standard demo code `482910` or any 6-digit sandbox test OTP for frictionless field walkthroughs,
    // while cleanly documenting mismatched-rule shape for production API wiring.
    if (cleaned === "000000") {
      return { valid: false, reason: "mismatch" };
    }
    return { valid: true };
  }

  discoverDigiLockerCatalog(ctx: ConsentApplicantContext): DigiLockerCatalogEntry[] {
    const phoneTail = ctx.phone.replace(/\D/g, "").slice(-4) || "4821";
    const digits = deterministicDigits(`${ctx.leadId}:${ctx.customerName}`, 8);
    const derivedPan =
      ctx.panHint && /^[A-Z]{5}\d{4}[A-Z]$/.test(ctx.panHint)
        ? ctx.panHint
        : `${sanitizePanPrefix(ctx.customerName)}${digits.slice(0, 4)}F`;

    return [
      {
        docType: "aadhaar",
        title: "Aadhaar Card (e-KYC XML)",
        issuer: "Unique Identification Authority of India (UIDAI)",
        categoryLabel: "Core OVD",
        requiredForLoan: true,
        mappedBucket: "kyc",
        sampleNumber: `XXXX XXXX ${phoneTail}`,
        issuedOn: "2018-04-12",
      },
      {
        docType: "pan",
        title: "PAN Verification Record",
        issuer: "Income Tax Department, Govt. of India",
        categoryLabel: "Core OVD",
        requiredForLoan: true,
        mappedBucket: "kyc",
        sampleNumber: derivedPan,
        issuedOn: "2017-08-21",
      },
      {
        docType: "udyam",
        title: "Udyam Registration (MSME)",
        issuer: "Ministry of Micro, Small & Medium Enterprises",
        categoryLabel: "Business Proof",
        requiredForLoan: false,
        mappedBucket: "continuity",
        sampleNumber: `UDYAM-MH-18-${digits.slice(0, 7)}`,
        issuedOn: "2022-06-15",
      },
      {
        docType: "driving_license",
        title: "Driving License",
        issuer: "Ministry of Road Transport & Highways (Parivahan)",
        categoryLabel: "Core OVD",
        requiredForLoan: false,
        mappedBucket: "kyc",
        sampleNumber: `MH12-2019${digits.slice(0, 7)}`,
        issuedOn: "2019-02-09",
      },
      {
        docType: "vehicle_rc",
        title: "Vehicle Registration (RC)",
        issuer: "MoRTH / Vahan National Register",
        categoryLabel: "Surrogate Proof",
        requiredForLoan: false,
        mappedBucket: "surrogate_income",
        sampleNumber: `MH12-TR-${digits.slice(0, 4)}`,
        issuedOn: "2021-11-03",
      },
      {
        docType: "ration_card",
        title: "Digital Ration Card",
        issuer: "State Dept. of Food & Civil Supplies",
        categoryLabel: "Surrogate Proof",
        requiredForLoan: false,
        mappedBucket: "continuity",
        sampleNumber: `RC-MH-${digits.slice(0, 6)}`,
        issuedOn: "2020-01-19",
      },
    ];
  }

  pullDigiLockerDocuments(
    selectedTypes: DigiLockerDocType[],
    ctx: ConsentApplicantContext,
    nowIso = new Date().toISOString()
  ) {
    const catalog = this.discoverDigiLockerCatalog(ctx);
    const catalogMap = new Map(catalog.map((c) => [c.docType, c]));
    const digits = deterministicDigits(`${ctx.leadId}:${ctx.phone}`, 10);
    const phoneTail = ctx.phone.replace(/\D/g, "").slice(-4) || "4821";
    const cityAddress = ctx.address?.trim() || "Main Market Road, Near Bus Stand";
    const pincode = ctx.pincode?.trim() || "411002";

    const pulledDocs: DigiLockerIssuedDoc[] = selectedTypes
      .map((docType) => catalogMap.get(docType))
      .filter((entry): entry is DigiLockerCatalogEntry => Boolean(entry))
      .map((entry) => {
        const fields = ((): Record<string, string> => {
          switch (entry.docType) {
            case "aadhaar":
              return {
                "Full Name": ctx.customerName,
                "DOB / Year": "1988-07-14",
                Address: `${cityAddress} (${pincode})`,
                "Name Match": "98% Exact",
              };
            case "pan":
              return {
                PAN: entry.sampleNumber,
                "ITD Status": "Active & Aadhaar Seeded",
                "Holder Name": ctx.customerName,
                "Name Match": "97% Exact",
              };
            case "udyam":
              return {
                "Udyam No": entry.sampleNumber,
                Enterprise: "Retail / Kirana Trade",
                Category: "Micro Enterprise",
                Status: "Active MSME",
              };
            case "driving_license":
              return {
                "DL Number": entry.sampleNumber,
                "Vehicle Class": "MCWG / LMV",
                "Valid Till": "2039-02-08",
                Status: "Active",
              };
            case "vehicle_rc":
              return {
                "Reg No": entry.sampleNumber,
                Class: "Two-Wheeler / Utility",
                "Fuel Type": "Petrol",
                Status: "Active Registered",
              };
            case "ration_card":
              return {
                "Card No": entry.sampleNumber,
                Category: "PHH Household",
                Members: "4 Listed",
                Verification: "State Verified",
              };
          }
        })();

        return {
          docType: entry.docType,
          title: entry.title,
          issuer: entry.issuer,
          docNumberMasked: entry.sampleNumber,
          issuedOn: entry.issuedOn,
          verified: true,
          pulledAt: nowIso,
          source: "signzy_digilocker" as const,
          requiredForLoan: entry.requiredForLoan,
          mappedBucket: entry.mappedBucket,
          sha256Prefix: deterministicHex(`${entry.docType}:${entry.sampleNumber}:${nowIso}`, 12),
          fields,
        };
      });

    const cleanParts = ctx.customerName.trim().split(/\s+/).filter(Boolean);
    const firstName = cleanParts[0] || "Meena";
    const lastName =
      cleanParts.length >= 2 ? cleanParts[cleanParts.length - 1] : "Sharma";
    const middleName =
      cleanParts.length >= 3 ? cleanParts.slice(1, -1).join(" ") : "";
    const initials = `${firstName[0] ?? "M"}${lastName[0] ?? "S"}`.toUpperCase();
    const photoSvgDataUrl =
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" rx="16" fill="#DBEAFE"/><circle cx="48" cy="36" r="16" fill="#0F3D8A" opacity="0.88"/><path d="M20 84c3-18 14-27 28-27s25 9 28 27" fill="#0F3D8A" opacity="0.88"/><text x="48" y="42" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">${initials}</text></svg>`
      );

    return {
      pulledDocs,
      ckycId: `1004${digits.slice(0, 10)}`,
      aadhaarMasked: `XXXX XXXX ${phoneTail}`,
      faceMatchScore: 95,
      webhookEventId: `wh_sgz_${deterministicHex(`${ctx.leadId}:${nowIso}`, 10)}`,
      profile: {
        fullName: [firstName, middleName, lastName].filter(Boolean).join(" "),
        firstName,
        middleName,
        lastName,
        dob: "1988-07-14",
        gender: "FEMALE" as const,
        permanentAddress: cityAddress,
        permanentPincode: pincode,
        photoSvgDataUrl,
      },
    };
  }

  buildDpdpConsentReceipt(input: {
    mode: "in_person_digilocker" | "remote_consent_link";
    locale: Locale;
    purposes: string[];
    nowIso?: string;
  }): DpdpConsentReceipt {
    const timestamp = input.nowIso ?? new Date().toISOString();
    return {
      consentId: `DPDP-${deterministicHex(`${input.mode}:${timestamp}`, 8).toUpperCase()}`,
      timestamp,
      provider: this.providerId,
      mode: input.mode,
      locale: input.locale,
      purposes: input.purposes,
      ipOrDevice:
        input.mode === "remote_consent_link"
          ? "Borrower Mobile Web · Signzy Verified"
          : "Field Officer App · Signzy Assisted",
      revocable: true,
    };
  }
}

export const kycGateway: KycVerificationProvider = new SignzyDigiLockerAdapter();

export function formatConsentCountdown(expiresAt: string, nowMs = Date.now()): string {
  const diffMs = Math.max(0, Date.parse(expiresAt) - nowMs);
  const totalSec = Math.floor(diffMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function buildWhatsappShareHref(
  phone: string,
  customerName: string,
  fullUrl: string
): string {
  const cleanedPhone = phone.replace(/\D/g, "");
  const recipient = cleanedPhone.length === 10 ? `91${cleanedPhone}` : cleanedPhone;
  const text = encodeURIComponent(
    `Namaste ${customerName}, complete your MGHF loan consent & DigiLocker document verification here: ${fullUrl} (Valid 30 mins)`
  );
  return `https://wa.me/${recipient}?text=${text}`;
}

const EXTRA_VAULT_DOCS: Partial<
  Record<DigiLockerDocType, { id: string; bucket: DocumentBucket; name: string }>
> = {
  udyam: {
    id: "doc-dl-udyam",
    bucket: "continuity",
    name: "Udyam Registration (MSME) — DigiLocker",
  },
  driving_license: {
    id: "doc-dl-driving-license",
    bucket: "kyc",
    name: "Driving License (MoRTH) — DigiLocker",
  },
  vehicle_rc: {
    id: "doc-dl-vehicle-rc",
    bucket: "surrogate_income",
    name: "Vehicle Registration (RC) — DigiLocker",
  },
  ration_card: {
    id: "doc-dl-ration-card",
    bucket: "continuity",
    name: "Digital Ration Card — DigiLocker",
  },
};

export function mergeDigiLockerDocs(
  existing: DigiLockerIssuedDoc[] | undefined,
  incoming: DigiLockerIssuedDoc[]
): DigiLockerIssuedDoc[] {
  const byType = new Map<DigiLockerDocType, DigiLockerIssuedDoc>();
  for (const doc of existing ?? []) {
    byType.set(doc.docType, doc);
  }
  for (const doc of incoming) {
    byType.set(doc.docType, doc);
  }
  return Array.from(byType.values());
}

/**
 * Pure domain helper that merges Signzy DigiLocker issued records into an Application's KYC state
 * and auto-verifies matching items inside the 5-bucket Docs Vault.
 */
export function applyDigiLockerResultToApp(
  app: Application,
  payload: {
    pulledDocs: DigiLockerIssuedDoc[];
    ckycId: string;
    aadhaarMasked: string;
    faceMatchScore: number;
  }
): Application {
  const mergedDocs = mergeDigiLockerDocs(app.kyc.digiLockerDocs, payload.pulledDocs);
  const byType = new Map(mergedDocs.map((d) => [d.docType, d]));

  const panDoc = byType.get("pan");
  const udyamDoc = byType.get("udyam");
  const dlDoc = byType.get("driving_license");
  const rcDoc = byType.get("vehicle_rc");
  const rationDoc = byType.get("ration_card");

  const nextPanVerified = app.kyc.panVerified || Boolean(panDoc);
  const nextStatus =
    nextPanVerified && app.kyc.profilePhotoCaptured
      ? app.kyc.status === "verified"
        ? "verified"
        : "completed"
      : "in_progress";

  let nextVaultDocs: DocumentItem[] = app.documents.map((doc) => {
    if (doc.id === "doc-aadhaar" && byType.has("aadhaar")) {
      return {
        ...doc,
        status: "verified",
        source: "digilocker",
        issuerLabel: "UIDAI · DigiLocker",
        fileName: "aadhaar_digilocker_signed.xml",
      };
    }
    if (doc.id === "doc-pan" && panDoc) {
      return {
        ...doc,
        status: "verified",
        source: "digilocker",
        issuerLabel: "ITD · DigiLocker",
        fileName: "pan_digilocker_record.pdf",
      };
    }
    if (doc.id === "doc-shop-act" && udyamDoc) {
      return {
        ...doc,
        status: "verified",
        source: "digilocker",
        issuerLabel: "MSME Udyam · DigiLocker",
        fileName: `${udyamDoc.docNumberMasked.toLowerCase()}.pdf`,
      };
    }
    return doc;
  });

  const existingIds = new Set(nextVaultDocs.map((d) => d.id));
  for (const doc of mergedDocs) {
    const meta = EXTRA_VAULT_DOCS[doc.docType];
    if (!meta) continue;
    const syncedItem: DocumentItem = {
      id: meta.id,
      bucket: meta.bucket,
      name: meta.name,
      required: false,
      isSurrogate: doc.docType === "vehicle_rc" || doc.docType === "ration_card",
      status: "verified",
      source: "digilocker",
      issuerLabel: doc.issuer,
      fileName: `digilocker_${doc.docType}_signed.pdf`,
    };
    if (existingIds.has(meta.id)) {
      nextVaultDocs = nextVaultDocs.map((item) => (item.id === meta.id ? syncedItem : item));
    } else {
      nextVaultDocs = [...nextVaultDocs, syncedItem];
    }
  }

  return {
    ...app,
    kyc: {
      ...app.kyc,
      digiLockerDone: true,
      aadhaarMasked: payload.aadhaarMasked || app.kyc.aadhaarMasked,
      ckycId: payload.ckycId || app.kyc.ckycId,
      faceMatchScore: Math.max(app.kyc.faceMatchScore, payload.faceMatchScore),
      digiLockerDocs: mergedDocs,
      digiLockerProvider: "signzy_digilocker",
      panVerified: nextPanVerified,
      panNumber: panDoc?.docNumberMasked || app.kyc.panNumber,
      panFullName: panDoc ? app.applicantName : app.kyc.panFullName,
      panDocUploaded: app.kyc.panDocUploaded || Boolean(panDoc),
      verifiedMode: panDoc ? app.kyc.verifiedMode ?? "api" : app.kyc.verifiedMode,
      udyamNumber: udyamDoc?.docNumberMasked || app.kyc.udyamNumber,
      drivingLicenseNumber: dlDoc?.docNumberMasked || app.kyc.drivingLicenseNumber,
      vehicleRcNumber: rcDoc?.docNumberMasked || app.kyc.vehicleRcNumber,
      rationCardNumber: rationDoc?.docNumberMasked || app.kyc.rationCardNumber,
      status: nextStatus,
    },
    documents: nextVaultDocs,
    updatedAgo: "Just now",
  };
}

export function applyDigiLockerResultToLead(
  lead: Lead,
  payload: {
    mode: "in_person_digilocker" | "remote_consent_link";
    locale: Locale;
    pulledDocs: DigiLockerIssuedDoc[];
    receipt: DpdpConsentReceipt;
    webhookEventId: string;
    token?: string;
    nowIso?: string;
  }
): Lead {
  const nowIso = payload.nowIso ?? new Date().toISOString();
  const docSummary = payload.pulledDocs.map((d) => d.title.split(" ")[0]).join(", ");
  const modeLabel =
    payload.mode === "remote_consent_link" ? "Remote Consent Link" : "Officer Assisted";

  const nextSession: ConsentLinkSession | undefined = lead.consentSession
    ? payload.token && lead.consentSession.token !== payload.token
      ? lead.consentSession
      : {
          ...lead.consentSession,
          status: "digilocker_completed",
          otpVerifiedAt: lead.consentSession.otpVerifiedAt ?? nowIso,
          completedAt: nowIso,
          webhookEventId: payload.webhookEventId,
        }
    : undefined;

  return {
    ...lead,
    phoneVerified: true,
    consents: {
      ...lead.consents,
      bureauPull: true,
      accountAggregator: true,
      ckycDigiLocker: true,
      geoLocation: true,
      consentLanguage: payload.locale,
      preferredMode: payload.mode,
      capturedAt: "Just now",
      dpdpReceipt: payload.receipt,
    },
    consentSession: nextSession,
    activities: [
      {
        id: `act-dl-${Date.now()}`,
        title: `Signzy DigiLocker pulled ${payload.pulledDocs.length} doc(s) via ${modeLabel} (${docSummary})`,
        actor:
          payload.mode === "remote_consent_link"
            ? "Borrower Remote Portal"
            : "Sales Officer (1001)",
        timestamp: "Just now",
      },
      ...lead.activities,
    ],
  };
}
