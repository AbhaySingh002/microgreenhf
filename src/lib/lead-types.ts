/** Shared Stage 1 Lead Creation domain types for Quick Lead (~1 min) and Primary Lead (~5 min). */

export type LeadMode = "quick" | "primary"

export type LeadStatus =
  | "Quick - Pending KYC/OTP"
  | "Primary - Ready for Application"

export type StepId =
  | "loan"
  | "quick_identity_address"
  | "kyc"
  | "address"
  | "phone"
  | "photo"
  | "crm"
  | "review"

export type CustomerType = "Individual" | "Non-Individual"

export type KycPath = "none" | "digilocker" | "ocr"

export type KycStatus = "idle" | "fetching" | "verified" | "failed"

export type VerifyMode = "otp" | "consent_link"

export type VerifyStatus =
  | "idle"
  | "sending"
  | "sent"
  | "verified"
  | "expired"
  | "failed"

export type LeadTemperature = "Hot" | "Warm" | "Cold"

export type ConsentLanguage = "en" | "hi" | "mr"

export type ConsentPurpose =
  | "enquiry"
  | "credit_report"
  | "kyc"
  | "photo_location"

export interface ConsentRecord {
  acceptedAt: string
  language: ConsentLanguage
  noticeVersion: string
}

export interface AddressBlock {
  pincode: string
  city: string
  district: string
  state: string
  line1: string
  line2: string
}

export interface DedupeMatch {
  leadId: string
  customerName: string
  product: string
  stage: string
  createdAt: string
  branchName: string
}

export interface LeadState {
  // Meta & Mode
  leadMode: LeadMode | null
  status: LeadStatus
  upgradedFromLeadId: string
  stepIndex: number
  done: boolean
  leadId: string

  // Block 1 — Loan & Entity
  loanProduct: string
  loanCategory: string
  amountInput: string
  amount: number
  loanPurpose: string
  customerType: CustomerType
  entityName: string

  // Block 2 — Identity & KYC
  firstName: string
  middleName: string
  lastName: string
  gender: string
  dob: string
  panNumber: string
  maskedAadhaar: string
  idType: string
  idNumber: string
  noPan: boolean
  kycPath: KycPath
  kycStatus: KycStatus
  kycPhotoUrl: string
  ocrAadhaarUploaded: boolean
  ocrPanUploaded: boolean
  ocrAadhaarPreviewUrl: string
  ocrPanPreviewUrl: string

  // Block 3 — Address
  permanentAddress: AddressBlock
  presentSameAsPermanent: boolean
  presentAddress: AddressBlock
  presentAddressDeclared: boolean

  // Block 4 — Phone & Dedupe
  phone: string
  dedupeMatch: DedupeMatch | null
  verifyMode: VerifyMode
  verifyStatus: VerifyStatus
  otpCode: string
  consentCapturedAt: string
  consentLanguage: ConsentLanguage
  consents: Partial<Record<ConsentPurpose, ConsentRecord>>

  // Block 5 — Live Photo (Primary only)
  photoCaptured: boolean
  photoDataUrl: string | null
  photoLat: number | null
  photoLng: number | null
  photoCapturedAt: string
  livelinessVerified: boolean

  // Block 6 — CRM, Branch & Source
  leadType: LeadTemperature | ""
  followUpDate: string
  branchCode: string
  branchName: string
  branchAutoMapped: boolean
  sourceOfLead: string
  partnerName: string
  distanceKm: number | null

  // Review
  detailsConfirmed: boolean
}

export interface LeadValidationErrors {
  // Block 1
  loanProduct?: string
  loanCategory?: string
  amount?: string
  loanPurpose?: string
  customerType?: string
  entityName?: string
  // Block 2
  firstName?: string
  lastName?: string
  gender?: string
  dob?: string
  kycPath?: string
  kycStatus?: string
  panNumber?: string
  maskedAadhaar?: string
  idNumber?: string
  ocrDocuments?: string
  // Block 3
  permPincode?: string
  permLine1?: string
  presPincode?: string
  presLine1?: string
  presDeclared?: string
  // Block 4
  phone?: string
  phoneVerify?: string
  consentEnquiry?: string
  consentKyc?: string
  consentPhoto?: string
  detailsConfirmed?: string
  // Block 5
  photo?: string
  // Block 6
  leadType?: string
  followUpDate?: string
  branch?: string
  sourceOfLead?: string
  partnerName?: string
}

export interface PincodeRecord {
  pincode: string
  city: string
  district: string
  state: string
  lat: number
  lng: number
}

export interface BranchRecord {
  code: string
  name: string
  city: string
  lat: number
  lng: number
}
