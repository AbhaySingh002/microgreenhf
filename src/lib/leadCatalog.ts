import { LOAN_PRODUCTS } from "@/config/loanProducts";
import { EMAIL_REGEX, PAN_REGEX, PHONE_REGEX, PINCODE_REGEX } from "@/lib/formatters";
import type {
  BranchOfficer,
  Lead,
  LeadDraftState,
  PincodeMeta,
} from "@/types/los";

export type SourcingChannelId =
  | "dst"
  | "dsa"
  | "connector"
  | "branch_walk_in"
  | "website_digital"
  | "builder_tie_up"
  | "existing_referral"
  | "self";

export type SourcingChannelOption = {
  id: SourcingChannelId;
  code: string;
  label: string;
  requiresPartner: boolean;
  hint: string;
};

export const SOURCING_CHANNELS: SourcingChannelOption[] = [
  {
    id: "dst",
    code: "DST",
    label: "DST (Direct Sales)",
    requiresPartner: false,
    hint: "In-house field sales executive",
  },
  {
    id: "dsa",
    code: "DSA",
    label: "DSA",
    requiresPartner: true,
    hint: "Select registered DSA partner ID / name",
  },
  {
    id: "connector",
    code: "CON",
    label: "Connector",
    requiresPartner: true,
    hint: "Select local merchant / shop connector ID / name",
  },
  {
    id: "branch_walk_in",
    code: "BRW",
    label: "Branch Walk-in",
    requiresPartner: false,
    hint: "Customer visited branch desk directly",
  },
  {
    id: "website_digital",
    code: "WEB",
    label: "Website / Digital",
    requiresPartner: false,
    hint: "Inbound web, WhatsApp, or QR enquiry",
  },
  {
    id: "builder_tie_up",
    code: "BLD",
    label: "Builder Tie-up",
    requiresPartner: false,
    hint: "Approved housing project / developer desk",
  },
  {
    id: "existing_referral",
    code: "REF",
    label: "Existing Customer Referral",
    requiresPartner: false,
    hint: "Referred by existing MGHF borrower",
  },
  {
    id: "self",
    code: "SLF",
    label: "Self",
    requiresPartner: false,
    hint: "Self-sourced officer / customer entry",
  },
];

export type ChannelPartnerOption = {
  id: string;
  name: string;
  partnerType: "DSA" | "Connector";
  city: string;
  activeFiles: number;
};

export const CHANNEL_PARTNERS: ChannelPartnerOption[] = [
  {
    id: "DSA-1042",
    name: "Mahavir FinServ Associates",
    partnerType: "DSA",
    city: "Jaipur",
    activeFiles: 18,
  },
  {
    id: "DSA-1088",
    name: "Rajput Home Credit Partners",
    partnerType: "DSA",
    city: "Jaipur",
    activeFiles: 12,
  },
  {
    id: "DSA-1104",
    name: "Deshmukh MicroFinance Desk",
    partnerType: "DSA",
    city: "Pune",
    activeFiles: 24,
  },
  {
    id: "CON-2019",
    name: "Patel Cement & Hardware Mart",
    partnerType: "Connector",
    city: "Jaipur",
    activeFiles: 9,
  },
  {
    id: "CON-2045",
    name: "Shri Sai Property & Kirana Hub",
    partnerType: "Connector",
    city: "Pune",
    activeFiles: 14,
  },
  {
    id: "CON-2071",
    name: "Ambika Traders & Building Supply",
    partnerType: "Connector",
    city: "Surat",
    activeFiles: 7,
  },
];

export type BranchOfficeOption = {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  pinpointAddress: string;
  lat: string;
  lng: string;
};

export const MGHF_BRANCHES: BranchOfficeOption[] = [
  {
    id: "BR-555",
    code: "555",
    name: "Jaipur HO - (555)",
    city: "Jaipur",
    state: "Rajasthan",
    pinpointAddress: "Plot 18, Ajmer Road, Sodala Circle, Jaipur 302006",
    lat: "26.9024",
    lng: "75.7768",
  },
  {
    id: "BR-556",
    code: "556",
    name: "Sodala Spoke - (556)",
    city: "Jaipur",
    state: "Rajasthan",
    pinpointAddress: "Shop 42, Shyam Nagar Sabzi Mandi Marg, Jaipur 302019",
    lat: "26.8919",
    lng: "75.7691",
  },
  {
    id: "BR-411",
    code: "411",
    name: "Pune Wakad - (411)",
    city: "Pune",
    state: "Maharashtra",
    pinpointAddress: "Office 204, Bhumkar Chowk Market Hub, Wakad, Pune 411057",
    lat: "18.5993",
    lng: "73.7625",
  },
  {
    id: "BR-412",
    code: "412",
    name: "Pune Hadapsar - (412)",
    city: "Pune",
    state: "Maharashtra",
    pinpointAddress: "1st Floor, Gadital Main Market Building, Hadapsar, Pune 411028",
    lat: "18.5018",
    lng: "73.9260",
  },
  {
    id: "BR-422",
    code: "422",
    name: "Nashik Panchavati - (422)",
    city: "Nashik",
    state: "Maharashtra",
    pinpointAddress: "Near Market Yard Gate 2, Dindori Road, Nashik 422003",
    lat: "20.0112",
    lng: "73.7966",
  },
  {
    id: "BR-395",
    code: "395",
    name: "Surat Katargam - (395)",
    city: "Surat",
    state: "Gujarat",
    pinpointAddress: "G-12, Vastadevdi Commercial Complex, Katargam, Surat 395004",
    lat: "21.2189",
    lng: "72.8342",
  },
];

export function checkPhoneDedupe(
  phone: string,
  leads: Lead[]
): { duplicate: boolean; matchingLeadName?: string; matchingLeadNo?: string } {
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length !== 10) return { duplicate: false };
  const match = leads.find((l) => l.phone.replace(/\D/g, "") === cleaned);
  if (!match) return { duplicate: false };
  return {
    duplicate: true,
    matchingLeadName: match.customerName,
    matchingLeadNo: match.leadNo,
  };
}

export function buildAutoLeadPreviewId(seedTime = Date.now()): string {
  const tail = String(seedTime).slice(-5);
  return `55500${tail} (Auto)`;
}

export function getDeviceAuditString(): string {
  if (typeof navigator === "undefined") {
    return "MGHF-Mobile-Web · IP 103.42.88.14";
  }
  const ua = navigator.userAgent;
  const platform = /Android/i.test(ua)
    ? "Android Handheld"
    : /iPhone|iPad/i.test(ua)
      ? "iOS Mobile"
      : "MGHF Field Web";
  return `${platform} · IP 103.42.88.14`;
}

export const PROPERTY_TYPES = [
  "Self-Construction Plot",
  "Ready Resale House / Flat",
  "Shop-cum-Residence",
  "Home Extension / Existing House",
] as const;

const PINCODE_PREFIX_TABLE: Record<string, PincodeMeta> = {
  "302": { city: "Jaipur", state: "Rajasthan", serviceable: true, zone: "Urban" },
  "303": { city: "Jaipur Rural", state: "Rajasthan", serviceable: true, zone: "Semi-Urban" },
  "411": { city: "Pune", state: "Maharashtra", serviceable: true, zone: "Urban" },
  "412": { city: "Pune Rural", state: "Maharashtra", serviceable: true, zone: "Semi-Urban" },
  "422": { city: "Nashik", state: "Maharashtra", serviceable: true, zone: "Semi-Urban" },
  "395": { city: "Surat", state: "Gujarat", serviceable: true, zone: "Urban" },
  "110": { city: "New Delhi", state: "Delhi NCR", serviceable: true, zone: "Urban" },
  "400": { city: "Mumbai", state: "Maharashtra", serviceable: true, zone: "Urban" },
};

/** Silently resolves city, state, and branch geo-serviceability from a 6-digit Indian pincode. */
export function resolvePincodeIntelligence(pincode: string): PincodeMeta | null {
  const clean = pincode.replace(/\D/g, "");
  if (!PINCODE_REGEX.test(clean)) return null;
  if (clean === "999999") {
    return { city: "Non-Serviceable Belt", state: "Outside Branch Radius", serviceable: false, zone: "Rural" };
  }
  const exact = PINCODE_PREFIX_TABLE[clean.slice(0, 3)];
  if (exact) return exact;
  const firstDigit = clean[0];
  if (firstDigit === "3") {
    return { city: "Rajasthan Cluster", state: "Rajasthan", serviceable: true, zone: "Semi-Urban" };
  }
  if (firstDigit === "4") {
    return { city: "Maharashtra Cluster", state: "Maharashtra", serviceable: true, zone: "Semi-Urban" };
  }
  return { city: "District HQ", state: "India", serviceable: true, zone: "Semi-Urban" };
}

export function formatUppercasePan(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10);
}

export function formatSpacedPhone(phone: string): string {
  const d = phone.replace(/\D/g, "").slice(0, 10);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)} ${d.slice(5)}`;
}

const LEADING_SPECIAL_CHAR_REGEX = /^[^a-zA-Z0-9\u0900-\u097F]/;

export type ValidatableLeadField =
  | "firstName"
  | "lastName"
  | "dob"
  | "phone"
  | "email"
  | "panNumber"
  | "currentAddress"
  | "currentPincode"
  | "presentAddress"
  | "presentPincode"
  | "permanentAddress"
  | "permanentPincode"
  | "requestedAmount";

/** Plain-language per-field inline validation triggered on blur (`onBlur`). */
export function validateLeadField(
  field: ValidatableLeadField,
  draft: Pick<
    LeadDraftState,
    | "firstName"
    | "lastName"
    | "dob"
    | "phone"
    | "email"
    | "panNumber"
    | "currentAddress"
    | "currentPincode"
    | "presentSameAsPermanent"
    | "presentAddress"
    | "presentPincode"
    | "permanentSame"
    | "permanentAddress"
    | "permanentPincode"
    | "requestedAmount"
  >
): string | undefined {
  switch (field) {
    case "firstName":
      if (!draft.firstName.trim()) {
        return "Enter customer's first name as on Aadhaar / PAN.";
      }
      return undefined;
    case "lastName":
      if (!draft.lastName.trim()) {
        return "Enter last name (or surname) to match KYC records.";
      }
      return undefined;
    case "dob":
      if (!draft.dob?.trim()) {
        return "Enter date of birth (YYYY-MM-DD).";
      }
      return undefined;
    case "phone":
      if (!PHONE_REGEX.test(draft.phone.trim())) {
        return "Enter all 10 mobile digits starting with 6–9 so we can verify OTP.";
      }
      return undefined;
    case "email":
      if (draft.email.trim() && !EMAIL_REGEX.test(draft.email.trim())) {
        return "Enter a valid email like name@gmail.com, or leave empty.";
      }
      return undefined;
    case "panNumber":
      if (draft.panNumber.trim() && !PAN_REGEX.test(draft.panNumber.trim())) {
        return "PAN should be 10 characters like ABCDE1234F.";
      }
      return undefined;
    case "presentAddress":
    case "currentAddress": {
      const addr = field === "presentAddress" ? draft.presentAddress : draft.currentAddress;
      if (
        field === "presentAddress" &&
        draft.presentSameAsPermanent &&
        draft.permanentAddress.trim()
      ) {
        return undefined;
      }
      if (!addr.trim() || LEADING_SPECIAL_CHAR_REGEX.test(addr.trim())) {
        return "Enter street, shop, or house address starting with letters or numbers.";
      }
      return undefined;
    }
    case "presentPincode":
    case "currentPincode": {
      const pin = field === "presentPincode" ? draft.presentPincode : draft.currentPincode;
      if (
        field === "presentPincode" &&
        draft.presentSameAsPermanent &&
        PINCODE_REGEX.test(draft.permanentPincode.trim())
      ) {
        return undefined;
      }
      if (!PINCODE_REGEX.test(pin.trim())) {
        return "Enter a valid 6-digit Indian pincode (e.g. 302019).";
      }
      return undefined;
    }
    case "permanentAddress":
      if (
        !draft.permanentAddress.trim() ||
        LEADING_SPECIAL_CHAR_REGEX.test(draft.permanentAddress.trim())
      ) {
        return "Enter permanent address as on KYC document.";
      }
      return undefined;
    case "permanentPincode":
      if (!PINCODE_REGEX.test(draft.permanentPincode.trim())) {
        return "Enter a valid 6-digit permanent pincode.";
      }
      return undefined;
    case "requestedAmount":
      if (!Number.isFinite(draft.requestedAmount) || draft.requestedAmount < 50_000) {
        return "Requested loan amount must be at least ₹50,000.";
      }
      return undefined;
  }
}

export function createInitialLeadDraft(): LeadDraftState {
  return {
    currentStep: 1,
    flowPath: "bm_quick",
    customerNameSingle: "",
    consentMode: "desk_otp",
    termsScrolled: false,
    dncConsentChecked: false,
    b2OtpVerified: false,
    digiLockerStatus: "idle",
    dob: "",
    gender: undefined,
    digiLockerPhotoUrl: undefined,
    assignedOfficerId: "SO-1001",
    assignedInstruction: "",
    handOffEnabled: false,
    autoLeadPreview: buildAutoLeadPreviewId(),
    sourcingChannelId: "dst",
    partnerId: "",
    branchId: MGHF_BRANCHES[0].id,
    kyc_mode: "MANUAL",
    verificationMode: "manual",
    prefillSource: "none",
    identityEditUnlocked: false,
    ocrPrefill: null,
    dncConsentLog: null,
    firstName: "",
    middleName: "",
    lastName: "",
    showMiddleName: false,
    phone: "",
    email: "",
    showEmail: false,
    panNumber: "",
    aadhaarLast4Manual: "",
    permanentSame: false,
    permanentAddress: "",
    permanentPincode: "",
    presentSameAsPermanent: false,
    presentAddress: "",
    presentPincode: "",
    currentAddress: "",
    currentPincode: "",
    propertyFinalized: "finalized",
    propertyType: PROPERTY_TYPES[0],
    propertyValueEstimate: 1_200_000,
    ownsShopOrBusiness: true,
    shopOwnership: "Rented",
    productCategoryId: LOAN_PRODUCTS[0].id,
    subCategoryId: LOAN_PRODUCTS[0].purposes[0],
    endUse: undefined,
    requestedAmount: 600_000,
    leadType: undefined,
    nature: undefined,
    liveCaptures: {},
    followUpDate: "2026-12-12",
    remarks: "",
    showRemarks: false,
    coApplicants: [],
    obligations: [],
  };
}

export const BRANCH_OFFICERS: BranchOfficer[] = [
  {
    id: "SO-1001",
    name: "Raghavendra Singh",
    roleTitle: "Field Sales Officer",
    roleType: "sales_officer",
    beat: "Sodala & Sabzi Mandi Beat",
    activeCount: 4,
    avatarInitials: "RS",
  },
  {
    id: "SO-1002",
    name: "Pooja Verma",
    roleTitle: "Housing Loan Officer",
    roleType: "sales_officer",
    beat: "Ajmer Road & Heera Nagar",
    activeCount: 2,
    avatarInitials: "PV",
  },
  {
    id: "CR-2001",
    name: "Vikram Meena",
    roleTitle: "Branch Credit Officer",
    roleType: "credit",
    beat: "Jaipur Cluster PD & Checks",
    activeCount: 3,
    avatarInitials: "VM",
  },
  {
    id: "BM-9001",
    name: "Anil Rathore",
    roleTitle: "Branch Manager",
    roleType: "bm",
    beat: "Jaipur HO - (555)",
    activeCount: 1,
    avatarInitials: "AR",
  },
];

/** Strictly enforces `XXXX XXXX 1234` masked Aadhaar formatting everywhere. */
export function maskAadhaarStrict(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const tail = digits.slice(-4).padStart(4, "8");
  return `XXXX XXXX ${tail}`;
}

export function splitSingleFullName(name: string): {
  firstName: string;
  middleName: string;
  lastName: string;
} {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", middleName: "", lastName: "" };
  if (parts.length === 1) return { firstName: parts[0], middleName: "", lastName: parts[0] };
  if (parts.length === 2) return { firstName: parts[0], middleName: "", lastName: parts[1] };
  return {
    firstName: parts[0],
    middleName: parts.slice(1, -1).join(" "),
    lastName: parts[parts.length - 1],
  };
}
