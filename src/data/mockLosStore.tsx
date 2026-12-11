"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { calculateEmi, getStageIndex } from "@/lib/formatters";
import {
  applyDigiLockerResultToApp,
  applyDigiLockerResultToLead,
  kycGateway,
} from "@/lib/kycGateway";
import { BRANCH_OFFICERS, maskAadhaarStrict } from "@/lib/leadCatalog";
import { STAGE_STATUS_LABELS, validateStageTransition } from "@/lib/stageMachine";
import type {
  AaBankingSummary,
  Application,
  BranchOfficer,
  CoApplicant,
  CoApplicantDraft,
  CollateralDetails,
  ConsentLinkChannel,
  ConsentLinkSession,
  CreditBureauRecord,
  DigiLockerIssuedDoc,
  DncConsentLog,
  DocumentItem,
  ExistingObligationDraft,
  KycMode,
  KycState,
  Lead,
  LeadTemperature,
  LeadTypeHistoryEntry,
  LiveCapturePhoto,
  Locale,
  LosStageId,
  OfflineQueuedLeadItem,
  PendingWorkItem,
  PincodeMeta,
  PropertyFinalizedStatus,
  RegClass,
  ShopCashFlow,
  StaffRole,
} from "@/types/los";

const OFFLINE_QUEUE_KEY = "mghf-offline-lead-queue-v1";

const STORE_STORAGE_KEY = "mghf-los-state-v1";
const SYNC_CHANNEL_NAME = "mghf-los-sync";

function createDefaultDocuments(completedPreset: boolean): DocumentItem[] {
  const status = completedPreset ? "verified" : "pending";
  return [
    {
      id: "doc-pan",
      bucket: "kyc",
      name: "PAN Card / Form 60",
      required: true,
      status,
      fileName: completedPreset ? "pan_verified_nsdl.pdf" : undefined,
    },
    {
      id: "doc-aadhaar",
      bucket: "kyc",
      name: "Aadhaar Card (DigiLocker XML)",
      required: true,
      status,
      fileName: completedPreset ? "aadhaar_digilocker.xml" : undefined,
    },
    {
      id: "doc-shop-act",
      bucket: "continuity",
      name: "Shop & Establishment (Gumasta) / Trade License",
      required: true,
      status,
      fileName: completedPreset ? "gumasta_license_jaipur.jpg" : undefined,
      geoTagged: completedPreset,
    },
    {
      id: "doc-elec",
      bucket: "continuity",
      name: "Shop & Home Electricity Bill (≤ 3 Months)",
      required: false,
      status: completedPreset ? "uploaded" : "pending",
      fileName: completedPreset ? "jvvnl_bill_nov2026.pdf" : undefined,
    },
    {
      id: "doc-upi-qr",
      bucket: "surrogate_income",
      name: "UPI Merchant Settlement (PhonePe / Paytm 6 Mo)",
      required: false,
      isSurrogate: true,
      status: completedPreset ? "verified" : "pending",
      fileName: completedPreset ? "phonepe_merchant_6m.pdf" : undefined,
    },
    {
      id: "doc-khata",
      bucket: "surrogate_income",
      name: "Wholesaler Purchase Bills / Khata Ledger",
      required: false,
      isSurrogate: true,
      status: completedPreset ? "uploaded" : "pending",
      fileName: completedPreset ? "wholesaler_ledger_photos.jpg" : undefined,
      geoTagged: completedPreset,
    },
    {
      id: "doc-bank",
      bucket: "surrogate_income",
      name: "6–12 Months Bank Statement (AA / PDF)",
      required: true,
      status,
      fileName: completedPreset ? "sbi_aa_statement_12m.json" : undefined,
    },
    {
      id: "doc-property",
      bucket: "property",
      name: "Registered Sale Deed / Patta / Title Chain",
      required: true,
      status,
      fileName: completedPreset ? "sale_deed_patta_chain.pdf" : undefined,
      geoTagged: completedPreset,
    },
    {
      id: "doc-tax",
      bucket: "property",
      name: "Approved Plan / Property Tax Receipt",
      required: false,
      status: completedPreset ? "uploaded" : "pending",
    },
    {
      id: "doc-kfs",
      bucket: "loan_compliance",
      name: "Signed Key Facts Statement (KFS) & Login Receipt",
      required: false,
      status: completedPreset ? "verified" : "pending",
    },
  ];
}

const INITIAL_LEADS: Lead[] = [
  {
    id: "lead-55500101288",
    leadNo: "55500101288",
    customerName: "Divy Sharma",
    customerType: "Individual",
    phone: "8815672155",
    phoneVerified: true,
    product: "Loan Against Property",
    scheme: "MSME",
    pincode: "302021",
    address: "Heera Nagar, Ajmer Road, Jaipur",
    distanceKm: 1.58,
    requestedAmount: 600_000,
    purpose: "Purchase of Machinery",
    tenureMonths: 36,
    channelType: "RO",
    channelCode: "1001",
    nature: "cold",
    followUpDate: "2026-12-09",
    remarks: "Shopkeeper expanding packaging unit",
    createdAt: "02-Dec-2026 3:23 PM",
    branch: "Jaipur HO - (555)",
    spokeBranch: "-",
    generatedBy: "Sales Officer - 1001",
    leadSource: "MGHF Mobile App",
    consents: {
      bureauPull: true,
      accountAggregator: false,
      ckycDigiLocker: true,
      geoLocation: true,
      consentLanguage: "en",
      capturedAt: "02-Dec-2026 3:24 PM",
    },
    tasks: [
      {
        id: "t-1",
        title: "Collect shop electricity bill & UPI settlement print",
        dueDate: "09-Dec-2026",
        completed: false,
      },
    ],
    activities: [
      {
        id: "act-1",
        title: "Lead created & OTP verified",
        actor: "Sales Officer (1001)",
        timestamp: "02-Dec-2026 3:23 PM",
      },
    ],
  },
  {
    id: "lead-55500101305",
    leadNo: "55500101305",
    customerName: "Ramesh Kirana & General Store",
    customerType: "Individual",
    phone: "9829044112",
    phoneVerified: true,
    product: "Self-Construction",
    scheme: "Micro Housing (EWS/LIG)",
    pincode: "302019",
    address: "Shop 14, Shyam Nagar Sabzi Mandi Road, Jaipur",
    distanceKm: 3.12,
    requestedAmount: 1_250_000,
    purpose: "Self-Construction (Ground + 1 Room)",
    tenureMonths: 180,
    channelType: "RO",
    channelCode: "1001",
    nature: "hot",
    followUpDate: "2026-12-10",
    remarks: "Wife Sunita Devi joining as female co-owner (PMAY-U 2.0 eligible)",
    createdAt: "01-Dec-2026 11:15 AM",
    branch: "Jaipur HO - (555)",
    spokeBranch: "Sodala Spoke",
    generatedBy: "Sales Officer - 1001",
    leadSource: "Market Beat Visit",
    consents: {
      bureauPull: true,
      accountAggregator: true,
      ckycDigiLocker: true,
      geoLocation: true,
      consentLanguage: "hi",
      capturedAt: "01-Dec-2026 11:18 AM",
    },
    tasks: [],
    activities: [
      {
        id: "act-2",
        title: "Shop PD & Geo-tagged FI photos completed",
        actor: "Sales Officer (1001)",
        timestamp: "02-Dec-2026 1:10 PM",
      },
    ],
  },
];

const INITIAL_APPLICATIONS: Application[] = [
  {
    id: "555000100816",
    appNo: "555000100816",
    shortNo: "101306",
    leadId: "lead-55500101288",
    applicantName: "Divy Sharma",
    phone: "8815672155",
    branch: "Jaipur HO - (555)",
    product: "Loan Against Property (LAP02)",
    scheme: "MSME (S02)",
    requestedAmount: 600_000,
    tenureMonths: 36,
    nature: "cold",
    stage: "eligibility_check",
    statusLabel: "New",
    assignedTo: "Sales Officer (1001)",
    generatedBy: "Sales Officer - (1001)",
    tatHours: 2,
    updatedAgo: "Just now",
    followUpDate: "09 Dec 2026",
    pmayEligible: false,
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
      currentAddress: "Plot 12, Heera Nagar, Ajmer Road",
      currentPincode: "302021",
      currentCity: "Jaipur",
      currentState: "Rajasthan",
      permanentSameAsCurrent: true,
      permanentAddress: "Plot 12, Heera Nagar, Ajmer Road, Jaipur 302021",
      shopAddress: "",
      residenceYears: 5,
      residenceOwned: true,
    },
    coApplicants: [],
    bureaus: [],
    aaBanking: {
      bankName: "State Bank of India",
      accountType: "Savings",
      monthsAnalyzed: 0,
      avgMonthlyCredit: 0,
      avgMonthlyBalance: 0,
      bounceCount: 0,
      fetchedViaAa: false,
    },
    shopCashFlow: {
      shopName: "Sharma Packaging & Supplies",
      tradeCategory: "Hardware / Electrical",
      shopOwnership: "Rented",
      vintageYears: 4,
      operatingDaysPerMonth: 26,
      dailyCashSales: 2500,
      dailyUpiSales: 3200,
      tradeMarginPct: 18,
      estimatedStockValue: 320_000,
      wholesalerName: "Mahaveer Traders Jaipur",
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
      livingExpensesMonthly: 11_000,
      existingEmisMonthly: 2_500,
      maxAllowedFoirPct: 50,
    },
    collateral: {
      propertyType: "Shop-cum-Residence",
      ownershipDocType: "Registered Sale Deed",
      estimatedMarketValue: 1_100_000,
      distressValue: 880_000,
      roadWidthFt: 20,
      legalStatus: "Pending",
      legalAdvocate: "Adv. R.K. Joshi (Panel)",
      technicalStatus: "Pending",
      technicalEngineer: "Er. Amitabh Verma",
      cersaiClear: true,
      geoLat: "26.8891° N",
      geoLng: "75.7412° E",
    },
    documents: createDefaultDocuments(false),
    loginFee: {
      amount: 1180,
      collected: false,
    },
    deviations: [],
    kfs: {
      sanctionedAmount: 600_000,
      tenureMonths: 36,
      roiPct: 14.5,
      benchmarkName: "MGHF-PLR",
      benchmarkPct: 10.25,
      spreadPct: 4.25,
      resetCycle: "Quarterly",
      processingFee: 9000,
      legalTechFee: 3500,
      cersaiFee: 118,
      aprPct: 16.12,
      coolingOffDays: 3,
      penalChargePctMonthly: 2.0,
      docReleaseSlaDays: 30,
      borrowerAcknowledged: false,
    },
    postSanction: {
      eSignDone: false,
      eNachDone: false,
      mandateBank: "State Bank of India ···4912",
      modtDone: false,
      cersaiFiled: false,
      otcItems: [
        { id: "otc-1", label: "Original Sale Deed (OTC)", type: "OTC", cleared: false },
        { id: "otc-2", label: "2 Security PDCs", type: "PDD", cleared: false },
      ],
    },
    disbursementTranches: [
      {
        id: "tr-1",
        stageName: "Initial Login & Title Release",
        percentage: 100,
        amount: 600_000,
        status: "eligible",
        stagePhotoCaptured: false,
      },
    ],
    todos: [],
  },
  {
    id: "555000100824",
    appNo: "555000100824",
    shortNo: "101319",
    leadId: "lead-55500101305",
    applicantName: "Ramesh Kirana & General Store",
    phone: "9829044112",
    branch: "Jaipur HO - (555)",
    product: "Self-Construction (MH01)",
    scheme: "Micro Housing (EWS/LIG)",
    requestedAmount: 1_250_000,
    tenureMonths: 180,
    nature: "hot",
    stage: "sanction",
    statusLabel: "Sanction Ready",
    assignedTo: "Sales Officer (1001)",
    generatedBy: "Sales Officer - (1001)",
    tatHours: 18,
    updatedAgo: "2 hours ago",
    followUpDate: "10 Dec 2026",
    pmayEligible: true,
    kyc: {
      status: "verified",
      profilePhotoCaptured: true,
      livenessScore: 98.4,
      faceMatchScore: 96.84,
      digiLockerDone: true,
      aadhaarMasked: "XXXX XXXX 2101",
      ckycId: "30049182746120",
      riskCategory: "Low",
      panVerified: true,
      panNumber: "BXZPR4821K",
      panFullName: "Ramesh Chand Gupta",
      dob: "14-07-1986",
      gender: "MALE",
      fatherSpouseName: "Kanhaiya Lal Gupta",
      relationType: "Father",
      panDocUploaded: true,
      verifiedMode: "api",
      verifiedRemarks: "Verified at Kirana shop during market beat",
      gpsCaptured: true,
    },
    addresses: {
      currentAddress: "House 42, Barkat Nagar, Tonk Phatak",
      currentPincode: "302015",
      currentCity: "Jaipur",
      currentState: "Rajasthan",
      permanentSameAsCurrent: true,
      permanentAddress: "House 42, Barkat Nagar, Tonk Phatak, Jaipur 302015",
      shopAddress: "Shop 14, Shyam Nagar Sabzi Mandi Road, Jaipur 302019",
      residenceYears: 11,
      residenceOwned: true,
    },
    coApplicants: [
      {
        id: "co-1",
        name: "Sunita Devi",
        relation: "Spouse",
        isFemaleOwner: true,
        monthlyIncome: 14_000,
        kycCompleted: true,
        pan: "DTLPS9182M",
        aadhaarMasked: "XXXX XXXX 8834",
      },
    ],
    bureaus: [
      {
        id: "bur-1",
        customerName: "Ramesh Chand Gupta (Applicant)",
        bureauType: "CIBIL",
        score: 764,
        generatedAt: "01-Dec-2026 11:30 AM",
        reportFile: "cibil_ramesh_764.pdf",
      },
    ],
    aaBanking: {
      bankName: "Bank of Baroda",
      accountType: "Current",
      monthsAnalyzed: 12,
      avgMonthlyCredit: 192_000,
      avgMonthlyBalance: 48_500,
      bounceCount: 0,
      fetchedViaAa: true,
      lastSyncedAt: "01-Dec-2026 11:35 AM",
    },
    shopCashFlow: {
      shopName: "Ramesh Kirana & General Store",
      tradeCategory: "Kirana / General Store",
      shopOwnership: "Rented",
      vintageYears: 8,
      operatingDaysPerMonth: 28,
      dailyCashSales: 4200,
      dailyUpiSales: 3800,
      tradeMarginPct: 14,
      estimatedStockValue: 480_000,
      wholesalerName: "Agrawal FMCG Distributors",
      khataVerified: true,
      neighborChecksDone: 2,
      fiPhotos: [
        { id: "shop_exterior", captured: true, geoTag: "26.892° N, 75.771° E", capturedAt: "01-Dec 12:05 PM" },
        { id: "shop_stock", captured: true, geoTag: "26.892° N, 75.771° E", capturedAt: "01-Dec 12:08 PM" },
        { id: "residence", captured: true, geoTag: "26.878° N, 75.792° E", capturedAt: "01-Dec 12:40 PM" },
        { id: "property_site", captured: true, geoTag: "26.878° N, 75.792° E", capturedAt: "01-Dec 12:44 PM" },
      ],
    },
    householdFoir: {
      livingExpensesMonthly: 14_000,
      existingEmisMonthly: 3_200,
      maxAllowedFoirPct: 50,
    },
    collateral: {
      propertyType: "Self-Construction",
      ownershipDocType: "Patta / Gram Panchayat NOC",
      estimatedMarketValue: 1_750_000,
      distressValue: 1_400_000,
      roadWidthFt: 25,
      legalStatus: "Cleared",
      legalAdvocate: "Adv. R.K. Joshi (Panel)",
      technicalStatus: "Cleared",
      technicalEngineer: "Er. Amitabh Verma",
      cersaiClear: true,
      geoLat: "26.8782° N",
      geoLng: "75.7921° E",
    },
    documents: createDefaultDocuments(true),
    loginFee: {
      amount: 1180,
      collected: true,
      mode: "UPI QR",
      referenceNo: "UPI63489120411",
      collectedAt: "01-Dec-2026 11:25 AM",
    },
    deviations: [
      {
        id: "dev-1",
        title: "Non-ITR Assessed Income (Surrogate UPI + Stock)",
        severity: "Low",
        approverRole: "Branch Credit Manager",
        status: "Approved",
        mitigant: "8-year vintage kirana shop + 12m zero-bounce AA banking",
      },
    ],
    kfs: {
      sanctionedAmount: 1_250_000,
      tenureMonths: 180,
      roiPct: 12.25,
      benchmarkName: "MGHF-REPO-LINK",
      benchmarkPct: 6.5,
      spreadPct: 5.75,
      resetCycle: "Quarterly",
      processingFee: 12_500,
      legalTechFee: 4_000,
      cersaiFee: 118,
      aprPct: 12.84,
      coolingOffDays: 3,
      penalChargePctMonthly: 2.0,
      docReleaseSlaDays: 30,
      borrowerAcknowledged: false,
    },
    postSanction: {
      eSignDone: false,
      eNachDone: false,
      mandateBank: "Bank of Baroda ···8210",
      modtDone: false,
      cersaiFiled: false,
      otcItems: [
        { id: "otc-r1", label: "Original Patta & Title Chain (OTC)", type: "OTC", cleared: false },
        { id: "otc-r2", label: "Site Affidavit & 3 Security Cheques", type: "PDD", cleared: true },
      ],
    },
    disbursementTranches: [
      {
        id: "tr-r1",
        stageName: "Tranche 1 · Plinth & Foundation (30%)",
        percentage: 30,
        amount: 375_000,
        status: "eligible",
        stagePhotoCaptured: false,
      },
      {
        id: "tr-r2",
        stageName: "Tranche 2 · Lintel & Brick Work (35%)",
        percentage: 35,
        amount: 437_500,
        status: "locked",
        stagePhotoCaptured: false,
      },
      {
        id: "tr-r3",
        stageName: "Tranche 3 · Roof Slab & Finishing (35%)",
        percentage: 35,
        amount: 437_500,
        status: "locked",
        stagePhotoCaptured: false,
      },
    ],
    todos: [
      {
        id: "tr-todo-1",
        title: "Explain RBI KFS in Hindi & capture borrower acceptance",
        dueDate: "10-Dec-2026",
        completed: false,
      },
    ],
  },
  {
    id: "555000100811",
    appNo: "555000100811",
    shortNo: "101299",
    leadId: "lead-55500101288",
    applicantName: "Test Company",
    phone: "9811122233",
    branch: "Jaipur HO - (555)",
    product: "Loan Against Property",
    scheme: "MSME",
    requestedAmount: 700_000,
    tenureMonths: 60,
    nature: "hot",
    stage: "eligibility_check",
    statusLabel: "New",
    assignedTo: "Sales Officer - (1001)",
    generatedBy: "Sales Officer - (1001)",
    tatHours: 24,
    updatedAgo: "1 day ago",
    followUpDate: "11 Dec 2026",
    pmayEligible: false,
    kyc: {
      status: "in_progress",
      profilePhotoCaptured: true,
      livenessScore: 95.1,
      faceMatchScore: 92.4,
      digiLockerDone: false,
      riskCategory: "Low",
      panVerified: true,
      panNumber: "AABCT1234K",
      panDocUploaded: true,
    },
    addresses: {
      currentAddress: "MI Road, Jaipur",
      currentPincode: "302001",
      currentCity: "Jaipur",
      currentState: "Rajasthan",
      permanentSameAsCurrent: true,
      permanentAddress: "MI Road, Jaipur 302001",
      shopAddress: "Shop 8, Johari Bazar, Jaipur 302003",
      residenceYears: 7,
      residenceOwned: true,
    },
    coApplicants: [],
    bureaus: [
      {
        id: "bur-tc",
        customerName: "Test Company",
        bureauType: "CIBIL",
        score: 742,
        generatedAt: "01-Dec-2026",
        reportFile: "cibil_tc.pdf",
      },
    ],
    aaBanking: {
      bankName: "HDFC Bank",
      accountType: "Current",
      monthsAnalyzed: 6,
      avgMonthlyCredit: 145_000,
      avgMonthlyBalance: 32_000,
      bounceCount: 0,
      fetchedViaAa: true,
    },
    shopCashFlow: {
      shopName: "Test Tailoring House",
      tradeCategory: "Tailor / Boutique",
      shopOwnership: "Owned",
      vintageYears: 6,
      operatingDaysPerMonth: 26,
      dailyCashSales: 1800,
      dailyUpiSales: 2400,
      tradeMarginPct: 28,
      estimatedStockValue: 185_000,
      wholesalerName: "Jaipur Textile Mart",
      khataVerified: true,
      neighborChecksDone: 2,
      fiPhotos: [
        { id: "shop_exterior", captured: true },
        { id: "shop_stock", captured: true },
        { id: "residence", captured: true },
        { id: "property_site", captured: true },
      ],
    },
    householdFoir: {
      livingExpensesMonthly: 10_000,
      existingEmisMonthly: 0,
      maxAllowedFoirPct: 50,
    },
    collateral: {
      propertyType: "Home Extension / Improvement",
      ownershipDocType: "Registered Sale Deed",
      estimatedMarketValue: 1_200_000,
      distressValue: 960_000,
      roadWidthFt: 20,
      legalStatus: "In Progress",
      legalAdvocate: "Adv. R.K. Joshi",
      technicalStatus: "Cleared",
      technicalEngineer: "Er. Amitabh Verma",
      cersaiClear: true,
      geoLat: "26.9154° N",
      geoLng: "75.8204° E",
    },
    documents: createDefaultDocuments(true),
    loginFee: { amount: 1180, collected: true, mode: "Payment Link", referenceNo: "PAY99124" },
    deviations: [],
    kfs: {
      sanctionedAmount: 700_000,
      tenureMonths: 60,
      roiPct: 13.75,
      benchmarkName: "MGHF-PLR",
      benchmarkPct: 10.25,
      spreadPct: 3.5,
      resetCycle: "Quarterly",
      processingFee: 7000,
      legalTechFee: 3500,
      cersaiFee: 118,
      aprPct: 14.8,
      coolingOffDays: 3,
      penalChargePctMonthly: 2.0,
      docReleaseSlaDays: 30,
      borrowerAcknowledged: false,
    },
    postSanction: {
      eSignDone: false,
      eNachDone: false,
      mandateBank: "HDFC Bank ···3310",
      modtDone: false,
      cersaiFiled: false,
      otcItems: [],
    },
    disbursementTranches: [
      {
        id: "tr-tc1",
        stageName: "Full Disbursal",
        percentage: 100,
        amount: 700_000,
        status: "eligible",
        stagePhotoCaptured: false,
      },
    ],
    todos: [],
  },
  {
    id: "APPL100793",
    appNo: "APPL100793",
    shortNo: "100793",
    leadId: "lead-55500101288",
    applicantName: "Kumar Agarwal",
    phone: "9828112244",
    branch: "Jaipur HO - (555)",
    product: "Home Extension",
    scheme: "Micro Housing (EWS/LIG)",
    requestedAmount: 450_000,
    tenureMonths: 84,
    nature: "warm",
    stage: "pd",
    statusLabel: "PD Pending",
    assignedTo: "Sales Officer - (1001)",
    generatedBy: "Sales Officer - (1001)",
    tatHours: 240,
    updatedAgo: "10 days ago",
    followUpDate: "12 Dec 2026",
    pmayEligible: true,
    kyc: {
      status: "verified",
      profilePhotoCaptured: true,
      livenessScore: 97.2,
      faceMatchScore: 95.8,
      digiLockerDone: true,
      aadhaarMasked: "XXXX XXXX 9910",
      ckycId: "30049182740091",
      riskCategory: "Low",
      panVerified: true,
      panNumber: "AFZPK7721Q",
      panFullName: "Kumar Agarwal",
      panDocUploaded: true,
      verifiedMode: "api",
    },
    addresses: {
      currentAddress: "Sanganer Market, Jaipur",
      currentPincode: "302029",
      currentCity: "Jaipur",
      currentState: "Rajasthan",
      permanentSameAsCurrent: true,
      permanentAddress: "Sanganer Market, Jaipur 302029",
      shopAddress: "Agarwal Tea & Snacks, Sanganer Gate",
      residenceYears: 9,
      residenceOwned: true,
    },
    coApplicants: [
      {
        id: "co-ka",
        name: "Kavita Agarwal",
        relation: "Spouse",
        isFemaleOwner: true,
        monthlyIncome: 8_000,
        kycCompleted: true,
      },
    ],
    bureaus: [
      {
        id: "bur-ka",
        customerName: "Kumar Agarwal",
        bureauType: "CRIF",
        score: 718,
        generatedAt: "22-Nov-2026",
        reportFile: "crif_kumar_718.pdf",
      },
    ],
    aaBanking: {
      bankName: "Punjab National Bank",
      accountType: "Savings",
      monthsAnalyzed: 6,
      avgMonthlyCredit: 78_000,
      avgMonthlyBalance: 19_500,
      bounceCount: 0,
      fetchedViaAa: true,
    },
    shopCashFlow: {
      shopName: "Agarwal Tea & Snacks",
      tradeCategory: "Tea / Food Stall",
      shopOwnership: "Rented",
      vintageYears: 5,
      operatingDaysPerMonth: 28,
      dailyCashSales: 2100,
      dailyUpiSales: 1650,
      tradeMarginPct: 26,
      estimatedStockValue: 65_000,
      wholesalerName: "Saras Dairy & Tea Depot",
      khataVerified: true,
      neighborChecksDone: 2,
      fiPhotos: [
        { id: "shop_exterior", captured: true },
        { id: "shop_stock", captured: true },
        { id: "residence", captured: true },
        { id: "property_site", captured: true },
      ],
    },
    householdFoir: {
      livingExpensesMonthly: 9_500,
      existingEmisMonthly: 1_800,
      maxAllowedFoirPct: 50,
    },
    collateral: {
      propertyType: "Home Extension / Improvement",
      ownershipDocType: "Patta / Gram Panchayat NOC",
      estimatedMarketValue: 780_000,
      distressValue: 620_000,
      roadWidthFt: 15,
      legalStatus: "Cleared",
      legalAdvocate: "Adv. S. Sharma",
      technicalStatus: "Cleared",
      technicalEngineer: "Er. Amitabh Verma",
      cersaiClear: true,
      geoLat: "26.8211° N",
      geoLng: "75.7980° E",
    },
    documents: createDefaultDocuments(true),
    loginFee: { amount: 1180, collected: true, mode: "Cash", referenceNo: "REC-4410" },
    deviations: [],
    kfs: {
      sanctionedAmount: 450_000,
      tenureMonths: 84,
      roiPct: 13.0,
      benchmarkName: "MGHF-REPO-LINK",
      benchmarkPct: 6.5,
      spreadPct: 6.5,
      resetCycle: "Quarterly",
      processingFee: 4500,
      legalTechFee: 3000,
      cersaiFee: 118,
      aprPct: 13.9,
      coolingOffDays: 3,
      penalChargePctMonthly: 2.0,
      docReleaseSlaDays: 30,
      borrowerAcknowledged: false,
    },
    postSanction: {
      eSignDone: false,
      eNachDone: false,
      mandateBank: "PNB ···7712",
      modtDone: false,
      cersaiFiled: false,
      otcItems: [],
    },
    disbursementTranches: [
      {
        id: "tr-ka1",
        stageName: "Extension Disbursal",
        percentage: 100,
        amount: 450_000,
        status: "eligible",
        stagePhotoCaptured: false,
      },
    ],
    todos: [],
  },
];

export type CreateLeadInput = {
  product: string;
  productCategory?: string;
  productSubCategory?: string;
  scheme: string;
  customerType: "Individual" | "Non-Individual";
  customerName: string;
  firstName?: string;
  middleName?: string;
  lastName?: string;
  phone: string;
  email?: string;
  panNumber?: string;
  pincode: string;
  pincodeMeta?: PincodeMeta;
  address: string;
  permanentAddress?: string;
  permanentPincode?: string;
  propertyFinalized?: PropertyFinalizedStatus;
  propertyType?: string;
  propertyValueEstimate?: number;
  ownsShopOrBusiness?: boolean;
  shopOwnership?: "Owned" | "Rented";
  coApplicants?: CoApplicantDraft[];
  existingObligations?: ExistingObligationDraft[];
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
  branchId?: string;
  branchName?: string;
  branchAddress?: string;
  branchGeo?: { lat: string; lng: string };
  leadType?: LeadTemperature;
  nature: LeadTemperature;
  kyc_mode?: KycMode;
  intakeVerificationMode?: "digilocker" | "manual";
  gender?: "MALE" | "FEMALE" | "OTHER";
  digiLockerPhotoUrl?: string;
  liveCaptures?: {
    selfie?: LiveCapturePhoto;
  };
  dedupeStatus?: "clear" | "possible_match";
  phoneVerified?: boolean;
  consentLanguage?: Locale;
  dncConsentLog?: DncConsentLog;
  digiLockerPrefill?: {
    aadhaarMasked: string;
    ckycId: string;
    panNumber?: string;
  };
  dob?: string;
  consentMode?: "desk_otp" | "remote_link";
  consentTextVersion?: string;
  assignedToOfficerId?: string;
  assignedToOfficerName?: string;
  assignedByBm?: boolean;
  assignedInstruction?: string;
  followUpDate: string;
  remarks: string;
};

export type CompleteDigiLockerPullInput = {
  leadId?: string;
  applicationId?: string;
  token?: string;
  mode: "in_person_digilocker" | "remote_consent_link";
  locale: Locale;
  pulledDocs: DigiLockerIssuedDoc[];
  ckycId: string;
  aadhaarMasked: string;
  faceMatchScore: number;
  webhookEventId: string;
  purposes?: string[];
};

type LosStoreContextValue = {
  leads: Lead[];
  applications: Application[];
  hydrated: boolean;
  isAuthenticated: boolean;
  activeRole: StaffRole;
  currentOfficer: BranchOfficer;
  isOffline: boolean;
  offlineQueue: OfflineQueuedLeadItem[];
  setAuthenticated: (val: boolean) => void;
  setActiveRole: (role: StaffRole) => void;
  setOfflineMode: (offline: boolean) => void;
  submitLeadOrQueue: (
    input: CreateLeadInput
  ) =>
    | { queued: false; lead: Lead; app: Application }
    | { queued: true; queueItem: OfflineQueuedLeadItem };
  flushOfflineQueue: () => number;
  getLeadById: (id: string) => Lead | undefined;
  getAppById: (id: string) => Application | undefined;
  createLeadAndDraftApp: (input: CreateLeadInput) => { lead: Lead; app: Application };
  verifyLeadPhone: (leadId: string) => void;
  updateLeadType: (leadId: string, nextType: LeadTemperature, note?: string) => void;
  updateLeadConsents: (leadId: string, consents: Lead["consents"]) => void;
  createOrRefreshConsentLink: (
    leadId: string,
    channel: ConsentLinkChannel
  ) => ConsentLinkSession | null;
  getConsentSessionContext: (
    token: string
  ) => { lead: Lead; app?: Application; session: ConsentLinkSession; expired: boolean } | null;
  markConsentSessionOpened: (token: string) => void;
  verifyConsentSessionOtp: (
    token: string,
    otp: string,
    consents: Lead["consents"]
  ) => { ok: boolean; reason?: "not_found" | "expired" | "length" | "mismatch" };
  revokeConsentSession: (leadId: string) => void;
  completeDigiLockerPull: (input: CompleteDigiLockerPullInput) => void;
  startApplication: (appId: string) => void;
  updateApplication: (appId: string, updater: (prev: Application) => Application) => void;
  updateKyc: (appId: string, updater: (prev: KycState) => KycState) => void;
  addBureauRecord: (appId: string, record: Omit<CreditBureauRecord, "id">) => void;
  syncAaBanking: (appId: string, summary: AaBankingSummary) => void;
  updateShopCashFlow: (appId: string, updater: (prev: ShopCashFlow) => ShopCashFlow) => void;
  updateCollateral: (appId: string, updater: (prev: CollateralDetails) => CollateralDetails) => void;
  addCoApplicant: (appId: string, coApp: Omit<CoApplicant, "id">) => void;
  collectLoginFee: (appId: string, mode: "UPI QR" | "Payment Link" | "Cash" | "Cheque") => void;
  advanceStage: (
    appId: string,
    nextStage: LosStageId,
    options?: { boardOverride?: boolean }
  ) => { ok: boolean; missingItems: PendingWorkItem[] };
  resetDemoState: () => void;
};

const LosStoreContext = createContext<LosStoreContextValue | null>(null);

export function LosStoreProvider({ children }: { children: React.ReactNode }) {
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [applications, setApplications] = useState<Application[]>(INITIAL_APPLICATIONS);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [activeRole, setActiveRole] = useState<StaffRole>("sales_officer");
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [offlineQueue, setOfflineQueue] = useState<OfflineQueuedLeadItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const lastSerializedRef = useRef<string>("");
  const leadsRef = useRef(leads);
  const appsRef = useRef(applications);
  leadsRef.current = leads;
  appsRef.current = applications;

  const currentOfficer =
    activeRole === "bm"
      ? BRANCH_OFFICERS.find((o) => o.roleType === "bm") ?? BRANCH_OFFICERS[3]
      : BRANCH_OFFICERS[0];

  const hydrateFromStorageRaw = useCallback((raw: string | null) => {
    if (!raw || raw === lastSerializedRef.current) return;
    try {
      const parsed = JSON.parse(raw) as {
        leads?: Lead[];
        applications?: Application[];
        isAuthenticated?: boolean;
        activeRole?: StaffRole;
      };
      lastSerializedRef.current = raw;
      if (Array.isArray(parsed.leads) && parsed.leads.length > 0) {
        setLeads(parsed.leads);
      }
      if (Array.isArray(parsed.applications) && parsed.applications.length > 0) {
        setApplications(parsed.applications);
      }
      if (typeof parsed.isAuthenticated === "boolean") {
        setIsAuthenticated(parsed.isAuthenticated);
      }
      if (parsed.activeRole === "bm" || parsed.activeRole === "sales_officer") {
        setActiveRole(parsed.activeRole);
      }
    } catch {
      // Fallback to current state
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORE_STORAGE_KEY);
      if (raw) {
        hydrateFromStorageRaw(raw);
      }
      const rawQueue = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (rawQueue) {
        const parsedQueue = JSON.parse(rawQueue) as OfflineQueuedLeadItem[];
        if (Array.isArray(parsedQueue)) setOfflineQueue(parsedQueue);
      }
      if (typeof navigator !== "undefined" && navigator.onLine === false) {
        setIsOffline(true);
      }
    } finally {
      setHydrated(true);
    }

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORE_STORAGE_KEY && event.newValue) {
        hydrateFromStorageRaw(event.newValue);
      }
    };
    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
      channel.onmessage = () => {
        const latest = window.localStorage.getItem(STORE_STORAGE_KEY);
        hydrateFromStorageRaw(latest);
      };
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("storage", handleStorage);
      channel?.close();
    };
  }, [hydrateFromStorageRaw]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const serialized = JSON.stringify({
        leads,
        applications,
        isAuthenticated,
        activeRole,
      });
      if (serialized === lastSerializedRef.current) return;
      lastSerializedRef.current = serialized;
      window.localStorage.setItem(STORE_STORAGE_KEY, serialized);
      if (typeof BroadcastChannel !== "undefined") {
        const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        ch.postMessage({ ts: Date.now() });
        ch.close();
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [leads, applications, isAuthenticated, activeRole, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(offlineQueue));
    } catch {
      // Ignore storage quota errors
    }
  }, [offlineQueue, hydrated]);

  const getLeadById = useCallback(
    (id: string) => leads.find((l) => l.id === id || l.leadNo === id),
    [leads]
  );

  const getAppById = useCallback(
    (id: string) => applications.find((a) => a.id === id || a.appNo === id || a.shortNo === id),
    [applications]
  );

  const createLeadAndDraftApp = useCallback((input: CreateLeadInput) => {
    const suffix = String(Math.floor(10000 + Math.random() * 89999));
    const leadNo = `55500${suffix}`;
    const appNo = `555000${suffix}`;
    const shortNo = `10${suffix.slice(0, 4)}`;
    const nowLabel = "11-Dec-2026 12:58 PM";
    const resolvedKycMode: KycMode =
      input.kyc_mode ??
      (input.intakeVerificationMode === "digilocker" ? "DIGILOCKER" : "MANUAL");
    const hasDigiPrefill =
      resolvedKycMode === "DIGILOCKER" || Boolean(input.digiLockerPrefill);
    const resolvedLeadType: LeadTemperature = input.leadType ?? input.nature;
    const initialHistoryEntry: LeadTypeHistoryEntry = {
      id: `lth-${Date.now()}`,
      from: undefined,
      to: resolvedLeadType,
      changedBy: `${currentOfficer.name} (${currentOfficer.id})`,
      changedAt: nowLabel,
      note: "Selected manually at lead creation",
    };
    const resolvedBranch = input.branchName || "Jaipur HO - (555)";
    const resolvedPermAddr = input.permanentAddress?.trim() || input.address.trim();
    const resolvedPermPin = input.permanentPincode?.trim() || input.pincode.trim();
    const totalExistingEmis = (input.existingObligations ?? []).reduce(
      (sum, item) => sum + (item.monthlyEmi || 0),
      0
    );

    const assignedId = input.assignedToOfficerId || currentOfficer.id;
    const assignedObj =
      BRANCH_OFFICERS.find((o) => o.id === assignedId) ?? currentOfficer;
    const assignedDisplay =
      input.assignedToOfficerName || `${assignedObj.name} (${assignedObj.id})`;
    const isBmAssign = Boolean(input.assignedByBm ?? (activeRole === "bm"));
    const remoteConsentLinkNeeded = input.consentMode === "remote_link";
    const autoSession = remoteConsentLinkNeeded
      ? kycGateway.createConsentSession({
          leadId: `lead-${leadNo}`,
          applicationId: appNo,
          channel: "sms",
        })
      : undefined;
    const maskedAadhaar = input.digiLockerPrefill?.aadhaarMasked
      ? maskAadhaarStrict(input.digiLockerPrefill.aadhaarMasked)
      : undefined;

    const newLead: Lead = {
      id: `lead-${leadNo}`,
      leadNo,
      customerName: input.customerName.trim(),
      firstName: input.firstName?.trim(),
      middleName: input.middleName?.trim(),
      lastName: input.lastName?.trim(),
      customerType: input.customerType,
      phone: input.phone.trim(),
      email: input.email?.trim() || undefined,
      phoneVerified: Boolean(
        !remoteConsentLinkNeeded &&
          (input.phoneVerified || input.dncConsentLog || hasDigiPrefill)
      ),
      product: input.product,
      productId: input.productId,
      productCategory: input.productCategory || input.product,
      productSubCategory: input.productSubCategory,
      scheme: input.scheme,
      pincode: input.pincode.trim(),
      pincodeMeta: input.pincodeMeta,
      address: input.address.trim(),
      permanentAddress: resolvedPermAddr,
      permanentPincode: resolvedPermPin,
      propertyFinalized: input.propertyFinalized,
      propertyType:
        input.propertyFinalized === "finalized" ? input.propertyType : undefined,
      propertyValueEstimate:
        input.propertyFinalized === "finalized" ? input.propertyValueEstimate : undefined,
      ownsShopOrBusiness: input.ownsShopOrBusiness,
      existingEmisTotal: totalExistingEmis,
      existingObligations: input.existingObligations,
      distanceKm: 2.1,
      requestedAmount: input.requestedAmount,
      purpose: input.purpose,
      endUse: input.endUse,
      regClass: input.regClass,
      tenureMonths: input.tenureMonths,
      sourcingChannel: input.sourcingChannel || input.channelType,
      channelType: input.channelType,
      channelCode: input.channelCode || "1001",
      channelPartnerId: input.channelPartnerId,
      channelPartnerName: input.channelPartnerName,
      leadType: resolvedLeadType,
      leadTypeHistory: [initialHistoryEntry],
      nature: resolvedLeadType,
      kyc_mode: resolvedKycMode,
      intakeVerificationMode: resolvedKycMode === "DIGILOCKER" ? "digilocker" : "manual",
      gender: input.gender,
      digiLockerPhotoUrl: input.digiLockerPhotoUrl,
      liveCaptures: input.liveCaptures,
      dedupeStatus: input.dedupeStatus,
      followUpDate: input.followUpDate || "2026-12-12",
      remarks: input.remarks.trim(),
      createdAt: nowLabel,
      branch: resolvedBranch,
      branchId: input.branchId,
      branchAddress: input.branchAddress,
      branchGeo: input.branchGeo,
      spokeBranch: "-",
      generatedBy: `${currentOfficer.roleTitle} (${currentOfficer.id})`,
      leadSource: input.sourcingChannel || "MGHF Mobile App",
      consents: {
        bureauPull: Boolean(input.dncConsentLog || hasDigiPrefill),
        accountAggregator: Boolean(input.dncConsentLog || hasDigiPrefill),
        ckycDigiLocker: Boolean(hasDigiPrefill),
        geoLocation: Boolean(input.branchGeo),
        consentLanguage: input.consentLanguage ?? "en",
        capturedAt: input.dncConsentLog ? input.dncConsentLog.acceptedAt : undefined,
        preferredMode: hasDigiPrefill
          ? "in_person_digilocker"
          : remoteConsentLinkNeeded
            ? "remote_consent_link"
            : undefined,
      },
      dncConsentLog: input.dncConsentLog,
      consentSession: autoSession,
      assignedToOfficerId: assignedObj.id,
      assignedToOfficerName: assignedDisplay,
      assignedByBm: isBmAssign,
      assignedInstruction: input.assignedInstruction?.trim() || undefined,
      dob: input.dob,
      consentTextVersion: input.consentTextVersion ?? "MGHF-DNC-DPDP-v2.1",
      tasks: isBmAssign
        ? [
            {
              id: `tsk-bm-${Date.now()}`,
              title:
                input.assignedInstruction?.trim() ||
                "Complete DigiLocker KYC, address & field visit",
              dueDate: input.followUpDate || "12 Dec 2026",
              completed: false,
            },
          ]
        : [],
      activities: [
        {
          id: `act-${Date.now()}`,
          title: isBmAssign
            ? `BM assigned lead (${input.nature.toUpperCase()}) to ${assignedDisplay}${
                remoteConsentLinkNeeded ? " · SMS consent link queued" : ""
              }`
            : hasDigiPrefill
              ? `Lead created (${input.nature.toUpperCase()}) with DigiLocker prefill (${assignedDisplay})`
              : `Lead created (${input.nature.toUpperCase()}) · Self-assigned to ${assignedDisplay}`,
          actor: currentOfficer.name,
          timestamp: nowLabel,
        },
      ],
    };

    const estEmi = calculateEmi(input.requestedAmount, 13.5, input.tenureMonths);
    const defaultDocs = createDefaultDocuments(false).map((doc) => {
      if (hasDigiPrefill && doc.id === "doc-aadhaar") {
        return {
          ...doc,
          status: "verified" as const,
          source: "digilocker" as const,
          issuerLabel: "UIDAI · DigiLocker",
          fileName: "aadhaar_digilocker_prefill.xml",
        };
      }
      if (hasDigiPrefill && input.digiLockerPrefill?.panNumber && doc.id === "doc-pan") {
        return {
          ...doc,
          status: "verified" as const,
          source: "digilocker" as const,
          issuerLabel: "ITD · DigiLocker",
          fileName: "pan_digilocker_record.pdf",
        };
      }
      return doc;
    });

    const newApp: Application = {
      id: appNo,
      appNo,
      shortNo,
      leadId: newLead.id,
      applicantName: input.customerName.trim(),
      phone: input.phone.trim(),
      branch: resolvedBranch,
      product: input.product,
      scheme: input.scheme,
      requestedAmount: input.requestedAmount,
      tenureMonths: input.tenureMonths,
      nature: resolvedLeadType,
      stage: "enquiry",
      statusLabel: "New",
      assignedTo: assignedDisplay,
      generatedBy: currentOfficer.name,
      tatHours: 0,
      updatedAgo: "Just now",
      followUpDate: input.followUpDate || "12 Dec 2026",
      pmayEligible: input.regClass === "HOUSING_INDIVIDUAL",
      kyc: {
        status:
          hasDigiPrefill &&
          Boolean(input.liveCaptures?.selfie) &&
          Boolean(input.digiLockerPrefill?.panNumber)
            ? "completed"
            : hasDigiPrefill || Boolean(input.liveCaptures?.selfie)
              ? "in_progress"
              : "not_initiated",
        profilePhotoCaptured: Boolean(input.liveCaptures?.selfie),
        livenessScore:
          input.liveCaptures?.selfie?.livenessScore ??
          (input.liveCaptures?.selfie ? 98.2 : 0),
        faceMatchScore: hasDigiPrefill ? 95 : 0,
        digiLockerDone: hasDigiPrefill,
        aadhaarMasked: maskedAadhaar,
        ckycId: input.digiLockerPrefill?.ckycId,
        dob: input.dob,
        gender: input.gender,
        riskCategory: "Low",
        panVerified: Boolean(input.digiLockerPrefill?.panNumber),
        panNumber: input.digiLockerPrefill?.panNumber || input.panNumber?.trim() || undefined,
        panFullName: input.digiLockerPrefill?.panNumber ? input.customerName.trim() : undefined,
        panDocUploaded: Boolean(input.digiLockerPrefill?.panNumber),
        digiLockerProvider: hasDigiPrefill ? "signzy_digilocker" : undefined,
        gpsCaptured: Boolean(input.liveCaptures?.selfie),
      },
      addresses: {
        currentAddress: input.address.trim(),
        currentPincode: input.pincode.trim(),
        currentCity: input.pincodeMeta?.city || "Jaipur",
        currentState: input.pincodeMeta?.state || "Rajasthan",
        permanentSameAsCurrent:
          resolvedPermAddr === input.address.trim() && resolvedPermPin === input.pincode.trim(),
        permanentAddress: `${resolvedPermAddr}${resolvedPermPin ? ` (${resolvedPermPin})` : ""}`,
        shopAddress: "",
        residenceYears: 4,
        residenceOwned: true,
      },
      coApplicants: (input.coApplicants ?? []).map((co) => ({
        id: co.id,
        name: co.name,
        relation: co.relation,
        isFemaleOwner: co.isFemaleOwner,
        monthlyIncome: co.monthlyIncome,
        kycCompleted: false,
        pan: co.pan,
      })),
      bureaus: [],
      aaBanking: {
        bankName: "State Bank of India",
        accountType: "Savings",
        monthsAnalyzed: 0,
        avgMonthlyCredit: 0,
        avgMonthlyBalance: 0,
        bounceCount: 0,
        fetchedViaAa: false,
      },
      shopCashFlow: {
        shopName: `${input.customerName.trim()} Enterprises`,
        tradeCategory: "Kirana / General Store",
        shopOwnership: input.shopOwnership ?? "Rented",
        vintageYears: 3,
        operatingDaysPerMonth: 26,
        dailyCashSales: 2800,
        dailyUpiSales: 2600,
        tradeMarginPct: 16,
        estimatedStockValue: 250_000,
        wholesalerName: "Local Market Wholesaler",
        khataVerified: false,
        neighborChecksDone: 0,
        fiPhotos: [
          { id: "shop_exterior", captured: false },
          { id: "shop_stock", captured: false },
          { id: "residence", captured: false },
          { id: "property_site", captured: false },
        ],
      },
      householdFoir: {
        livingExpensesMonthly: 10_000,
        existingEmisMonthly:
          totalExistingEmis > 0 ? totalExistingEmis : Math.round(estEmi * 0.15),
        maxAllowedFoirPct: 50,
      },
      collateral: {
        propertyType: "Self-Construction",
        ownershipDocType: "Registered Sale Deed",
        estimatedMarketValue:
          input.propertyFinalized === "finalized" && input.propertyValueEstimate
            ? input.propertyValueEstimate
            : Math.round(input.requestedAmount * 1.45),
        distressValue: Math.round(input.requestedAmount * 1.15),
        roadWidthFt: 20,
        legalStatus: "Pending",
        legalAdvocate: "Adv. R.K. Joshi (Panel)",
        technicalStatus: "Pending",
        technicalEngineer: "Er. Amitabh Verma",
        cersaiClear: true,
        geoLat: input.branchGeo?.lat ? `${input.branchGeo.lat}° N` : "26.9124° N",
        geoLng: input.branchGeo?.lng ? `${input.branchGeo.lng}° E` : "75.7873° E",
      },
      documents: defaultDocs,
      loginFee: { amount: 1180, collected: false },
      deviations: [],
      kfs: {
        sanctionedAmount: input.requestedAmount,
        tenureMonths: input.tenureMonths,
        roiPct: 13.5,
        benchmarkName: "MGHF-PLR",
        benchmarkPct: 10.25,
        spreadPct: 3.25,
        resetCycle: "Quarterly",
        processingFee: Math.round(input.requestedAmount * 0.01),
        legalTechFee: 3500,
        cersaiFee: 118,
        aprPct: 14.42,
        coolingOffDays: 3,
        penalChargePctMonthly: 2.0,
        docReleaseSlaDays: 30,
        borrowerAcknowledged: false,
      },
      postSanction: {
        eSignDone: false,
        eNachDone: false,
        mandateBank: "State Bank of India ···1124",
        modtDone: false,
        cersaiFiled: false,
        otcItems: [
          { id: "otc-new-1", label: "Original Title Deed (OTC)", type: "OTC", cleared: false },
        ],
      },
      disbursementTranches: [
        {
          id: "tr-new-1",
          stageName: "Tranche 1 · Plinth / Base (50%)",
          percentage: 50,
          amount: Math.round(input.requestedAmount * 0.5),
          status: "eligible",
          stagePhotoCaptured: false,
        },
        {
          id: "tr-new-2",
          stageName: "Tranche 2 · Completion (50%)",
          percentage: 50,
          amount: Math.round(input.requestedAmount * 0.5),
          status: "locked",
          stagePhotoCaptured: false,
        },
      ],
      todos: [],
    };

    setLeads((prev) => [newLead, ...prev]);
    setApplications((prev) => [newApp, ...prev]);
    return { lead: newLead, app: newApp };
  }, [activeRole, currentOfficer]);

  const updateLeadType = useCallback(
    (leadId: string, nextType: LeadTemperature, note?: string) => {
      const stamp = new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      const actor = `${currentOfficer.name} (${currentOfficer.id})`;

      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== leadId) return l;
          const previous = l.leadType ?? l.nature;
          const entry: LeadTypeHistoryEntry = {
            id: `lth-${Date.now()}`,
            from: previous,
            to: nextType,
            changedBy: actor,
            changedAt: stamp,
            note: note?.trim() || undefined,
          };
          return {
            ...l,
            leadType: nextType,
            nature: nextType,
            leadTypeHistory: [entry, ...(l.leadTypeHistory ?? [])],
            activities: [
              {
                id: `act-${Date.now()}`,
                title: `Lead type updated: ${previous.toUpperCase()} -> ${nextType.toUpperCase()}${
                  note?.trim() ? ` (${note.trim()})` : ""
                }`,
                actor,
                timestamp: stamp,
              },
              ...l.activities,
            ],
          };
        })
      );

      setApplications((prev) =>
        prev.map((app) => (app.leadId === leadId ? { ...app, nature: nextType } : app))
      );
    },
    [currentOfficer]
  );

  const verifyLeadPhone = useCallback((leadId: string) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              phoneVerified: true,
              activities: [
                {
                  id: `act-${Date.now()}`,
                  title: "Mobile number verified via 6-digit OTP",
                  actor: "Sales Officer (1001)",
                  timestamp: "Just now",
                },
                ...l.activities,
              ],
            }
          : l
      )
    );
  }, []);

  const updateLeadConsents = useCallback((leadId: string, consents: Lead["consents"]) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              consents: {
                ...consents,
                capturedAt: "Just now",
                dpdpReceipt:
                  consents.dpdpReceipt ??
                  kycGateway.buildDpdpConsentReceipt({
                    mode: consents.preferredMode ?? "in_person_digilocker",
                    locale: consents.consentLanguage,
                    purposes: [
                      consents.ckycDigiLocker ? "DigiLocker KYC" : "",
                      consents.bureauPull ? "Soft Bureau Pull" : "",
                      consents.accountAggregator ? "Bank AA" : "",
                      consents.geoLocation ? "Site Geo Tag" : "",
                    ].filter(Boolean),
                  }),
              },
              activities: [
                {
                  id: `act-con-${Date.now()}`,
                  title: `RBI & DPDP Consent recorded (${consents.consentLanguage.toUpperCase()})`,
                  actor: "Sales Officer (1001)",
                  timestamp: "Just now",
                },
                ...l.activities,
              ],
            }
          : l
      )
    );
  }, []);

  const createOrRefreshConsentLink = useCallback(
    (leadId: string, channel: ConsentLinkChannel): ConsentLinkSession | null => {
      const targetLead = leadsRef.current.find((l) => l.id === leadId || l.leadNo === leadId);
      if (!targetLead) return null;
      const linkedApp = appsRef.current.find((a) => a.leadId === targetLead.id);
      const nextSession = kycGateway.createConsentSession({
        leadId: targetLead.id,
        applicationId: linkedApp?.id,
        channel,
        existingSession: targetLead.consentSession,
      });

      const nextLeads = leadsRef.current.map((l) =>
        l.id === targetLead.id
          ? {
              ...l,
              consents: { ...l.consents, preferredMode: "remote_consent_link" as const },
              consentSession: nextSession,
              activities: [
                {
                  id: `act-link-${Date.now()}`,
                  title: `Signzy Consent Link sent via ${channel.toUpperCase()} (${nextSession.token})`,
                  actor: "Sales Officer (1001)",
                  timestamp: "Just now",
                },
                ...l.activities,
              ],
            }
          : l
      );

      setLeads(nextLeads);
      // Persist immediately so opening `/consent/[token]` in a new tab resolves without delay
      try {
        const serialized = JSON.stringify({
          leads: nextLeads,
          applications: appsRef.current,
          isAuthenticated,
        });
        lastSerializedRef.current = serialized;
        window.localStorage.setItem(STORE_STORAGE_KEY, serialized);
      } catch {
        // Ignore storage errors
      }
      return nextSession;
    },
    [isAuthenticated]
  );

  const getConsentSessionContext = useCallback(
    (token: string) => {
      const lead = leads.find((l) => l.consentSession?.token === token);
      if (!lead || !lead.consentSession) return null;
      const app =
        applications.find((a) => a.id === lead.consentSession?.applicationId) ??
        applications.find((a) => a.leadId === lead.id);
      const expired = kycGateway.isSessionExpired(lead.consentSession);
      return { lead, app, session: lead.consentSession, expired };
    },
    [leads, applications]
  );

  const markConsentSessionOpened = useCallback((token: string) => {
    setLeads((prev) =>
      prev.map((l) => {
        if (l.consentSession?.token !== token) return l;
        if (
          l.consentSession.status === "otp_verified" ||
          l.consentSession.status === "digilocker_completed"
        ) {
          return l;
        }
        return {
          ...l,
          consentSession: {
            ...l.consentSession,
            status: "opened",
          },
        };
      })
    );
  }, []);

  const verifyConsentSessionOtp = useCallback(
    (token: string, otp: string, consents: Lead["consents"]) => {
      const lead = leadsRef.current.find((l) => l.consentSession?.token === token);
      if (!lead || !lead.consentSession) {
        return { ok: false as const, reason: "not_found" as const };
      }
      if (kycGateway.isSessionExpired(lead.consentSession)) {
        return { ok: false as const, reason: "expired" as const };
      }
      const otpCheck = kycGateway.verifyOtp(otp);
      if (!otpCheck.valid) {
        return { ok: false as const, reason: otpCheck.reason ?? "length" };
      }
      const nowIso = new Date().toISOString();
      const receipt = kycGateway.buildDpdpConsentReceipt({
        mode: "remote_consent_link",
        locale: consents.consentLanguage,
        purposes: [
          consents.ckycDigiLocker ? "DigiLocker Document Fetch" : "",
          consents.bureauPull ? "Soft Credit Bureau Check" : "",
          consents.accountAggregator ? "WhatsApp / SMS Servicing" : "",
        ].filter(Boolean),
        nowIso,
      });

      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id && l.consentSession
            ? {
                ...l,
                phoneVerified: true,
                consents: {
                  ...consents,
                  preferredMode: "remote_consent_link",
                  capturedAt: "Just now",
                  dpdpReceipt: receipt,
                },
                consentSession: {
                  ...l.consentSession,
                  status: "otp_verified",
                  otpSentAt: l.consentSession.otpSentAt ?? nowIso,
                  otpVerifiedAt: nowIso,
                },
                activities: [
                  {
                    id: `act-otp-rem-${Date.now()}`,
                    title: `Borrower verified OTP & accepted DPDP Consent (${consents.consentLanguage.toUpperCase()})`,
                    actor: "Borrower Remote Portal",
                    timestamp: "Just now",
                  },
                  ...l.activities,
                ],
              }
            : l
        )
      );
      return { ok: true as const };
    },
    []
  );

  const revokeConsentSession = useCallback((leadId: string) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId && l.consentSession
          ? {
              ...l,
              consentSession: { ...l.consentSession, status: "revoked" },
              activities: [
                {
                  id: `act-rev-${Date.now()}`,
                  title: `Consent link revoked (${l.consentSession.token})`,
                  actor: "Sales Officer (1001)",
                  timestamp: "Just now",
                },
                ...l.activities,
              ],
            }
          : l
      )
    );
  }, []);

  const completeDigiLockerPull = useCallback((input: CompleteDigiLockerPullInput) => {
    const nowIso = new Date().toISOString();
    const targetApp = appsRef.current.find(
      (a) =>
        (input.applicationId && a.id === input.applicationId) ||
        (input.leadId && a.leadId === input.leadId)
    );
    const resolvedLeadId = input.leadId ?? targetApp?.leadId;

    const receipt = kycGateway.buildDpdpConsentReceipt({
      mode: input.mode,
      locale: input.locale,
      purposes:
        input.purposes && input.purposes.length > 0
          ? input.purposes
          : [
              "DigiLocker Issued Document Pull",
              "RBI CKYC / OVD Verification",
              "Soft Bureau Check",
            ],
      nowIso,
    });

    if (targetApp) {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === targetApp.id
            ? applyDigiLockerResultToApp(a, {
                pulledDocs: input.pulledDocs,
                ckycId: input.ckycId,
                aadhaarMasked: input.aadhaarMasked,
                faceMatchScore: input.faceMatchScore,
              })
            : a
        )
      );
    }

    if (resolvedLeadId) {
      setLeads((prev) =>
        prev.map((l) =>
          l.id === resolvedLeadId
            ? applyDigiLockerResultToLead(l, {
                mode: input.mode,
                locale: input.locale,
                pulledDocs: input.pulledDocs,
                receipt,
                webhookEventId: input.webhookEventId,
                token: input.token,
                nowIso,
              })
            : l
        )
      );
    }
  }, []);

  const updateApplication = useCallback(
    (appId: string, updater: (prev: Application) => Application) => {
      setApplications((prev) =>
        prev.map((a) =>
          a.id === appId || a.appNo === appId || a.shortNo === appId
            ? { ...updater(a), updatedAgo: "Just now" }
            : a
        )
      );
    },
    []
  );

  const startApplication = useCallback(
    (appId: string) => {
      updateApplication(appId, (prev) => {
        if (prev.stage !== "enquiry") return prev;
        return {
          ...prev,
          stage: "eligibility_check",
          statusLabel: STAGE_STATUS_LABELS.eligibility_check,
        };
      });
    },
    [updateApplication]
  );

  const updateKyc = useCallback(
    (appId: string, updater: (prev: KycState) => KycState) => {
      updateApplication(appId, (prev) => ({
        ...prev,
        kyc: updater(prev.kyc),
      }));
    },
    [updateApplication]
  );

  const addBureauRecord = useCallback(
    (appId: string, record: Omit<CreditBureauRecord, "id">) => {
      updateApplication(appId, (prev) => ({
        ...prev,
        bureaus: [{ ...record, id: `bur-${Date.now()}` }, ...prev.bureaus],
      }));
    },
    [updateApplication]
  );

  const syncAaBanking = useCallback(
    (appId: string, summary: AaBankingSummary) => {
      updateApplication(appId, (prev) => ({
        ...prev,
        aaBanking: summary,
      }));
    },
    [updateApplication]
  );

  const updateShopCashFlow = useCallback(
    (appId: string, updater: (prev: ShopCashFlow) => ShopCashFlow) => {
      updateApplication(appId, (prev) => ({
        ...prev,
        shopCashFlow: updater(prev.shopCashFlow),
      }));
    },
    [updateApplication]
  );

  const updateCollateral = useCallback(
    (appId: string, updater: (prev: CollateralDetails) => CollateralDetails) => {
      updateApplication(appId, (prev) => ({
        ...prev,
        collateral: updater(prev.collateral),
      }));
    },
    [updateApplication]
  );

  const addCoApplicant = useCallback(
    (appId: string, coApp: Omit<CoApplicant, "id">) => {
      updateApplication(appId, (prev) => ({
        ...prev,
        coApplicants: [...prev.coApplicants, { ...coApp, id: `co-${Date.now()}` }],
        pmayEligible: prev.pmayEligible || coApp.isFemaleOwner,
      }));
    },
    [updateApplication]
  );

  const collectLoginFee = useCallback(
    (appId: string, mode: "UPI QR" | "Payment Link" | "Cash" | "Cheque") => {
      updateApplication(appId, (prev) => ({
        ...prev,
        loginFee: {
          amount: prev.loginFee.amount,
          collected: true,
          mode,
          referenceNo: `UPI${Math.floor(10000000000 + Math.random() * 89999999999)}`,
          collectedAt: "Just now",
        },
      }));
    },
    [updateApplication]
  );

  const advanceStage = useCallback(
    (
      appId: string,
      nextStage: LosStageId,
      options?: { boardOverride?: boolean }
    ): { ok: boolean; missingItems: PendingWorkItem[] } => {
      const targetApp = applications.find(
        (a) => a.id === appId || a.appNo === appId || a.shortNo === appId
      );
      if (!targetApp) return { ok: false, missingItems: [] };
      const targetLead = leads.find((l) => l.id === targetApp.leadId);
      const check = validateStageTransition(
        targetApp,
        targetLead,
        nextStage,
        Boolean(options?.boardOverride)
      );
      if (!check.allowed) {
        return { ok: false, missingItems: check.missingItems };
      }
      // Prevent accidental backward regression in non-override transitions
      if (
        !options?.boardOverride &&
        getStageIndex(nextStage) <= getStageIndex(targetApp.stage)
      ) {
        return { ok: false, missingItems: [] };
      }

      updateApplication(appId, (prev) => ({
        ...prev,
        stage: nextStage,
        statusLabel: STAGE_STATUS_LABELS[nextStage],
      }));
      return { ok: true, missingItems: [] };
    },
    [applications, leads, updateApplication]
  );

  const createLeadRef = useRef<((input: CreateLeadInput) => { lead: Lead; app: Application }) | null>(null);
  createLeadRef.current = createLeadAndDraftApp;

  const flushOfflineQueue = useCallback(() => {
    const pending = offlineQueue;
    if (pending.length === 0 || !createLeadRef.current) return 0;
    let syncedCount = 0;
    for (const item of pending) {
      createLeadRef.current(item.payload as unknown as CreateLeadInput);
      syncedCount += 1;
    }
    setOfflineQueue([]);
    return syncedCount;
  }, [offlineQueue]);

  useEffect(() => {
    if (!hydrated || isOffline || offlineQueue.length === 0) return;
    flushOfflineQueue();
  }, [hydrated, isOffline, offlineQueue.length, flushOfflineQueue]);

  const setOfflineMode = useCallback(
    (offline: boolean) => {
      setIsOffline(offline);
      if (!offline && offlineQueue.length > 0 && createLeadRef.current) {
        for (const item of offlineQueue) {
          createLeadRef.current(item.payload as unknown as CreateLeadInput);
        }
        setOfflineQueue([]);
      }
    },
    [offlineQueue]
  );

  const submitLeadOrQueue = useCallback(
    (input: CreateLeadInput) => {
      if (isOffline) {
        const assignedObj =
          BRANCH_OFFICERS.find((o) => o.id === input.assignedToOfficerId) ?? currentOfficer;
        const queueItem: OfflineQueuedLeadItem = {
          queueId: `QUE-${Date.now()}`,
          queuedAt: new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
          leadPreviewNo: `55500${String(Date.now()).slice(-5)}`,
          customerName: input.customerName.trim(),
          assignedName: assignedObj.name,
          payload: input as unknown as Record<string, unknown>,
        };
        setOfflineQueue((prev) => [queueItem, ...prev]);
        return { queued: true as const, queueItem };
      }
      const created = createLeadRef.current!(input);
      return { queued: false as const, ...created };
    },
    [isOffline, currentOfficer]
  );

  const resetDemoState = useCallback(() => {
    setLeads(INITIAL_LEADS);
    setApplications(INITIAL_APPLICATIONS);
    setOfflineQueue([]);
    setIsAuthenticated(true);
    try {
      window.localStorage.removeItem(STORE_STORAGE_KEY);
      window.localStorage.removeItem(OFFLINE_QUEUE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <LosStoreContext.Provider
      value={{
        leads,
        applications,
        hydrated,
        isAuthenticated,
        activeRole,
        currentOfficer,
        isOffline,
        offlineQueue,
        setAuthenticated: setIsAuthenticated,
        setActiveRole,
        setOfflineMode,
        submitLeadOrQueue,
        flushOfflineQueue,
        getLeadById,
        getAppById,
        createLeadAndDraftApp,
        verifyLeadPhone,
        updateLeadType,
        updateLeadConsents,
        createOrRefreshConsentLink,
        getConsentSessionContext,
        markConsentSessionOpened,
        verifyConsentSessionOtp,
        revokeConsentSession,
        completeDigiLockerPull,
        startApplication,
        updateApplication,
        updateKyc,
        addBureauRecord,
        syncAaBanking,
        updateShopCashFlow,
        updateCollateral,
        addCoApplicant,
        collectLoginFee,
        advanceStage,
        resetDemoState,
      }}
    >
      {children}
    </LosStoreContext.Provider>
  );
}

export function useLosStore(): LosStoreContextValue {
  const ctx = useContext(LosStoreContext);
  if (!ctx) {
    throw new Error("useLosStore must be used within LosStoreProvider");
  }
  return ctx;
}
