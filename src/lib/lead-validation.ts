import {
  AMOUNT_DEFAULT,
  BRANCH_DIRECTORY,
  DEFAULT_BRANCH,
  getCategoriesForProduct,
  getLocalDateIso,
  getPurposesForProduct,
  HARD_MIN_AGE,
  MAX_CUSTOMER_AGE,
  MIN_CUSTOMER_AGE,
  MOCK_DEDUPE_LEADS,
  PINCODE_DIRECTORY,
  SOURCES_REQUIRING_PARTNER,
  TICKET_BAND_MAX,
  TICKET_BAND_MIN,
} from "@/lib/lead-config"
import type {
  AddressBlock,
  DedupeMatch,
  LeadState,
  LeadValidationErrors,
  PincodeRecord,
  StepId,
} from "@/lib/lead-types"

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
] as const

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
] as const

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n]
  const ten = Math.floor(n / 10)
  const one = n % 10
  return one === 0 ? TENS[ten] : `${TENS[ten]}-${ONES[one]}`
}

function threeDigitWords(n: number): string {
  const hundreds = Math.floor(n / 100)
  const rem = n % 100
  const parts: string[] = []
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`)
  if (rem > 0) parts.push(twoDigitWords(rem))
  return parts.join(" ")
}

/**
 * Converts a positive integer rupee amount into Indian numbering system words
 * (e.g., `500000` -> `"Five Lakh"`, `2500000` -> `"Twenty-Five Lakh"`).
 */
export function formatIndianWords(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return ""
  const whole = Math.floor(amount)
  if (whole === 0) return ""

  const parts: string[] = []
  const crore = Math.floor(whole / 10_000_000)
  const remAfterCrore = whole % 10_000_000
  const lakh = Math.floor(remAfterCrore / 100_000)
  const remAfterLakh = remAfterCrore % 100_000
  const thousand = Math.floor(remAfterLakh / 1000)
  const rest = remAfterLakh % 1000

  if (crore > 0) {
    parts.push(`${crore >= 100 ? formatIndianWords(crore) : twoDigitWords(crore)} Crore`)
  }
  if (lakh > 0) {
    parts.push(`${twoDigitWords(lakh)} Lakh`)
  }
  if (thousand > 0) {
    parts.push(`${twoDigitWords(thousand)} Thousand`)
  }
  if (rest > 0) {
    parts.push(threeDigitWords(rest))
  }

  return parts.join(" ").trim()
}

/** Formats rupee amounts using Indian digit grouping (`₹5,00,000`). */
export function formatInr(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0)
  return `₹${rounded.toLocaleString("en-IN")}`
}

/** Formats integer strings with Indian comma separators (`5,00,000`) without currency symbol. */
export function formatIndianDigits(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return ""
  return Math.round(value).toLocaleString("en-IN")
}

/** Returns soft ticket-band guidance (`₹2L – ₹25L`) without blocking custom valid inputs. */
export function getTicketBandHint(amount: number): {
  inBand: boolean
  tone: "neutral" | "warn"
  message: string
} {
  if (!Number.isFinite(amount) || amount <= 0) {
    return {
      inBand: false,
      tone: "warn",
      message: "Ticket band: ₹2L – ₹25L",
    }
  }
  if (amount >= TICKET_BAND_MIN && amount <= TICKET_BAND_MAX) {
    return {
      inBand: true,
      tone: "neutral",
      message: "Within standard ticket band (₹2L – ₹25L)",
    }
  }
  return {
    inBand: false,
    tone: "warn",
    message: "Outside ₹2L–₹25L. This may need extra approval.",
  }
}

/** Formats split first, middle, and last names into a clean display string. */
export function formatCustomerFullName(
  firstName: string,
  middleName: string,
  lastName: string
): string {
  return [firstName, middleName, lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ")
}

/** Formats 10-digit Indian mobile numbers cleanly for review cards. */
export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, "")
  if (digits.length !== 10) return phone
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`
}

/** Formats YYYY-MM-DD dates for readable UI chips and summaries. */
export function formatDateDisplay(iso: string): string {
  if (!iso) return ""
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return iso
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ]
  const monthIdx = Number(match[2]) - 1
  const monthLabel = months[monthIdx] ?? match[2]
  return `${match[3]} ${monthLabel} ${match[1]}`
}

/** Calculates exact completed age in years from an ISO YYYY-MM-DD date. */
export function calculateAge(dobIso: string, today = new Date()): number | null {
  if (!dobIso) return null
  const match = dobIso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2]) - 1
  const day = Number(match[3])
  const dob = new Date(year, month, day)
  if (
    Number.isNaN(dob.getTime()) ||
    dob.getFullYear() !== year ||
    dob.getMonth() !== month ||
    dob.getDate() !== day
  ) {
    return null
  }
  let age = today.getFullYear() - dob.getFullYear()
  const monthDiff = today.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--
  }
  return age
}

export interface AgePolicyEvaluation {
  status: "empty" | "invalid" | "under_min_age" | "outside_policy" | "eligible"
  age: number | null
  message?: string
}

/** Evaluates applicant DOB against MGHF Age Policy (`21–65 yrs`). */
export function evaluateAgePolicy(
  dobIso: string,
  today = new Date()
): AgePolicyEvaluation {
  if (!dobIso.trim()) {
    return { status: "empty", age: null }
  }
  const age = calculateAge(dobIso, today)
  if (age === null || age < 0 || age > 105) {
    return {
      status: "invalid",
      age,
      message: "Enter a valid date of birth",
    }
  }
  if (age < HARD_MIN_AGE) {
    return {
      status: "under_min_age",
      age,
      message: "Customer must be at least 18 years old",
    }
  }
  if (age < MIN_CUSTOMER_AGE || age > MAX_CUSTOMER_AGE) {
    return {
      status: "outside_policy",
      age,
      message: `Age ${age} is outside the ${MIN_CUSTOMER_AGE}–${MAX_CUSTOMER_AGE} policy range`,
    }
  }
  return {
    status: "eligible",
    age,
    message: `Age ${age}`,
  }
}

/** Masks Aadhaar digits while keeping the final 4 digits visible (`XXXX XXXX 4821`). */
export function maskAadhaarNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "")
  if (digits.length < 4) return "XXXX XXXX XXXX"
  const last4 = digits.slice(-4)
  return `XXXX XXXX ${last4}`
}

/** Validates standard 10-character Indian PAN format (`ABCDE1234F`). */
export function isValidPan(pan: string): boolean {
  return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan.trim().toUpperCase())
}

const REGION_FALLBACKS: Record<
  string,
  Omit<PincodeRecord, "pincode">
> = {
  "1": { city: "New Delhi", district: "Central Delhi", state: "Delhi", lat: 28.6139, lng: 77.209 },
  "2": { city: "Lucknow", district: "Lucknow", state: "Uttar Pradesh", lat: 26.8467, lng: 80.9462 },
  "3": { city: "Niwai", district: "Tonk", state: "Rajasthan", lat: 26.3782, lng: 75.928 },
  "4": { city: "Pune", district: "Pune", state: "Maharashtra", lat: 18.5018, lng: 73.9417 },
  "5": { city: "Hyderabad", district: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867 },
  "6": { city: "Chennai", district: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  "7": { city: "Kolkata", district: "Kolkata", state: "West Bengal", lat: 22.5726, lng: 88.3639 },
  "8": { city: "Patna", district: "Patna", state: "Bihar", lat: 25.5941, lng: 85.1376 },
}

/**
 * Resolves a 6-digit Indian pincode into City, District, State, and centroid Lat/Lng.
 * Returns null while incomplete or invalid.
 */
export function lookupPincode(pincode: string): PincodeRecord | null {
  const clean = pincode.replace(/\D/g, "")
  if (!/^[1-9][0-9]{5}$/.test(clean)) return null
  if (PINCODE_DIRECTORY[clean]) return PINCODE_DIRECTORY[clean]
  const fallback = REGION_FALLBACKS[clean[0]]
  if (!fallback) return null
  return {
    pincode: clean,
    ...fallback,
  }
}

/** Checks silent mock Dedupe catalog for active existing leads on the same mobile. */
export function lookupDedupeLead(phone: string): DedupeMatch | null {
  const clean = phone.replace(/\D/g, "")
  if (clean.length !== 10) return null
  return MOCK_DEDUPE_LEADS[clean] ?? null
}

/** Returns customer's active Present Address regardless of Same-as-Permanent flag. */
export function getEffectivePresentAddress(state: LeadState): AddressBlock {
  return state.presentSameAsPermanent
    ? state.permanentAddress
    : state.presentAddress
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180
}

/** Calculates great-circle distance in kilometers rounded to 2 decimal places. */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c * 100) / 100
}

/**
 * Computes auto-calculated Distance from Branch (Km) from captured Geo-Pin (GPS Lat/Lng)
 * or customer pincode coordinates vs the currently mapped branch.
 */
export function calculateDistanceFromBranchKm(state: LeadState): number | null {
  const branch =
    BRANCH_DIRECTORY.find((item) => item.code === state.branchCode) ??
    DEFAULT_BRANCH

  if (state.photoLat !== null && state.photoLng !== null) {
    return haversineKm(branch.lat, branch.lng, state.photoLat, state.photoLng)
  }

  const effectiveAddr = getEffectivePresentAddress(state)
  const pinMatch =
    lookupPincode(effectiveAddr.pincode) ??
    lookupPincode(state.permanentAddress.pincode)

  if (!pinMatch) return null
  return haversineKm(branch.lat, branch.lng, pinMatch.lat, pinMatch.lng)
}

/**
 * Returns validation errors for a specific wizard step under the active LeadMode
 * (`quick` vs `primary`).
 */
export function getStepErrors(
  stepId: StepId,
  state: LeadState,
  today = new Date()
): LeadValidationErrors {
  const errors: LeadValidationErrors = {}

  if (stepId === "loan") {
    if (!state.loanProduct) {
      errors.loanProduct = "Select a loan product"
    } else {
      const validCategories = getCategoriesForProduct(state.loanProduct)
      if (!state.loanCategory || !validCategories.includes(state.loanCategory)) {
        errors.loanCategory = "Select a category"
      }
      const validPurposes = getPurposesForProduct(state.loanProduct)
      if (!state.loanPurpose || !validPurposes.includes(state.loanPurpose)) {
        errors.loanPurpose = "Select a purpose"
      }
    }

    if (!Number.isFinite(state.amount) || state.amount <= 0) {
      errors.amount = "Enter the loan amount"
    }

    if (
      state.customerType === "Non-Individual" &&
      state.entityName.trim().length < 2
    ) {
      errors.entityName = "Enter the firm name"
    }

    return errors
  }

  if (stepId === "quick_identity_address") {
    if (state.firstName.trim().length < 2) {
      errors.firstName =
        state.customerType === "Non-Individual"
          ? "Enter the signatory's first name"
          : "Enter first name"
    }
    if (state.lastName.trim().length < 1) {
      errors.lastName = "Enter last name"
    }

    const ageEval = evaluateAgePolicy(state.dob, today)
    if (ageEval.status === "empty") {
      errors.dob = "Select date of birth"
    } else if (
      ageEval.status === "invalid" ||
      ageEval.status === "under_min_age"
    ) {
      errors.dob = ageEval.message
    }
    // Quick Lead displays outside_policy (18–20 or >65) as a silent warning without hard-blocking lead capture.

    const pin = state.presentAddress.pincode.replace(/\D/g, "")
    if (!/^[1-9][0-9]{5}$/.test(pin) || !state.presentAddress.city) {
      errors.presPincode = "Enter a valid 6-digit pincode"
    }
    if (state.presentAddress.line1.trim().length < 4) {
      errors.presLine1 = "Enter the house number and street"
    }

    return errors
  }

  if (stepId === "kyc") {
    if (!state.consents.kyc) {
      errors.consentKyc = "Ask for the customer's consent first"
      return errors
    }
    if (state.kycPath === "none") {
      errors.kycPath = "Choose DigiLocker or Scan ID"
      return errors
    }

    if (state.kycPath === "digilocker") {
      if (state.kycStatus !== "verified") {
        errors.kycStatus = "Fetch the customer's details from DigiLocker"
      }
      return errors
    }

    // OCR Path — uploaded docs + editable extracted identity fields strictly enforced
    const usesAadhaar = state.idType === "Aadhaar"
    if (!state.ocrAadhaarUploaded || (!state.noPan && !state.ocrPanUploaded)) {
      errors.ocrDocuments = state.noPan
        ? `Scan the ${state.idType}`
        : `Scan both ${state.idType} and PAN`
    }
    if (!state.gender) {
      errors.gender = "Select gender"
    }
    if (state.firstName.trim().length < 2) {
      errors.firstName = "Enter first name"
    }
    if (state.lastName.trim().length < 1) {
      errors.lastName = "Enter last name"
    }
    const ageEval = evaluateAgePolicy(state.dob, today)
    if (ageEval.status === "empty") {
      errors.dob = "Enter the date of birth"
    } else if (ageEval.status !== "eligible") {
      errors.dob =
        ageEval.message ??
        `Applicant must be ${MIN_CUSTOMER_AGE}–${MAX_CUSTOMER_AGE} years old`
    }
    if (!state.noPan && !isValidPan(state.panNumber)) {
      errors.panNumber = "Enter a valid PAN, like ABCDE1234F"
    }
    if (usesAadhaar && !/\d{4}$/.test(state.maskedAadhaar)) {
      errors.maskedAadhaar = "Scan Aadhaar again"
    }
    if (!usesAadhaar && state.idNumber.trim().length < 4) {
      errors.idNumber = `Enter the ${state.idType} number`
    }

    return errors
  }

  if (stepId === "address") {
    const permPin = state.permanentAddress.pincode.replace(/\D/g, "")
    if (!/^[1-9][0-9]{5}$/.test(permPin) || !state.permanentAddress.city) {
      errors.permPincode = "Enter a valid 6-digit pincode"
    }
    if (state.permanentAddress.line1.trim().length < 4) {
      errors.permLine1 = "Enter the house number and street"
    }

    if (!state.presentSameAsPermanent) {
      const presPin = state.presentAddress.pincode.replace(/\D/g, "")
      if (!/^[1-9][0-9]{5}$/.test(presPin) || !state.presentAddress.city) {
        errors.presPincode = "Enter a valid 6-digit pincode"
      }
      if (state.presentAddress.line1.trim().length < 4) {
        errors.presLine1 = "Enter the house number and street"
      }
      if (!state.presentAddressDeclared) {
        errors.presDeclared = "Ask the customer to confirm this address"
      }
    }

    return errors
  }

  if (stepId === "phone") {
    if (!/^[6-9]\d{9}$/.test(state.phone)) {
      errors.phone = "Enter a valid 10-digit mobile number"
    }

    if (!state.consents.enquiry) {
      errors.consentEnquiry = "The customer must agree before you continue"
    }

    // A quick lead may wait on a consent link. A primary lead needs the answer now.
    const linkPending =
      state.leadMode === "quick" &&
      state.verifyMode === "consent_link" &&
      state.verifyStatus === "sent"
    if (state.verifyStatus !== "verified" && !linkPending) {
      errors.phoneVerify = "Verify the mobile number to continue"
    }

    return errors
  }

  if (stepId === "photo") {
    if (!state.consents.photo_location) {
      errors.consentPhoto = "Ask for the customer's consent first"
    }
    if (
      state.leadMode === "primary" &&
      (!state.photoCaptured || !state.livelinessVerified)
    ) {
      errors.photo = "Take the customer's photo to continue"
    }
    return errors
  }

  if (stepId === "crm") {
    if (!state.leadType) {
      errors.leadType = "Select a priority"
    }

    if (state.leadType === "Warm" || state.leadType === "Cold") {
      const todayIso = getLocalDateIso(0)
      if (!state.followUpDate) {
        errors.followUpDate = "Select a follow-up date"
      } else if (state.followUpDate < todayIso) {
        errors.followUpDate = "Follow-up date cannot be in the past"
      }
    }

    if (!state.branchCode) {
      errors.branch = "Select a branch"
    }

    if (!state.sourceOfLead) {
      errors.sourceOfLead = "Select a source"
    } else if (
      SOURCES_REQUIRING_PARTNER.includes(state.sourceOfLead) &&
      !state.partnerName
    ) {
      errors.partnerName = `Select the ${state.sourceOfLead} partner`
    }

    return errors
  }

  if (stepId === "review") {
    const stepsToCheck: StepId[] = [
      "loan",
      "kyc",
      "address",
      "phone",
      "photo",
      "crm",
    ]
    return Object.assign(
      state.detailsConfirmed
        ? {}
        : { detailsConfirmed: "Ask the customer to confirm these details" },
      ...stepsToCheck.map((s) => getStepErrors(s, state, today))
    )
  }

  return errors
}

/** Index of the first step that still needs work, or the last step if none do. */
export function firstOpenStepIndex(steps: readonly StepId[], state: LeadState) {
  const index = steps.findIndex((id) => !isStepValid(id, state))
  return index === -1 ? steps.length - 1 : index
}

/**
 * Copy of a lead that is safe to keep in browser storage. ID numbers, scans,
 * photo and OTP are dropped, so a lost phone does not expose them.
 */
export function redactForStorage(state: LeadState): LeadState {
  return {
    ...state,
    panNumber: "",
    maskedAadhaar: "",
    idNumber: "",
    kycPath: "none",
    kycStatus: "idle",
    kycPhotoUrl: "",
    ocrAadhaarUploaded: false,
    ocrPanUploaded: false,
    ocrAadhaarPreviewUrl: "",
    ocrPanPreviewUrl: "",
    otpCode: "",
    photoCaptured: false,
    photoDataUrl: null,
    photoLat: null,
    photoLng: null,
    photoCapturedAt: "",
    livelinessVerified: false,
    detailsConfirmed: false,
  }
}

/** Convenience boolean check for step validity. */
export function isStepValid(
  stepId: StepId,
  state: LeadState,
  today = new Date()
): boolean {
  return Object.keys(getStepErrors(stepId, state, today)).length === 0
}

/** Returns true if user has entered meaningful data worth preserving in draft storage. */
export function hasEnteredDraftData(state: LeadState): boolean {
  return Boolean(
    state.loanProduct ||
      state.loanCategory ||
      state.loanPurpose ||
      state.entityName.trim() ||
      state.amount !== AMOUNT_DEFAULT ||
      state.firstName.trim() ||
      state.lastName.trim() ||
      state.dob ||
      state.presentAddress.pincode ||
      state.presentAddress.line1.trim() ||
      state.phone.trim() ||
      state.kycStatus !== "idle" ||
      state.photoCaptured ||
      state.leadType ||
      state.sourceOfLead
  )
}

/** Time-of-day greeting for the launcher home screen. */
export function getGreeting(now = new Date()): string {
  const hour = now.getHours()
  if (hour < 12) return "Good morning"
  if (hour < 17) return "Good afternoon"
  return "Good evening"
}
