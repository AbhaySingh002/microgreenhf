import { describe, expect, test } from "bun:test"
import {
  createInitialLeadState,
  DIGILOCKER_SAMPLE,
  FLOWS,
  getCategoriesForProduct,
  getLocalDateIso,
  getPurposesForProduct,
  OCR_SAMPLE,
  upgradeQuickLeadToPrimary,
} from "../lead-config"
import {
  calculateAge,
  calculateDistanceFromBranchKm,
  evaluateAgePolicy,
  firstOpenStepIndex,
  formatCustomerFullName,
  formatDateDisplay,
  formatIndianWords,
  formatInr,
  formatPhoneDisplay,
  getStepErrors,
  getTicketBandHint,
  isStepValid,
  isValidPan,
  lookupDedupeLead,
  lookupPincode,
  maskAadhaarNumber,
  redactForStorage,
} from "../lead-validation"

const CONSENT = {
  acceptedAt: "2026-12-17T10:00:00.000Z",
  language: "en",
  noticeVersion: "test",
} as const

describe("Formatting, words, age policy, pincode, and distance helpers", () => {
  test("formats Indian rupee grouping and Indian numbering words", () => {
    expect(formatInr(500000)).toBe("₹5,00,000")
    expect(formatInr(2500000)).toBe("₹25,00,000")
    expect(formatIndianWords(500000)).toBe("Five Lakh")
    expect(formatIndianWords(2500000)).toBe("Twenty-Five Lakh")
    expect(formatIndianWords(125000)).toBe("One Lakh Twenty-Five Thousand")
    expect(formatIndianWords(0)).toBe("")
  })

  test("evaluates soft ticket-band hint cleanly", () => {
    expect(getTicketBandHint(500000).inBand).toBe(true)
    expect(getTicketBandHint(2500000).inBand).toBe(true)
    expect(getTicketBandHint(150000).inBand).toBe(false)
    expect(getTicketBandHint(3500000).tone).toBe("warn")
  })

  test("formats split names, phone numbers, masked Aadhaar, and dates", () => {
    expect(formatCustomerFullName("Ramesh", "", "Sharma")).toBe("Ramesh Sharma")
    expect(formatCustomerFullName("Ramesh", "Kumar", "Sharma")).toBe(
      "Ramesh Kumar Sharma"
    )
    expect(formatPhoneDisplay("9876543210")).toBe("+91 98765 43210")
    expect(formatDateDisplay("1989-07-14")).toBe("14 Jul 1989")
    expect(maskAadhaarNumber("912345674821")).toBe("XXXX XXXX 4821")
    expect(isValidPan("ABCDE1234F")).toBe(true)
    expect(isValidPan("BADPAN")).toBe(false)
  })

  test("calculates exact age and evaluates 21–65 yrs policy", () => {
    const ref = new Date(2026, 11, 17) // 17 Dec 2026
    expect(calculateAge("1989-07-14", ref)).toBe(37)
    expect(evaluateAgePolicy("2007-01-01", ref).status).toBe("outside_policy")
    expect(evaluateAgePolicy("2010-01-01", ref).status).toBe("under_min_age")
    expect(evaluateAgePolicy("1989-07-14", ref).status).toBe("eligible")
    expect(evaluateAgePolicy("1991-02-31", ref).status).toBe("invalid")
  })

  test("resolves 6-digit pincode, dedupe lead, and Niwai branch distance", () => {
    const niwaiPin = lookupPincode("304021")
    expect(niwaiPin?.city).toBe("Niwai")
    expect(niwaiPin?.district).toBe("Tonk")
    expect(niwaiPin?.state).toBe("Rajasthan")

    expect(lookupPincode("3040")).toBeNull()
    expect(lookupDedupeLead("9876543210")?.leadId).toBe("LD-40918")
    expect(lookupDedupeLead("9000000001")).toBeNull()

    const state = createInitialLeadState("primary")
    state.branchCode = "NWRJ01"
    state.presentAddress = {
      pincode: "304021",
      city: "Niwai",
      district: "Tonk",
      state: "Rajasthan",
      line1: "Plot 14, Ward 8",
      line2: "",
    }
    expect(calculateDistanceFromBranchKm(state)).toBe(1.55)
  })
})

describe("Block 1 cascading loan & entity validation", () => {
  test("validates cascading Product -> Category & Purpose and Non-Individual entity", () => {
    const state = createInitialLeadState("quick")
    state.loanProduct = "Home Loan (Purchase)"
    expect(getCategoriesForProduct(state.loanProduct)).toContain(
      "Affordable Purchase"
    )
    expect(getPurposesForProduct(state.loanProduct)).toContain(
      "Ready House Purchase"
    )

    state.loanCategory = "Affordable Purchase"
    state.loanPurpose = "Ready House Purchase"
    expect(isStepValid("loan", state)).toBe(true)

    // Switching to Micro LAP makes Housing category/purpose invalid
    state.loanProduct = "Loan Against Property (Micro LAP)"
    expect(isStepValid("loan", state)).toBe(false)
    expect(getStepErrors("loan", state).loanCategory).toBeDefined()
    expect(getStepErrors("loan", state).loanPurpose).toBeDefined()

    state.loanCategory = "Residential Property"
    state.loanPurpose = "Working Capital"
    state.customerType = "Non-Individual"
    expect(isStepValid("loan", state)).toBe(false)
    expect(getStepErrors("loan", state).entityName).toBeDefined()

    state.entityName = "Sharma Kirana Enterprises"
    expect(isStepValid("loan", state)).toBe(true)
  })
})

describe("Quick Lead (~1 min) validation & status", () => {
  test("Quick flow has 4 steps (omits KYC, Dual Address, Photo) and permits pending OTP/Consent", () => {
    expect(FLOWS.quick).toEqual([
      "phone",
      "loan",
      "quick_identity_address",
      "crm",
    ])

    const ref = new Date(2026, 11, 17)
    const quick = createInitialLeadState("quick")
    expect(quick.status).toBe("Quick - Pending KYC/OTP")

    // Identity + Present Address allows 19-year-old soft policy warning, blocks under-18
    quick.firstName = "Aarav"
    quick.lastName = "Verma"
    quick.dob = "2010-05-10"
    quick.presentAddress = {
      pincode: "304021",
      city: "Niwai",
      district: "Tonk",
      state: "Rajasthan",
      line1: "Plot 9, Station Road",
      line2: "",
    }
    expect(isStepValid("quick_identity_address", quick, ref)).toBe(false)

    quick.dob = "2007-05-10" // 19 yrs -> outside 21-65 policy but >=18: Quick warns without blocking
    expect(isStepValid("quick_identity_address", quick, ref)).toBe(true)

    // Quick phone needs consent plus a verified number or a pending link
    quick.phone = "9876543210"
    quick.verifyStatus = "sent"
    expect(getStepErrors("phone", quick, ref).consentEnquiry).toBeDefined()
    quick.consents = { enquiry: CONSENT }
    expect(isStepValid("phone", quick, ref)).toBe(false)
    quick.verifyMode = "consent_link"
    expect(isStepValid("phone", quick, ref)).toBe(true)

    // CRM Hot auto/optional follow-up date vs Warm/Cold required follow-up date
    quick.leadType = "Warm"
    quick.sourceOfLead = "DSA"
    expect(isStepValid("crm", quick, ref)).toBe(false)
    expect(getStepErrors("crm", quick, ref).followUpDate).toBeDefined()
    expect(getStepErrors("crm", quick, ref).partnerName).toBeDefined()

    quick.followUpDate = getLocalDateIso(2)
    quick.partnerName = "Rajasthan Realty Associates"
    expect(isStepValid("crm", quick, ref)).toBe(true)
  })
})

describe("Primary Lead (~5 min) validation & Quick -> Primary upgrade", () => {
  test("Primary DigiLocker locks identity/address while OCR enforces editable PAN, masked Aadhaar & 21-65 age", () => {
    expect(FLOWS.primary).toEqual([
      "phone",
      "loan",
      "kyc",
      "address",
      "photo",
      "crm",
      "review",
    ])

    const ref = new Date(2026, 11, 17)
    const primary = createInitialLeadState("primary")
    expect(primary.status).toBe("Primary - Ready for Application")

    // No KYC before consent, then a path is required
    expect(getStepErrors("kyc", primary, ref).consentKyc).toBeDefined()
    primary.consents = { kyc: CONSENT }
    expect(getStepErrors("kyc", primary, ref).kycPath).toBeDefined()

    // DigiLocker Path A requires verified fetch
    primary.kycPath = "digilocker"
    expect(isStepValid("kyc", primary, ref)).toBe(false)
    primary.kycStatus = "verified"
    primary.firstName = DIGILOCKER_SAMPLE.firstName
    primary.middleName = DIGILOCKER_SAMPLE.middleName
    primary.lastName = DIGILOCKER_SAMPLE.lastName
    primary.dob = DIGILOCKER_SAMPLE.dob
    primary.panNumber = DIGILOCKER_SAMPLE.panNumber
    primary.maskedAadhaar = DIGILOCKER_SAMPLE.maskedAadhaar
    primary.permanentAddress = { ...DIGILOCKER_SAMPLE.permanentAddress }
    expect(isStepValid("kyc", primary, ref)).toBe(true)

    // OCR Path B keeps fields editable and validates edits strictly
    const ocrLead = createInitialLeadState("primary")
    ocrLead.consents = { kyc: CONSENT }
    ocrLead.gender = OCR_SAMPLE.gender
    ocrLead.kycPath = "ocr"
    ocrLead.ocrAadhaarUploaded = true
    ocrLead.ocrPanUploaded = true
    ocrLead.firstName = OCR_SAMPLE.firstName
    ocrLead.lastName = OCR_SAMPLE.lastName
    ocrLead.dob = "2007-05-10" // 19 yrs -> hard error in Primary KYC
    ocrLead.panNumber = "INVALID"
    ocrLead.maskedAadhaar = OCR_SAMPLE.maskedAadhaar

    const ocrErrors = getStepErrors("kyc", ocrLead, ref)
    expect(ocrErrors.dob).toContain("21–65")
    expect(ocrErrors.panNumber).toBeDefined()
    expect(isStepValid("kyc", ocrLead, ref)).toBe(false)

    ocrLead.dob = OCR_SAMPLE.dob
    ocrLead.panNumber = OCR_SAMPLE.panNumber
    expect(isStepValid("kyc", ocrLead, ref)).toBe(true)

    // Aadhaar is optional, and Form 97 stands in for PAN
    ocrLead.idType = "Voter ID"
    ocrLead.maskedAadhaar = ""
    expect(getStepErrors("kyc", ocrLead, ref).idNumber).toBeDefined()
    ocrLead.idNumber = "ABC1234567"
    ocrLead.panNumber = ""
    ocrLead.ocrPanUploaded = false
    expect(isStepValid("kyc", ocrLead, ref)).toBe(false)
    ocrLead.noPan = true
    expect(isStepValid("kyc", ocrLead, ref)).toBe(true)
  })

  test("Primary enforces Dual Address, strict Phone Verified, and Live Photo capture", () => {
    const ref = new Date(2026, 11, 17)
    const primary = createInitialLeadState("primary")

    primary.permanentAddress = { ...DIGILOCKER_SAMPLE.permanentAddress }
    primary.presentSameAsPermanent = true
    expect(isStepValid("address", primary, ref)).toBe(true)

    primary.presentSameAsPermanent = false
    expect(isStepValid("address", primary, ref)).toBe(false)
    primary.presentAddress = {
      pincode: "302020",
      city: "Jaipur",
      district: "Jaipur",
      state: "Rajasthan",
      line1: "Flat 204, Mansarovar Sector 5",
      line2: "",
    }
    expect(getStepErrors("address", primary, ref).presDeclared).toBeDefined()
    primary.presentAddressDeclared = true
    expect(isStepValid("address", primary, ref)).toBe(true)

    // Phone strict verification: a pending link is not enough for a primary lead
    primary.consents = { enquiry: CONSENT }
    primary.phone = "9876543210"
    primary.verifyMode = "consent_link"
    primary.verifyStatus = "sent"
    expect(isStepValid("phone", primary, ref)).toBe(false)
    primary.verifyStatus = "verified"
    expect(isStepValid("phone", primary, ref)).toBe(true)

    // Live photo
    expect(isStepValid("photo", primary, ref)).toBe(false)
    primary.photoCaptured = true
    primary.livelinessVerified = true
    primary.photoLat = 26.3782
    primary.photoLng = 75.928
    expect(getStepErrors("photo", primary, ref).consentPhoto).toBeDefined()
    primary.consents = { photo_location: CONSENT }
    expect(isStepValid("photo", primary, ref)).toBe(true)
  })

  test("upgradeQuickLeadToPrimary preserves Loan, Identity, Present Address, Phone, and CRM and opens at the first gap", () => {
    const quick = createInitialLeadState("quick")
    quick.leadId = "LD-512094"
    quick.done = true
    quick.loanProduct = "Home Loan (Purchase)"
    quick.loanCategory = "Affordable Purchase"
    quick.loanPurpose = "Ready House Purchase"
    quick.amount = 1200000
    quick.amountInput = "1200000"
    quick.firstName = "Ramesh"
    quick.lastName = "Sharma"
    quick.dob = "1989-07-14"
    quick.presentAddress = {
      pincode: "304021",
      city: "Niwai",
      district: "Tonk",
      state: "Rajasthan",
      line1: "Plot 14, Ward 8",
      line2: "Station Road",
    }
    quick.phone = "9876543210"
    quick.verifyStatus = "idle"
    quick.leadType = "Hot"
    quick.followUpDate = getLocalDateIso(0)
    quick.sourceOfLead = "RO (Direct)"

    const upgraded = upgradeQuickLeadToPrimary(quick)
    expect(upgraded.leadMode).toBe("primary")
    expect(upgraded.status).toBe("Primary - Ready for Application")
    expect(upgraded.upgradedFromLeadId).toBe("LD-512094")
    // Unverified phone comes first, then KYC once that is settled
    expect(FLOWS.primary[firstOpenStepIndex(FLOWS.primary, upgraded)]).toBe("phone")
    const verified = {
      ...upgraded,
      verifyStatus: "verified" as const,
      consents: { enquiry: CONSENT },
    }
    expect(FLOWS.primary[firstOpenStepIndex(FLOWS.primary, verified)]).toBe("kyc")
    expect(upgraded.done).toBe(false)
    expect(upgraded.loanProduct).toBe("Home Loan (Purchase)")
    expect(upgraded.amount).toBe(1200000)
    expect(upgraded.firstName).toBe("Ramesh")
    expect(upgraded.presentAddress.line1).toBe("Plot 14, Ward 8")
    expect(upgraded.presentSameAsPermanent).toBe(false)
    expect(upgraded.sourceOfLead).toBe("RO (Direct)")
  })
})

describe("Browser storage", () => {
  test("drops ID numbers, scans, photo and OTP but keeps the lead details", () => {
    const stored = redactForStorage({
      ...createInitialLeadState("primary"),
      firstName: "Ramesh",
      panNumber: "BFPPS4821K",
      maskedAadhaar: "XXXX XXXX 4821",
      idNumber: "ABC1234567",
      otpCode: "123456",
      photoDataUrl: "data:image/jpeg;base64,AAA",
      photoLat: 26.3782,
      ocrPanPreviewUrl: "data:image/svg+xml,pan",
      consents: { enquiry: CONSENT },
    })
    const json = JSON.stringify(stored)
    for (const secret of ["BFPPS4821K", "4821", "ABC1234567", "123456", "base64", "26.3782", "svg"]) {
      expect(json).not.toContain(secret)
    }
    expect(stored.firstName).toBe("Ramesh")
    expect(stored.consents.enquiry).toBeDefined()
  })
})
