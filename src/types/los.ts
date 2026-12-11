export type Locale = "en" | "hi" | "mr";

export type LosStageId =
  | "enquiry"
  | "eligibility_check"
  | "dde"
  | "review"
  | "pd"
  | "recommendation"
  | "sanction"
  | "post_sanction"
  | "disbursement_maker"
  | "disbursement_checker"
  | "disbursed";

export type LeadTemperature = "hot" | "warm" | "cold";

export type KycMode = "DIGILOCKER" | "MANUAL";

export type RegClass = "HOUSING_INDIVIDUAL" | "NON_HOUSING";

export type LeadTypeHistoryEntry = {
  id: string;
  from?: LeadTemperature;
  to: LeadTemperature;
  changedBy: string;
  changedAt: string;
  note?: string;
};

export type LiveCapturePhoto = {
  slot: "customer_selfie";
  imageDataUrl: string;
  livenessScore?: number;
  lat: number;
  lng: number;
  accuracyMeters: number;
  capturedAt: string;
  deviceId: string;
  mockLocationSuspected: boolean;
  cameraFacing: "user" | "environment";
};

export type DigiLockerDocType =
  | "aadhaar"
  | "pan"
  | "udyam"
  | "driving_license"
  | "vehicle_rc"
  | "ration_card";

export type ConsentLinkChannel = "whatsapp" | "sms" | "copy";

export type ConsentSessionStatus =
  | "not_sent"
  | "sent"
  | "opened"
  | "otp_verified"
  | "digilocker_completed"
  | "expired"
  | "revoked";

export type DpdpConsentReceipt = {
  consentId: string;
  timestamp: string;
  provider: "signzy_digilocker" | "backup_tsp";
  mode: "in_person_digilocker" | "remote_consent_link";
  locale: Locale;
  purposes: string[];
  ipOrDevice: string;
  revocable: boolean;
};

export type ConsentLinkSession = {
  token: string;
  leadId: string;
  applicationId?: string;
  channel: ConsentLinkChannel;
  shortUrl: string;
  status: ConsentSessionStatus;
  sentAt: string;
  expiresAt: string;
  otpSentAt?: string;
  otpVerifiedAt?: string;
  completedAt?: string;
  resendCount: number;
  webhookEventId?: string;
};

export type DigiLockerIssuedDoc = {
  docType: DigiLockerDocType;
  title: string;
  issuer: string;
  docNumberMasked: string;
  issuedOn: string;
  verified: boolean;
  pulledAt: string;
  source: "signzy_digilocker";
  requiredForLoan: boolean;
  mappedBucket?: DocumentBucket;
  sha256Prefix: string;
  fields: Record<string, string>;
};

export type LeadConsentState = {
  bureauPull: boolean;
  accountAggregator: boolean;
  ckycDigiLocker: boolean;
  geoLocation: boolean;
  consentLanguage: Locale;
  capturedAt?: string;
  preferredMode?: "in_person_digilocker" | "remote_consent_link";
  dpdpReceipt?: DpdpConsentReceipt;
};

export type LeadTask = {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
};

export type LeadActivity = {
  id: string;
  title: string;
  actor: string;
  timestamp: string;
};

export type DncConsentLog = {
  otpRef: string;
  acceptedAt: string;
  deviceOrIp: string;
  scrolledToBottom: boolean;
  dncOverride: boolean;
  enquiryProcessing: boolean;
  channel: "in_app_otp" | "sms_link";
};

export type LeadSpokeId =
  | "source_branch"
  | "verify_consent"
  | "identity"
  | "address_property"
  | "loan_coapp";

export type SpokeHealthStatus =
  | "not_started"
  | "in_progress"
  | "needs_review"
  | "done";

export type PropertyFinalizedStatus = "finalized" | "searching";

export type PincodeMeta = {
  city: string;
  state: string;
  serviceable: boolean;
  zone: "Urban" | "Semi-Urban" | "Rural";
};

export type ExistingObligationDraft = {
  id: string;
  lenderName: string;
  monthlyEmi: number;
  remainingMonths: number;
};

export type CoApplicantDraft = {
  id: string;
  name: string;
  relation: "Spouse" | "Mother" | "Father" | "Son" | "Daughter" | "Partner";
  isFemaleOwner: boolean;
  monthlyIncome: number;
  pan?: string;
};

export type OcrPrefillSnapshot = {
  docType: "pan" | "aadhaar" | "shop_board";
  fullName: string;
  firstName: string;
  middleName: string;
  lastName: string;
  panNumber?: string;
  aadhaarMasked?: string;
  address?: string;
  pincode?: string;
  capturedAt: string;
};

export type StaffRole = "bm" | "sales_officer";

export type LeadEntryPath = "bm_quick" | "so_20sec" | "so_full";

export type LeadFlowStepId =
  | "s1_customer_mobile"
  | "s2_product_lead_type"
  | "s3_sourcing"
  | "bm_assign"
  | "f1_branch_sourcing"
  | "f2_product_lead_type"
  | "f3_mobile_consent_kyc"
  | "f4_customer_details"
  | "f5_live_capture"
  | "f6_ownership"
  | "done";

export type BranchOfficer = {
  id: string;
  name: string;
  roleTitle: string;
  roleType: StaffRole | "credit";
  beat: string;
  activeCount: number;
  avatarInitials: string;
};

export type OfflineQueuedLeadItem = {
  queueId: string;
  queuedAt: string;
  leadPreviewNo: string;
  customerName: string;
  assignedName: string;
  payload: Record<string, unknown>;
};

export type LeadDraftState = {
  currentStep?: 1 | 2 | 3 | 4 | 5 | 6;
  flowPath?: LeadEntryPath;
  stepId?: LeadFlowStepId;
  customerNameSingle?: string;
  consentMode?: "desk_otp" | "remote_link";
  termsScrolled?: boolean;
  dncConsentChecked?: boolean;
  b2OtpVerified?: boolean;
  digiLockerStatus?: "idle" | "loading" | "pulled" | "failed_cancelled";
  dob?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  digiLockerPhotoUrl?: string;
  assignedOfficerId?: string;
  assignedInstruction?: string;
  handOffEnabled?: boolean;
  autoLeadPreview: string;
  sourcingChannelId: string;
  partnerId: string;
  branchId: string;
  /** Silent KYC path indicator — strictly decoupled from Lead Type. */
  kyc_mode: KycMode;
  verificationMode: "digilocker" | "manual";
  prefillSource: "none" | "ocr" | "digilocker";
  identityEditUnlocked: boolean;
  ocrPrefill: OcrPrefillSnapshot | null;
  digiLockerAadhaarMasked?: string;
  digiLockerCkycId?: string;
  digiLockerPan?: string;
  dncConsentLog: DncConsentLog | null;
  firstName: string;
  middleName: string;
  lastName: string;
  showMiddleName: boolean;
  phone: string;
  email: string;
  showEmail: boolean;
  panNumber: string;
  aadhaarLast4Manual?: string;
  /** Permanent address (as per Aadhaar in DigiLocker mode) */
  permanentSame: boolean;
  permanentAddress: string;
  permanentPincode: string;
  /** Present address (+ checkbox "Same as permanent address") */
  presentSameAsPermanent: boolean;
  presentAddress: string;
  presentPincode: string;
  currentAddress: string;
  currentPincode: string;
  propertyFinalized: PropertyFinalizedStatus;
  propertyType: string;
  propertyValueEstimate: number;
  ownsShopOrBusiness: boolean;
  shopOwnership: "Owned" | "Rented";
  productCategoryId: string;
  subCategoryId: string;
  endUse?: string;
  requestedAmount: number;
  /** Explicit manual Lead Type choice (Hot / Warm / Cold). Required before submit. */
  leadType?: LeadTemperature;
  nature?: LeadTemperature;
  liveCaptures?: {
    selfie?: LiveCapturePhoto;
  };
  followUpDate: string;
  remarks: string;
  showRemarks: boolean;
  coApplicants: CoApplicantDraft[];
  obligations: ExistingObligationDraft[];
  lastSavedAt?: string;
};

export type Lead = {
  id: string;
  leadNo: string;
  customerName: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  customerType: "Individual" | "Non-Individual";
  phone: string;
  email?: string;
  phoneVerified: boolean;
  product: string;
  productCategory?: string;
  productSubCategory?: string;
  scheme: string;
  pincode: string;
  pincodeMeta?: PincodeMeta;
  address: string;
  permanentAddress?: string;
  permanentPincode?: string;
  propertyFinalized?: PropertyFinalizedStatus;
  propertyType?: string;
  propertyValueEstimate?: number;
  ownsShopOrBusiness?: boolean;
  existingEmisTotal?: number;
  existingObligations?: ExistingObligationDraft[];
  distanceKm: number;
  requestedAmount: number;
  productId?: string;
  purpose: string;
  endUse?: string;
  regClass?: RegClass;
  tenureMonths: number;
  sourcingChannel?: string;
  channelType: string;
  channelCode: string;
  channelPartnerId?: string;
  channelPartnerName?: string;
  leadType?: LeadTemperature;
  leadTypeHistory?: LeadTypeHistoryEntry[];
  nature: LeadTemperature;
  kyc_mode?: KycMode;
  intakeVerificationMode?: "digilocker" | "manual";
  gender?: "MALE" | "FEMALE" | "OTHER";
  digiLockerPhotoUrl?: string;
  liveCaptures?: {
    selfie?: LiveCapturePhoto;
  };
  dedupeStatus?: "clear" | "possible_match";
  followUpDate: string;
  remarks: string;
  createdAt: string;
  branch: string;
  branchId?: string;
  branchAddress?: string;
  branchGeo?: { lat: string; lng: string };
  spokeBranch: string;
  generatedBy: string;
  leadSource: string;
  consents: LeadConsentState;
  dncConsentLog?: DncConsentLog;
  consentSession?: ConsentLinkSession;
  assignedToOfficerId?: string;
  assignedToOfficerName?: string;
  assignedByBm?: boolean;
  assignedInstruction?: string;
  dob?: string;
  consentTextVersion?: string;
  tasks: LeadTask[];
  activities: LeadActivity[];
};

export type CoApplicant = {
  id: string;
  name: string;
  relation: "Spouse" | "Mother" | "Father" | "Son" | "Daughter" | "Partner";
  isFemaleOwner: boolean;
  monthlyIncome: number;
  kycCompleted: boolean;
  pan?: string;
  aadhaarMasked?: string;
};

export type KycState = {
  status: "not_initiated" | "in_progress" | "completed" | "verified";
  profilePhotoCaptured: boolean;
  livenessScore: number;
  faceMatchScore: number;
  digiLockerDone: boolean;
  aadhaarMasked?: string;
  ckycId?: string;
  riskCategory: "Low" | "Medium" | "High";
  panVerified: boolean;
  panNumber?: string;
  panFullName?: string;
  dob?: string;
  gender?: "MALE" | "FEMALE" | "OTHER";
  fatherSpouseName?: string;
  relationType?: "Father" | "Mother" | "Spouse";
  panDocUploaded: boolean;
  verifiedMode?: "api" | "manual";
  verifiedRemarks?: string;
  gpsCaptured?: boolean;
  digiLockerDocs?: DigiLockerIssuedDoc[];
  digiLockerProvider?: "signzy_digilocker" | "backup_tsp";
  udyamNumber?: string;
  drivingLicenseNumber?: string;
  vehicleRcNumber?: string;
  rationCardNumber?: string;
};

export type AddressRecord = {
  currentAddress: string;
  currentPincode: string;
  currentCity: string;
  currentState: string;
  permanentSameAsCurrent: boolean;
  permanentAddress: string;
  shopAddress: string;
  residenceYears: number;
  residenceOwned: boolean;
};

export type CreditBureauRecord = {
  id: string;
  customerName: string;
  bureauType: "CIBIL" | "CRIF" | "Experian";
  score: number;
  generatedAt: string;
  reportFile: string;
};

export type AaBankingSummary = {
  bankName: string;
  accountType: "Savings" | "Current";
  monthsAnalyzed: number;
  avgMonthlyCredit: number;
  avgMonthlyBalance: number;
  bounceCount: number;
  fetchedViaAa: boolean;
  lastSyncedAt?: string;
};

export type TradeCategory =
  | "Kirana / General Store"
  | "Tailor / Boutique"
  | "Salon / Parlour"
  | "Tea / Food Stall"
  | "Hardware / Electrical"
  | "Chemist / Medical"
  | "Mobile / Repair Shop"
  | "Vegetable / Dairy";

export type FiPhotoSlot = {
  id: "shop_exterior" | "shop_stock" | "residence" | "property_site";
  captured: boolean;
  geoTag?: string;
  capturedAt?: string;
};

export type ShopCashFlow = {
  shopName: string;
  tradeCategory: TradeCategory;
  shopOwnership: "Owned" | "Rented";
  vintageYears: number;
  operatingDaysPerMonth: number;
  dailyCashSales: number;
  dailyUpiSales: number;
  tradeMarginPct: number;
  estimatedStockValue: number;
  wholesalerName: string;
  khataVerified: boolean;
  neighborChecksDone: number;
  fiPhotos: FiPhotoSlot[];
};

export type HouseholdFoir = {
  livingExpensesMonthly: number;
  existingEmisMonthly: number;
  maxAllowedFoirPct: number;
};

export type CollateralDetails = {
  propertyType:
    | "Self-Construction"
    | "Resale Purchase"
    | "Plot + Construction"
    | "Home Extension / Improvement"
    | "Shop-cum-Residence";
  ownershipDocType:
    | "Registered Sale Deed"
    | "Patta / Gram Panchayat NOC"
    | "Allotment Letter"
    | "Mother Deed Chain";
  estimatedMarketValue: number;
  distressValue: number;
  roadWidthFt: number;
  legalStatus: "Pending" | "In Progress" | "Cleared";
  legalAdvocate: string;
  technicalStatus: "Pending" | "In Progress" | "Cleared";
  technicalEngineer: string;
  cersaiClear: boolean;
  geoLat: string;
  geoLng: string;
};

export type DocumentBucket =
  | "kyc"
  | "continuity"
  | "surrogate_income"
  | "property"
  | "loan_compliance";

export type DocumentItem = {
  id: string;
  bucket: DocumentBucket;
  name: string;
  required: boolean;
  isSurrogate?: boolean;
  status: "pending" | "uploaded" | "verified";
  fileName?: string;
  geoTagged?: boolean;
  source?: "manual_upload" | "digilocker";
  issuerLabel?: string;
};

export type LoginFeeState = {
  amount: number;
  collected: boolean;
  mode?: "UPI QR" | "Payment Link" | "Cash" | "Cheque";
  referenceNo?: string;
  collectedAt?: string;
};

export type DeviationItem = {
  id: string;
  title: string;
  severity: "Low" | "Medium" | "High";
  approverRole: string;
  status: "Open" | "Mitigated" | "Approved";
  mitigant: string;
};

export type KfsDetails = {
  sanctionedAmount: number;
  tenureMonths: number;
  roiPct: number;
  benchmarkName: string;
  benchmarkPct: number;
  spreadPct: number;
  resetCycle: string;
  processingFee: number;
  legalTechFee: number;
  cersaiFee: number;
  aprPct: number;
  coolingOffDays: number;
  penalChargePctMonthly: number;
  docReleaseSlaDays: number;
  borrowerAcknowledged: boolean;
  acknowledgedAt?: string;
};

export type PostSanctionState = {
  eSignDone: boolean;
  eNachDone: boolean;
  mandateBank: string;
  modtDone: boolean;
  cersaiFiled: boolean;
  otcItems: { id: string; label: string; type: "OTC" | "PDD"; cleared: boolean }[];
};

export type DisbursementTranche = {
  id: string;
  stageName: string;
  percentage: number;
  amount: number;
  status: "locked" | "eligible" | "disbursed";
  stagePhotoCaptured: boolean;
  utrNumber?: string;
  disbursedAt?: string;
};

export type Application = {
  id: string;
  appNo: string;
  shortNo: string;
  leadId: string;
  applicantName: string;
  phone: string;
  branch: string;
  product: string;
  scheme: string;
  requestedAmount: number;
  tenureMonths: number;
  nature: LeadTemperature;
  stage: LosStageId;
  statusLabel: string;
  assignedTo: string;
  generatedBy: string;
  tatHours: number;
  updatedAgo: string;
  followUpDate: string;
  pmayEligible: boolean;
  kyc: KycState;
  addresses: AddressRecord;
  coApplicants: CoApplicant[];
  bureaus: CreditBureauRecord[];
  aaBanking: AaBankingSummary;
  shopCashFlow: ShopCashFlow;
  householdFoir: HouseholdFoir;
  collateral: CollateralDetails;
  documents: DocumentItem[];
  loginFee: LoginFeeState;
  deviations: DeviationItem[];
  kfs: KfsDetails;
  postSanction: PostSanctionState;
  disbursementTranches: DisbursementTranche[];
  todos: LeadTask[];
};

export type WorkspaceStepId = "person_kyc" | "shop_pd" | "house_docs" | "credit_fee";

export type PendingWorkItem = {
  id: string;
  labelKey: string;
  fallbackLabel: string;
  targetStep: WorkspaceStepId;
  targetSub?: string;
  blockingFor: "dde" | "review" | "sanction" | "post_sanction" | "disbursement";
};
