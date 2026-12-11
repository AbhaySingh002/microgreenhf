# MGHF Mobile LOS — Mental Model, Micro-Housing & RBI Compliance Plan

> **Target Segment:** Micro / Affordable Housing Finance (NBFC-HFC) tailored to **small business & street shop owners** (kirana, hardware, tailor, salon, food/tea stall, micro-traders) with informal/cash-flow income.
> **Source Analysis:** Extracted and analyzed from the 4 screen recordings in `/Users/abhaykumarsingh/Desktop/MGHF-UI`:
> - `Screen Recording 2026-12-02 at 3.18.07 PM.mov` (`828×2030`, mobile — Sales Officer end-to-end Lead → Application → Eligibility Check → KYC → Bureau flow)
> - `Screen Recording 2026-12-02 at 3.36.04 PM.mov` (`828×2030`, mobile — PAN verification, PAN details, KYC verification with/without API, GPS & approval modals)
> - `Screen Recording 2026-12-02 at 3.39.34 PM.mov` & `3.56.54 PM.mov` (`2428×2030`, desktop — Login, DDE, Review, Document Viewer + Geo-tagging, PD stage reference)
>
> **Segregated Screenshots:** Saved in `reference_pages/` across 14 page folders (`79` curated screens).

---

## 1. Domain Mental Model (How the Micro-Housing LOS Works)

The system is a **Field Sales & Credit Officer (RO) Mobile Loan Origination System (LOS)** built around a **Lead → Application → 11-Stage Pipeline** state machine, enhanced for **informal-income housing loans & RBI HFC / Digital Lending Directions (2025)**:

### Core Entities & Hierarchy
1. **Sales Officer Workspace (Home)**
   - Daily command center: personal vs. branch workload (`Leads`, `Applications`, `Sub Tasks`, `Deviations`, `Queries`, `To-Dos`, `OTC/PDD`, `Special Conditions`, `Inactive RO`).
   - Funnel & portfolio health (`Status Buckets` + `Bucket - Other` breakdown, `Performance Insights` comparing `Created → Login → Sanction → Disbursal` across months).
2. **Lead (`Lead No`, e.g. `55500101288`)**
   - Top-of-funnel prospect captured by the RO via `Add Lead` (or `KYC OCR` shortcut).
   - Captures product (`Home Loan`, `Self-Construction`, `Home Extension/Improvement`, `LAP / MSME`, `Resale Purchase`), scheme (`Micro Housing`, `Roshni / EWS-LIG`, `MSME`, `Custom RPS`), customer type, contact + mobile OTP verification, location/address + distance from branch, requested amount + tenure, sourcing channel (`RO`, `DSA`, `Call Centre`, `Corporate BC`, `Individual BC`, `Marketing Channel`), temperature (`Cold`, `Warm`, `Hot`), and follow-up date.
   - A Lead can spawn **1 or more Applications** and tracks `Tasks` and `Activity History`.
3. **Applicant, Co-Applicant & Household Unit**
   - Street shop loans underwrite the **household unit** (not just one person) and support **PMAY-U 2.0 EWS/LIG women co-ownership** prompts.
   - Supports primary applicant + co-applicant(s) (spouse/earning parent/adult child) with individual KYC, CKYC ID, and pooled income.
4. **Application (`#101306` → Full App ID `555000100816`)**
   - Progresses through **11 LOS Stages**:
     1. `Enquiry` (Lead converted, `Start Application` triggers transition)
     2. `Eligibility Check` (Customer/Co-Applicant, **Consents**, `KYC` + CKYC, `Address` [Home + Shop], `Credit Bureau` + AA Banking, `Deviations`, `Documents`)
     3. `DDE` (Detailed Data Entry — **Login Fee / IMD UPI**, **Shop Cash-Flow & Assessed Income**, Household Expenses & FOIR, Family & References, **Collateral / Property & Legal-Tech Initiation**)
     4. `Review` (Branch Manager / CPA review & Query resolution)
     5. `PD` (**Mobile Shop & Residence PD Questionnaire** + Geo-tagged FI photos)
     6. `Recommendation` (Credit/Delegated Lending Authority summary + LTV & FOIR check)
     7. `Sanction` (**RBI Key Facts Statement [KFS] + APR + Cooling-off + Sanction Offer**)
     8. `Post Sanction Process` (**Aadhaar e-Sign**, **e-NACH / UPI Mandate**, **MODT & CERSAI Check**, **OTC/PDD Deferrals**)
     9. `Disbursement Maker` (Tranche / Construction Stage setup + Direct-to-Account check)
     10. `Disbursement Checker` (Final compliance & CERSAI/MODT sign-off)
     11. `Disbursed` (Loan Account active + Digital Loan Kit sent + **30-day CERSAI & Doc Release** tracking)
5. **Stage-Gate Checklists (`Pending Work`)**
   - Moving an application forward (`Send For DDE`, `Send For Review`, `Mark as PD Done`, `Accept KFS & Disburse`) is gated by a live **Pending Work** rule engine (Consent, PAN/Form 60, Aadhaar/OVD, Current/Permanent/Shop Address, Bureau Report, Login Fee, Shop PD, Collateral Legal/Tech, KFS Ack).

---

## 2. End-to-End Mobile User Flow Map

```text
[00. Officer Auth / Biometric Demo Entry]
   │
   ▼
[01. Home Dashboard] ◄──────────────────────────► [02. Quick Menu Drawer]
   │  ├─ Tap KPI / Applications                        (Check Points, EMI + Eligibility Calc,
   │  │                                                 Receipts, Cash, Packets, Copy App,
   │  ▼                                                 Leaderboard, OTC/PDD, Route Mgmt)
   │  [03. Applications Queue]
   │     └─ Filter (New / Rejected / PD / Sanction) → Tap Card ────────┐
   │                                                                   │
   └─ Tap "+ Add Lead" (Sticky CTA)                                    │
         │                                                             │
         ▼                                                             │
      [04. Add Lead Form + KYC OCR]                                    │
         ▼                                                             │
      [05. Mobile OTP + RBI Borrower Consent] (Vernacular toggle)      │
         ▼                                                             │
      [06. Lead Detail Profile]                                        │
         ▼                                                             │
      [07. Application Overview Hub] ◄─────────────────────────────────┘
         │  (11-Stage Stepper, TAT, Login Fee/IMD UPI Banner,
         │   Co-Applicant / PMAY-U 2.0 Pill, Meeting, To-Dos)
         ▼
      [08. Application Workspace (Tabs + Live Pending Work Gate)]
         ├─ Tab 1: [09. KYC & CKYC] ──► [10. Selfie+Liveness] / [11. DigiLocker] / [12. PAN]
         ├─ Tab 2: Customers & Co-Applicants (PMAY-U 2.0 Women Co-Owner indicator)
         ├─ Tab 3: Address (Residential + Shop/Business + Distance Geo-Pin)
         ├─ Tab 4: [13. Credit Bureau & Account Aggregator (AA) Banking]
         ├─ Tab 5: [14. Shop Cash-Flow & Assessed Income (PD)] (Daily Cash+UPI, Stock, FOIR)
         ├─ Tab 6: [15. Collateral, Legal & Technical Valuation] (Title, LTV 90/80/75%, Geo-Photos)
         ├─ Tab 7: Deviations & Queries Inbox
         └─ Tab 8: [16. 5-Bucket Micro-Housing Document Vault] (KYC/Shop/Surrogate/Property/Loan)
         │
         ▼ (Send For DDE → Review → PD → Sanction)
      [17. RBI KFS, APR & Sanction Offer] (Benchmark+Spread, Cooling-off ≥1d, Penal Charges)
         ▼
      [18. Post-Sanction Execution] (e-Sign, e-NACH/Autopay, CERSAI/MODT, OTC/PDD)
         ▼
      [19. Disbursement & Construction Tranches] (Stage Photos, Direct Bank Transfer, Loan Kit)
```

---

## 3. Micro-Housing & RBI Compliance Modules (Gap-Fill Spec for Street Shop Owners)

These modules close all gaps observed between the recorded legacy app, peer HFCs (Piramal, PNB Roshni, Aavas, Home First, Svatantra MHFC), and RBI mandates:

### A. RBI Regulatory & Consumer Protection Gates
1. **Granular Customer Consent (Multi-Language):** Separate opt-ins for Bureau Pull, Account Aggregator fetch, DigiLocker/CKYC retrieval, and Geo-location capture (supports English + Hindi/regional preview).
2. **Key Facts Statement (KFS) & APR Card (RBI Digital Lending Directions 2025 / Oct 2024 Mandate):**
   - Sanctioned Amount, Tenure, Disbursal Mode (Lump-sum vs. Construction Tranches).
   - Rate Type (Floating = Benchmark + Spread + Reset frequency + ±25 bps EMI impact).
   - Itemized Fee Table (Processing, Legal, Technical, CERSAI, Stamp Duty — HFC vs. 3rd-party split).
   - **True Annual Percentage Rate (APR %)** + **Cooling-off / Look-up Period** (`>= 1 day`, e.g. 3 days).
   - **Penal Charges Disclosure** (flat/transparent charge — explicitly **no compounding penal interest**).
   - **Original Property Document Release SLA** (`30 days` post full closure) + Grievance Officer contact + Mandatory KFS Borrower Acknowledgment checkbox.
3. **RBI LTV Tier Guardrail:** Live calculator enforcing **≤ 90%** (loans ≤ ₹30L), **≤ 80%** (> ₹30L–₹75L), **≤ 75%** (> ₹75L) calculated strictly on property value excluding stamp duty/registration.
4. **CERSAI & MODT Tracker:** Pre-sanction CERSAI prior-encumbrance check + post-disbursal 30-day registration status.

### B. Street Shop Owner Cash-Flow & Field PD Module
1. **Trade & Vintage Profile:** Trade Category (`Kirana / General Store`, `Tailor / Boutique`, `Salon / Parlour`, `Tea / Food Stall`, `Hardware / Electrical`, `Chemist`, `Mobile / Repair`, `Vegetable / Dairy`), Shop Ownership (`Owned / Rented`), Years at Current Location (vintage indicator), Operating Days/Month.
2. **Surrogate Cash-Flow Calculator (`Assessed Income`):**
   - Daily Cash Sales (₹) + Daily UPI/QR Sales (`PhonePe / Paytm / GPay`) × Working Days = Monthly Gross Turnover.
   - Applied **Trade Net Margin %** (editable by RO/Credit within policy band, e.g., 12–18%) → **Assessed Business Income**.
   - **Stock & Inventory Audit:** Estimated shelf stock value (₹), major supplier names, and *khata*/Vyapar ledger verification.
3. **Household Surplus & FOIR Engine:**
   - Primary Applicant + Co-Applicant(s) Income − Household Living Expenses − Existing EMI/MFI/Chit-Fund Obligations → **Net Monthly Surplus** & **FOIR %** (green if `≤ 45–50%`, amber deviation trigger if higher).
4. **Geo-Tagged Field Investigation (FI) Capture:** Mandatory GPS-stamped photo slots for **Shop Exterior (with signboard)**, **Shop Stock Interior**, **Residence**, and **4-Side Property Boundaries**, plus **2 Market/Neighbor Reference Checks**.

### C. 5-Bucket Micro-Housing Document Vault (`Documents` Tab Upgrade)
Instead of flat `All / Application / Collateral`, organize uploads into 5 smart buckets with `Required` / `Surrogate` / `Verified` chips:
1. **KYC & Identity:** PAN (or Form 60), Aadhaar (Masked/DigiLocker), Voter ID/DL, Live Geo-Selfie.
2. **Residence & Shop Continuity:** Home Electricity/Water Bill or Rent Agreement, Shop Act (Gumasta) / Trade License / Commercial Utility Bill / Shop Rent Agreement.
3. **Business & Informal Income (Surrogate):** Udyam/MSME, GST/FSSAI/PM SVANidhi ID (if any), **6–12 mo Bank Statements (AA or PDF)**, **UPI Merchant Settlement Statement**, Wholesaler Purchase Bills, *Khata*/Vyapar Ledger photos (or ITR if available).
4. **Property / Collateral:** Sale Deed / Mother Deed / Registry / *Patta* / *Gram Panchayat NOC*, Approved Plan/Map, Property Tax Receipt, Agreement to Sell / Construction Estimate, EC, Geo-tagged Site Photos.
5. **Loan & Compliance:** Login Fee/IMD Receipt, Existing Loan Track, Signed KFS, e-Signed Agreement, e-NACH Mandate + Cancelled Cheque, MODT/CERSAI & OTC/PDD Undertakings.

---

## 4. UX Audit & Board-Demo Improvisations

Instead of copying the dated WebView/legacy mobile quirks seen in the recordings, we will preserve **100% of the domain workflows and data fidelity** while elevating the UX for a board-level showcase:

| Legacy Pain Point Observed in Video | Board-Ready UX Upgrade |
| :--- | :--- |
| Truncated labels (`OTC/PDD Manag...`, `Disbursement Chec...`) & crowded 2×5 summary cards | Clean 2-column Bento KPI cards with clear hierarchy, full labels, subtle semantic color indicators, and tap-to-filter |
| Raw `alert()`-style popups (`"Application Started Successfully!!!"`, `"No Action!"`, `"Not able to fetch GPS Location"`) | Spring-animated bottom sheets & inline status toasts with actionable recovery (e.g., fallback GPS toggle/retry instead of dead-end error) |
| Long monolithic `Add Lead` & `PAN Details` forms where keyboard hides fields | Multi-section progressive form cards with sticky section progress, live Indian currency formatter (`₹6,00,000` → `Six Lakh`), and instant pill selectors for `Cold / Warm / Hot` |
| Confusing `17%` / `33%` KYC steps inside unstyled white cards + jarring WebView redirects | Guided **KYC Stepper Wizard** (`1. Selfie & Liveness → 2. DigiLocker Aadhaar → 3. PAN Verification → 4. Officer Sign-Off`) with smooth `AnimatePresence` transitions |
| Contradictory `"Liveness Score : 0.00%"` shown as green success | Realistic, credible liveness & face-match scoring (`96.84% Face Match`, `98.2% Liveness`) with clear confidence meters |
| Tiny horizontal tab bar + cramped `< Previous | 1/6 | Next >` footer | Scrollable pill-tab rail with `motion` `layoutId` active indicator + floating **Readiness / Pending Work Pill** showing `Ready for Next Stage` |
| Missing informal-income, collateral, KFS & disbursal screens on mobile | Purpose-built **Shopkeeper Cash-Flow PD**, **UPI Login Fee**, **LTV & Collateral Legal/Tech**, **RBI KFS Card**, and **Construction Tranche Disbursal** screens |
| Heavy double headers (`Meet` + app header) | Crisp `430×932` mobile device frame showcase wrapper on desktop (plus pure full-bleed mobile mode on phones) with a subtle **"Board Demo Guide / Reset"** floating pill |

---

## 5. Tech Stack, Multilingual & Package Rules (Zero Deprecated Dependencies)

- **Runtime & Package Manager:** `bun` (`v1.4.4`)
- **Framework:** `next` (App Router, latest stable) + `react` / `react-dom` + `typescript`
- **Styling:** `tailwindcss` v4 + `clsx` + `tailwind-merge`
- **Multilingual (`en` / `hi` / `mr`):**
  - First-class typed i18n layer (`src/i18n/` with `en.ts`, `hi.ts` हिन्दी, `mr.ts` मराठी) + persistent `LocaleProvider` (`useTranslation()` hook).
  - Global **Language Switcher (`EN | हिं | मर`)** accessible in the App Header, Quick Menu Drawer, Officer Login, and Borrower-facing screens (Consent, OTP, RBI KFS, e-Sign) so either the Field Officer or the street shopkeeper can switch languages live without losing form state.
  - Fonts via `next/font/google`: `Plus Jakarta Sans` + `Noto Sans Devanagari` so English and Devanagari (Hindi & Marathi) render crisply with balanced line heights and `tabular-nums` on `₹` currency amounts.
- **Motion:** `motion` (`import { motion, AnimatePresence } from "motion/react"` — current non-deprecated package replacing legacy `framer-motion` imports)
- **Icons:** `lucide-react` (latest active tree-shakeable SVG icons — no deprecated `react-icons` v4 or `@heroicons/react` v1)
- **Charts / Visualizations:** Custom React + SVG + `motion` animated Donut & Grouped Bar charts (zero deprecated chart wrappers, smooth spring path/bar entry, crisp on Retina)

---

## 6. Finalized Screen Inventory, Architecture & Build Plan

### A. Complete Screen Inventory (`19` Mobile Flows)
- `00` Officer Sign-In / Biometric Quick Entry (demo switcher)
- `01` Sales Officer Home Dashboard (KPIs, Status Buckets Donut, Performance Bar Chart, Recent Activity)
- `02` Quick Menu Drawer (Tools, EMI & Eligibility Calculator, Receipts, Cash/Packets, OTC/PDD, Route Mgmt)
- `03` Applications Queue (Stage/Status chips, Search, Sort, Filter bottom sheet)
- `04` Add Lead Form + KYC OCR quick-fill + live validation + Indian amount words
- `05` Mobile OTP Verification + RBI Granular Borrower Consent (with regional language toggle)
- `06` Lead Detail Profile (Info, Applications, Tasks, Activity History)
- `07` Application Overview Hub (11-Stage Stepper, TAT, Login Fee/IMD UPI Banner, Co-Applicant/PMAY-U 2.0 badge, Meeting, To-Dos)
- `08` Eligibility & DDE Workspace Shell (Pill tabs, Live `Pending Work` rule gate, Stage progression action)
- `09` KYC & CKYC Hub (Face match %, Aadhaar POI/POA/POC, PAN status, Verify with/without API, GPS + Remarks)
- `10` KYC Step 1: Live Selfie Capture & Liveness Check
- `11` KYC Step 2: DigiLocker / Mer Pehchaan Flow
- `12` KYC Step 3: PAN Verification & Auto-populated PAN Details
- `13` Credit Bureau (CIBIL/CRIF + Add Bureau) & Account Aggregator (AA) Banking Summary
- `14` Shopkeeper Cash-Flow & Assessed Income PD (Daily Cash+UPI, Trade Margin, Stock Audit, Household FOIR, Geo-tagged Shop/FI Photos)
- `15` Collateral, Property & Legal-Technical Valuation (Property Type, Patta/Registry/Sale Deed, RBI LTV 90/80/75% Guardrail, Legal & Tech Status)
- `16` 5-Bucket Micro-Housing Document Vault (KYC, Continuity, Surrogate Income, Property, Loan/Compliance)
- `17` RBI Key Facts Statement (KFS) & Sanction Offer (APR %, Benchmark+Spread, Cooling-off, Penal Charges, KFS Ack)
- `18` Post-Sanction Execution (Aadhaar e-Sign, e-NACH/UPI Mandate, CERSAI/MODT, OTC/PDD Deferrals)
- `19` Disbursement & Construction Tranches (Tranche progress, Geo-tagged stage photo, Direct Bank Transfer, Digital Loan Kit)

### B. Proposed App Structure (`src/`)
```text
src/
├── app/
│   ├── layout.tsx                       # Mobile-first shell + desktop board-presenter frame
│   ├── page.tsx                         # 01. Sales Officer Home Dashboard
│   ├── login/page.tsx                   # 00. Officer Auth / Biometric Demo Entry
│   ├── applications/
│   │   ├── page.tsx                     # 03. Applications Queue
│   │   └── [id]/
│   │       ├── page.tsx                 # 07. Application Overview (11-stage stepper + Login Fee UPI)
│   │       ├── workspace/page.tsx       # 08-16. Multi-Tab Eligibility, Shop PD, Collateral & Docs
│   │       ├── kfs-sanction/page.tsx    # 17. RBI KFS, APR & Sanction Offer
│   │       ├── post-sanction/page.tsx   # 18. e-Sign, e-NACH, CERSAI/MODT, OTC/PDD
│   │       └── disbursement/page.tsx    # 19. Tranche Disbursal & Digital Loan Kit
│   ├── leads/
│   │   ├── new/page.tsx                 # 04-05. Add Lead Form + OTP & RBI Consent
│   │   └── [id]/page.tsx                # 06. Lead Detail Profile
│   └── tools/
│       └── emi-calculator/page.tsx      # 02. EMI & Micro-Housing Eligibility / FOIR Tool
├── components/
│   ├── layout/                          # MobileFrameShell, AppHeader, QuickMenuDrawer, StickyActionBar, LanguageSwitcher
│   ├── ui/                              # BottomSheet, StatusBadge, StepProgressRing, OtpInput, ModalDialog, IndianCurrencyInput
│   ├── dashboard/                       # GreetingHero, SummaryKpiGrid, StatusBucketDonut, PerformanceBarChart
│   ├── lead/                            # AddLeadForm, MobileOtpConsentSheet
│   ├── application/                     # StageStepper11, ApplicationCard, PendingWorkSheet, LoginFeeUpiSheet
│   ├── kyc/                             # KycOverviewCard, SelfieLivenessFlow, DigiLockerWizard, PanVerifyFlow, VerifyKycModal
│   ├── bureau/                          # CreditBureauTab, AddBureauForm, AccountAggregatorCard
│   ├── underwriting/                    # ShopCashFlowPdCard, HouseholdFoirCard, CoApplicantPmayCard, CollateralLegalTechTab, MicroHousingDocsVault
│   └── sanction/                        # RbiKfsPreviewCard, PostSanctionChecklist, DisbursementTrancheTracker
├── i18n/
│   ├── LocaleProvider.tsx               # Persistent EN / HI / MR context + useTranslation() hook
│   └── dictionaries/
│       ├── en.ts                        # English dictionary
│       ├── hi.ts                        # हिन्दी dictionary (natural banking/shopkeeper Hindi)
│       └── mr.ts                        # मराठी dictionary (natural banking/shopkeeper Marathi)
├── data/
│   └── mockLosStore.ts                  # Stateful client store pre-seeded with real recording cases + shopkeeper sample case
└── types/
    └── los.ts                           # Strongly typed Lead, CoApplicant, ShopCashFlow, Collateral, KFS, Bureau, Stage types
```

### C. Phased Build Order ("Bits and Pieces")
1. **Phase 1 — Foundation, i18n & Shell**: Scaffold Next.js + Tailwind v4 + `motion` + `lucide-react` via `bun`; set up `Plus Jakarta Sans` + `Noto Sans Devanagari`, `LocaleProvider` (`en` / `hi` / `mr`), `LanguageSwitcher` (`EN | हिं | मर`), design tokens, `MobileFrameShell` (with Board Demo Mode bar), `mockLosStore`, `00` Login, and `02` Quick Menu Drawer.
2. **Phase 2 — Command Center & Queue**: Build `01` Home Dashboard (KPI grid, animated Status Bucket donut, Performance bar chart) + `03` Applications Queue (stage/status pills, search, sort, filter sheet).
3. **Phase 3 — Lead Capture & RBI Consent**: Build `04` Add Lead (live Indian currency words, validations, KYC OCR fill) + `05` Mobile OTP & Multi-language RBI Consent + `06` Lead Detail Profile.
4. **Phase 4 — Application Hub, Login Fee & Workspace Shell**: Build `07` Application Overview (11-stage stepper, UPI Login Fee/IMD collection, Co-Applicant/PMAY-U 2.0 card) + `08` Workspace Tabs + live `Pending Work` rule engine.
5. **Phase 5 — Interactive KYC, Bureau & AA**: Build `09–12` Guided KYC Wizard (Selfie/Liveness, DigiLocker, PAN Verify & Details, Officer Sign-off) + `13` Credit Bureau & Account Aggregator Banking tab.
6. **Phase 6 — Micro-Housing Underwriting, RBI KFS & Disbursal**: Build `14` Shopkeeper Cash-Flow & FOIR PD, `15` Collateral/LTV/Legal-Tech, `16` 5-Bucket Document Vault, `17` RBI KFS & Sanction, `18` e-Sign/e-NACH/CERSAI, and `19` Tranche Disbursement + EMI/Eligibility Tool.
