import type {
  AddressBlock,
  BranchRecord,
  DedupeMatch,
  LeadMode,
  LeadState,
  LeadTemperature,
  PincodeRecord,
  StepId,
} from "@/lib/lead-types"

export const LOAN_PRODUCTS = [
  "Home Loan (Purchase)",
  "Self-Construction Loan",
  "Home Extension / Improvement",
  "Plot + Construction",
  "Loan Against Property (Micro LAP)",
] as const

export const HOUSING_CATEGORIES = [
  "Affordable Purchase",
  "Self-Construction",
  "Extension / Renovation",
  "BT + Top-Up",
  "Green Home",
] as const

export const LAP_CATEGORIES = [
  "Residential Property",
  "Mixed-Use (Shop + Residence)",
  "Commercial / Shop",
  "Secured Business Loan (SBL / MSME)",
] as const

export const HOUSING_PURPOSES = [
  "Ready House Purchase",
  "Resale Purchase",
  "Self-Construction",
  "Home Extension",
  "Renovation / Repair",
  "Green / Solar Upgrade",
  "Balance Transfer",
] as const

export const LAP_PURPOSES = [
  "Working Capital",
  "Business Expansion",
  "Equipment / Stock Purchase",
  "Debt Consolidation / BT",
  "Personal / Medical / Education",
] as const

const CATEGORIES_BY_PRODUCT: Record<string, readonly string[]> = {
  "Home Loan (Purchase)": HOUSING_CATEGORIES,
  "Self-Construction Loan": HOUSING_CATEGORIES,
  "Home Extension / Improvement": HOUSING_CATEGORIES,
  "Plot + Construction": HOUSING_CATEGORIES,
  "Loan Against Property (Micro LAP)": LAP_CATEGORIES,
}

const PURPOSES_BY_PRODUCT: Record<string, readonly string[]> = {
  "Home Loan (Purchase)": HOUSING_PURPOSES,
  "Self-Construction Loan": HOUSING_PURPOSES,
  "Home Extension / Improvement": HOUSING_PURPOSES,
  "Plot + Construction": HOUSING_PURPOSES,
  "Loan Against Property (Micro LAP)": LAP_PURPOSES,
}

/** Returns cascading sub-categories allowed for a chosen Loan Product. */
export function getCategoriesForProduct(product: string): readonly string[] {
  return CATEGORIES_BY_PRODUCT[product] ?? []
}

/** Returns cascading loan purposes allowed for a chosen Loan Product. */
export function getPurposesForProduct(product: string): readonly string[] {
  return PURPOSES_BY_PRODUCT[product] ?? []
}

export const TICKET_BAND_MIN = 200_000
export const TICKET_BAND_MAX = 2_500_000
export const AMOUNT_DEFAULT = 500_000

export const MIN_CUSTOMER_AGE = 21
export const MAX_CUSTOMER_AGE = 65
export const HARD_MIN_AGE = 18

export const GENDERS = ["Female", "Male", "Transgender"] as const

/** Officially valid documents an individual can use. Aadhaar is never compulsory. */
export const ID_TYPES = [
  "Aadhaar",
  "Passport",
  "Driving licence",
  "Voter ID",
  "NREGA job card",
] as const

/** shortcut: hardcoded officer, read from the signed-in session once login exists. */
export const OFFICER = { name: "Rajesh", code: "DEMO-RO-01" } as const

/** Customer helpline, set per deployment. Hidden until it is configured. */
export const SUPPORT_PHONE = process.env.NEXT_PUBLIC_SUPPORT_PHONE ?? ""

export const DOCUMENTS_TO_KEEP_READY = [
  "Photo ID and address proof",
  "PAN, or signed Form 97",
  "Income proof and bank statements",
  "Property papers",
] as const

export const DEMO_OTP_CODE = "123456"
export const OTP_RESEND_SECONDS = 59

export const LEAD_TEMPERATURES: ReadonlyArray<{
  value: LeadTemperature
  label: string
  hint: string
}> = [
  { value: "Hot", label: "Hot", hint: "Today" },
  { value: "Warm", label: "Warm", hint: "2–7 days" },
  { value: "Cold", label: "Cold", hint: "14+ days" },
]

export const LEAD_SOURCES = [
  "RO (Direct)",
  "DSA",
  "Connector",
  "Builder / Dealer",
  "Customer Referral",
  "Digital / Inbound",
] as const

export const SOURCES_REQUIRING_PARTNER: readonly string[] = ["DSA", "Connector"]

export const PARTNERS = [
  "Rajasthan Realty Associates",
  "Tonk Home Connectors",
  "Shreeji FinServe DSA",
  "Jaipur Housing Mitra",
  "Maharashtra Housing Desk",
  "Western Property Network",
] as const

export const BRANCH_DIRECTORY: readonly BranchRecord[] = [
  {
    code: "NWRJ01",
    name: "Niwai (NWRJ01)",
    city: "Niwai",
    lat: 26.3654,
    lng: 75.9218,
  },
  {
    code: "TNRJ02",
    name: "Tonk (TNRJ02)",
    city: "Tonk",
    lat: 26.1664,
    lng: 75.7885,
  },
  {
    code: "JPRJ04",
    name: "Jaipur South (JPRJ04)",
    city: "Jaipur",
    lat: 26.8548,
    lng: 75.8058,
  },
  {
    code: "PNMH01",
    name: "Hadapsar, Pune (PNMH01)",
    city: "Pune",
    lat: 18.5089,
    lng: 73.9259,
  },
  {
    code: "THMH02",
    name: "Thane West (THMH02)",
    city: "Thane",
    lat: 19.2183,
    lng: 72.9781,
  },
] as const

export const DEFAULT_BRANCH: BranchRecord = BRANCH_DIRECTORY[0]

export const PINCODE_DIRECTORY: Record<string, PincodeRecord> = {
  "304021": {
    pincode: "304021",
    city: "Niwai",
    district: "Tonk",
    state: "Rajasthan",
    lat: 26.3782,
    lng: 75.928,
  },
  "304001": {
    pincode: "304001",
    city: "Tonk",
    district: "Tonk",
    state: "Rajasthan",
    lat: 26.1712,
    lng: 75.7931,
  },
  "302020": {
    pincode: "302020",
    city: "Jaipur",
    district: "Jaipur",
    state: "Rajasthan",
    lat: 26.8615,
    lng: 75.7745,
  },
  "302001": {
    pincode: "302001",
    city: "Jaipur",
    district: "Jaipur",
    state: "Rajasthan",
    lat: 26.9124,
    lng: 75.7873,
  },
  "411028": {
    pincode: "411028",
    city: "Pune",
    district: "Pune",
    state: "Maharashtra",
    lat: 18.5018,
    lng: 73.9417,
  },
  "411005": {
    pincode: "411005",
    city: "Pune",
    district: "Pune",
    state: "Maharashtra",
    lat: 18.5308,
    lng: 73.8475,
  },
  "400601": {
    pincode: "400601",
    city: "Thane",
    district: "Thane",
    state: "Maharashtra",
    lat: 19.1972,
    lng: 72.9722,
  },
  "110001": {
    pincode: "110001",
    city: "New Delhi",
    district: "Central Delhi",
    state: "Delhi",
    lat: 28.6139,
    lng: 77.209,
  },
}

export const MOCK_DEDUPE_LEADS: Record<string, DedupeMatch> = {
  "9876543210": {
    leadId: "LD-40918",
    customerName: "Ramesh Kumar Sharma",
    product: "Home Loan (Purchase)",
    stage: "Quick - Pending KYC/OTP",
    createdAt: "14 Dec 2026",
    branchName: "Niwai (NWRJ01)",
  },
  "9822011223": {
    leadId: "LD-41042",
    customerName: "Sunita Mahesh Joshi",
    product: "Loan Against Property (Micro LAP)",
    stage: "Primary - Ready for Application",
    createdAt: "11 Dec 2026",
    branchName: "Tonk (TNRJ02)",
  },
  "9988776655": {
    leadId: "LD-41109",
    customerName: "Vikas Traders Pvt Ltd",
    product: "Loan Against Property (Micro LAP)",
    stage: "Application In Progress",
    createdAt: "09 Dec 2026",
    branchName: "Jaipur South (JPRJ04)",
  },
}

export const MOCK_KYC_PORTRAIT_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">` +
      `<rect width="120" height="120" fill="#18191D"/>` +
      `<circle cx="60" cy="46" r="20" fill="#E5E7EB"/>` +
      `<path d="M24 106c0-20 16-32 36-32s36 12 36 32" fill="#E5E7EB"/>` +
    `</svg>`
  )

export const MOCK_MASKED_AADHAAR_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 190" width="320" height="190">` +
      `<rect width="320" height="190" rx="16" fill="#F4F5F7" stroke="#D1D5DB"/>` +
      `<rect x="16" y="16" width="288" height="22" rx="6" fill="#111216"/>` +
      `<text x="26" y="31" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#FFFFFF">AADHAAR · MASKED PREVIEW</text>` +
      `<rect x="16" y="52" width="56" height="68" rx="8" fill="#E5E7EB" stroke="#CBD5E1"/>` +
      `<circle cx="44" cy="76" r="11" fill="#6B7280"/>` +
      `<path d="M26 112c0-10 8-16 18-16s18 6 18 16" fill="#6B7280"/>` +
      `<text x="86" y="70" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#111216">Ananya Rajesh Kulkarni</text>` +
      `<text x="86" y="90" font-family="system-ui, sans-serif" font-size="11" fill="#4B5563">DOB: 12 / 08 / 1991 · Female</text>` +
      `<text x="86" y="108" font-family="system-ui, sans-serif" font-size="10" fill="#6B7280">Ward 8, Station Rd, Niwai 304021</text>` +
      `<rect x="16" y="136" width="122" height="28" rx="6" fill="#111216"/>` +
      `<text x="26" y="154" font-family="monospace" font-size="13" font-weight="700" fill="#9CA3AF">XXXX XXXX</text>` +
      `<rect x="144" y="136" width="76" height="28" rx="6" fill="#E5E7EB" stroke="#111216"/>` +
      `<text x="164" y="155" font-family="monospace" font-size="15" font-weight="700" fill="#111216">7392</text>` +
      `<text x="230" y="154" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="#374151">UID MASKED</text>` +
    `</svg>`
  )

export const MOCK_PAN_CARD_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 190" width="320" height="190">` +
      `<rect width="320" height="190" rx="16" fill="#141519" stroke="#374151"/>` +
      `<text x="20" y="34" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#E5E7EB">INCOME TAX DEPARTMENT · PAN</text>` +
      `<text x="20" y="64" font-family="system-ui, sans-serif" font-size="10" fill="#9CA3AF">Permanent Account Number</text>` +
      `<text x="20" y="88" font-family="monospace" font-size="18" font-weight="700" fill="#FFFFFF">ABCDE1234F</text>` +
      `<text x="20" y="122" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#F3F4F6">Ananya Rajesh Kulkarni</text>` +
      `<text x="20" y="142" font-family="system-ui, sans-serif" font-size="11" fill="#9CA3AF">DOB: 12/08/1991</text>` +
      `<rect x="234" y="64" width="64" height="76" rx="8" fill="#272930" stroke="#4B5563"/>` +
      `<circle cx="266" cy="90" r="11" fill="#D1D5DB"/>` +
      `<path d="M248 130c0-10 8-16 18-16s18 6 18 16" fill="#D1D5DB"/>` +
    `</svg>`
  )

export const DIGILOCKER_SAMPLE = {
  firstName: "Ramesh",
  middleName: "Kumar",
  lastName: "Sharma",
  gender: "Male",
  dob: "1989-07-14",
  panNumber: "BFPPS4821K",
  maskedAadhaar: "XXXX XXXX 4821",
  kycPhotoUrl: MOCK_KYC_PORTRAIT_SVG,
  permanentAddress: {
    pincode: "304021",
    city: "Niwai",
    district: "Tonk",
    state: "Rajasthan",
    line1: "Plot 14, Ward 8, Station Road",
    line2: "Near Old Krishi Mandi, Niwai",
  } satisfies AddressBlock,
}

export const OCR_SAMPLE = {
  firstName: "Ananya",
  middleName: "Rajesh",
  lastName: "Kulkarni",
  gender: "Female",
  dob: "1991-08-12",
  panNumber: "ABCDE1234F",
  maskedAadhaar: "XXXX XXXX 7392",
  kycPhotoUrl: MOCK_KYC_PORTRAIT_SVG,
  ocrAadhaarPreviewUrl: MOCK_MASKED_AADHAAR_SVG,
  ocrPanPreviewUrl: MOCK_PAN_CARD_SVG,
  permanentAddress: {
    pincode: "304021",
    city: "Niwai",
    district: "Tonk",
    state: "Rajasthan",
    line1: "House 22, Gopal Nagar",
    line2: "Opposite Tehsil Office",
  } satisfies AddressBlock,
}

export const FLOWS: Record<LeadMode, readonly StepId[]> = {
  quick: ["phone", "loan", "quick_identity_address", "crm"],
  primary: ["phone", "loan", "kyc", "address", "photo", "crm", "review"],
}

export const STEP_META: Record<StepId, { title: string; helper?: string }> = {
  loan: { title: "Which loan?" },
  quick_identity_address: { title: "Who is the customer?" },
  kyc: { title: "Verify identity" },
  address: { title: "Confirm address" },
  phone: { title: "Mobile and consent" },
  photo: {
    title: "Take a photo",
    helper: "Use a plain white background with only the customer in view.",
  },
  crm: { title: "Priority and source" },
  review: { title: "Check and create" },
}

/** Empty address template. */
export function createEmptyAddress(): AddressBlock {
  return {
    pincode: "",
    city: "",
    district: "",
    state: "",
    line1: "",
    line2: "",
  }
}

/** Returns YYYY-MM-DD for local today (offset by optional days). */
export function getLocalDateIso(daysOffset = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + daysOffset)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/** Generates a mock Lead ID. */
export function generateMockLeadId(): string {
  return `LD-${Math.floor(100000 + Math.random() * 899999)}`
}

/** Initial state factory for a fresh Quick or Primary lead. */
export function createInitialLeadState(mode: LeadMode | null = null): LeadState {
  const status =
    mode === "quick"
      ? "Quick - Pending KYC/OTP"
      : "Primary - Ready for Application"

  return {
    leadMode: mode,
    status,
    upgradedFromLeadId: "",
    stepIndex: 0,
    done: false,
    leadId: "",

    loanProduct: "",
    loanCategory: "",
    amountInput: AMOUNT_DEFAULT.toLocaleString("en-IN"),
    amount: AMOUNT_DEFAULT,
    loanPurpose: "",
    customerType: "Individual",
    entityName: "",

    firstName: "",
    middleName: "",
    lastName: "",
    gender: "",
    dob: "",
    panNumber: "",
    maskedAadhaar: "",
    idType: ID_TYPES[0],
    idNumber: "",
    noPan: false,
    kycPath: "none",
    kycStatus: "idle",
    kycPhotoUrl: "",
    ocrAadhaarUploaded: false,
    ocrPanUploaded: false,
    ocrAadhaarPreviewUrl: "",
    ocrPanPreviewUrl: "",

    permanentAddress: createEmptyAddress(),
    presentSameAsPermanent: false,
    presentAddress: createEmptyAddress(),
    presentAddressDeclared: false,

    phone: "",
    dedupeMatch: null,
    verifyMode: "otp",
    verifyStatus: "idle",
    otpCode: "",
    consentCapturedAt: "",
    consentLanguage: "en",
    consents: {},

    photoCaptured: false,
    photoDataUrl: null,
    photoLat: null,
    photoLng: null,
    photoCapturedAt: "",
    livelinessVerified: false,

    leadType: "",
    followUpDate: "",
    branchCode: DEFAULT_BRANCH.code,
    branchName: DEFAULT_BRANCH.name,
    branchAutoMapped: true,
    sourceOfLead: "",
    partnerName: "",
    distanceKm: null,

    detailsConfirmed: false,
  }
}

/**
 * Converts a completed Quick Lead into a pre-filled Primary Lead.
 * The caller opens it at the first step that still needs work.
 */
export function upgradeQuickLeadToPrimary(quickLead: LeadState): LeadState {
  const hasSavedPresentAddress = Boolean(
    quickLead.presentAddress.pincode || quickLead.presentAddress.line1
  )

  return {
    ...quickLead,
    leadMode: "primary",
    status: "Primary - Ready for Application",
    upgradedFromLeadId: quickLead.leadId || quickLead.upgradedFromLeadId,
    stepIndex: 0,
    done: false,
    // Keep existing Loan, Identity, Present Address, Phone, and CRM values intact;
    // preserve Permanent Address if any, and default toggle to "No" if Quick Present Address exists.
    presentSameAsPermanent: hasSavedPresentAddress ? false : true,
  }
}
