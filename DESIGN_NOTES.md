# MGHF Mobile LOS — Lead Creation Redesign Notes (`DESIGN_NOTES.md`)

> Revision 2: Role-aware, sequential single-task-per-screen mobile intake (`360–430px`, `390px` baseline) with manual `Hot / Warm / Cold` Lead Type selection, silent `kyc_mode`, unified `F4` DigiLocker/Manual form, camera-only GPS-verified `F5` Live Capture, and config-driven `LOAN_PRODUCTS`.

---

## 1. Key Architecture & Policy Decisions (Revision 2)

| Area | Change / Design | Files |
| --- | --- | --- |
| **Strict Manual Lead Type & History** | Removed all automatic Hot/Warm/Cold logic. Lead Type starts unselected and is required on `S2`/`F2` with 1-line readiness helpers. Post-creation edits record `leadTypeHistory` and audit activities. | `src/components/lead/steps/LoanProductSelector.tsx`, `src/data/mockLosStore.tsx`, `src/components/lead/LeadDetailView.tsx` |
| **Silent `kyc_mode` Separation** | Added silent `kyc_mode: "DIGILOCKER" \| "MANUAL"` completely decoupled from temperature. Displays `"DigiLocker verified"` or `"Unverified (self-declared)"` status chips cleanly. | `src/types/los.ts`, `src/components/lead/AddLeadView.tsx`, `src/components/lead/LeadDetailView.tsx` |
| **Config-Driven Product Taxonomy** | Replaced legacy 5-item catalog with 10-product `LOAN_PRODUCTS` config (`SmoothSelectSheet` dropdowns for Product, Purpose & conditional `LAP` End Use, matching Branch picker), resolving `RegClass` (`HOUSING_INDIVIDUAL` / `NON_HOUSING`) silently behind the scenes. | `src/config/loanProducts.ts`, `src/components/lead/steps/LoanProductSelector.tsx` |
| **Sourcing Last in Quick Flows** | SO 20-sec runs `S1 -> S2 -> S3 -> Done (self-assigned)`; BM Quick runs `S1 -> S2 -> S3 -> Assign -> Done`. | `src/lib/leadFlowMachine.ts`, `src/components/lead/steps/QuickLeadScreens.tsx` |
| **Unified `F4` Customer Form** | Identical layout for `DIGILOCKER` and `MANUAL`. DigiLocker extracts ONE address (`Permanent address (as per Aadhaar)`) and locks Name, DOB, Gender, Masked Aadhaar, Photo & Permanent address grey/non-editable (`readOnly` + `disabled`, no edit unlock). Only Present Address (+ `"Same as permanent address"`) & Email remain editable. | `src/components/lead/steps/AssistedLeadScreens.tsx`, `src/lib/kycGateway.ts` |
| **Camera-Only GPS-Gated `F5` Liveness** | Requires Customer Liveness Selfie (Residence/Business photo moved strictly to Stage 2 Shop PD); non-blocking GPS check (`3s` timeout) + demo branch GPS & canvas reticle fallback prevent browser walkthrough hangs while preserving camera-only compliance (`capture="user"`). | `src/components/lead/steps/LiveCameraCapture.tsx`, `src/components/kyc/SelfieLivenessFlow.tsx` |

---

## 2. Screen Inventory (Strict Non-Skipping FSM)

### Quick Flows (`S1–S3` for SO 20-sec, `+ Assign` for BM Quick)
| Step | Step ID | Task & Inputs | Gate |
| --- | --- | --- | --- |
| **S1** | `s1_customer_mobile` | Customer Name, `+91` Mobile (+ 10th-digit live dedupe), Consent (`Customer is with me` DNC + OTP OR `Not on desk` SMS link) | Name + valid mobile + consent OTP/link |
| **S2** | `s2_product_lead_type` | `LOAN_PRODUCTS` dropdown + Purpose dropdown (+ `endUse` dropdown for `LAP`), `₹` Amount (tenure silent), Required manual `Hot / Warm / Cold` Lead Type dropdown | Product + Purpose (+ End-Use) + Amount + explicit Lead Type |
| **S3** | `s3_sourcing` | Sourcing Channel (`dst` default for SO; `branch_walk_in` default for BM) + conditional searchable Partner (`DSA`/`Connector`) | Channel (+ Partner if required); self-assigns if `so_20sec` |
| **A4** | `bm_assign` *(BM only)* | Officer single-tap cards (beat + live workload) + pinned Myself card + optional instruction note | Assignee selected |

### Full Assisted Flow (`F1–F6` for Field Sales Officers)
| Step | Step ID | Task & Inputs | Gate / Invariant |
| --- | --- | --- | --- |
| **F1** | `f1_branch_sourcing` | Auto-generated Lead ID pill, searchable GPS Branch picker, Sourcing Channel + conditional Partner picker | Branch + Channel (+ Partner if required) |
| **F2** | `f2_product_lead_type` | `LOAN_PRODUCTS` dropdown + Purpose (+ `endUse`) dropdowns, `₹` Amount, read-only Tenure pill, manual `Hot / Warm / Cold` Lead Type dropdown | Explicit Lead Type required; `regClass` derived silently |
| **F3** | `f3_mobile_consent_kyc` | Unified `MobileConsentSection` matching `S1` (`+91` Mobile + Dedupe, two-card `Customer is with me` [DNC checkbox + OTP] vs `Customer is not on desk`), followed by Verification Cards (`DigiLocker` vs `Manual entry`) | On `desk_otp`, DNC + OTP verified; on `remote_link`, queues `/consent/[token]`; DigiLocker requires pull completion |
| **F4** | `f4_customer_details` | Identical layout: Masked Aadhaar, Photo, Name, DOB, Gender, Permanent address (as per Aadhaar) + PIN, Present address + PIN (+ `"Same as permanent address"`), Email | DigiLocker locks identity + permanent address grey & non-editable; Present address & PIN required |
| **F5** | `f5_live_capture` | Camera-only Customer Liveness Selfie (`98.2%` score) with Retake / Accept preview + demo branch GPS fallback | Customer liveness selfie accepted with valid or demo branch GPS lock |
| **F6** | `f6_ownership` | Pre-selected `Myself` card + optional hand-off toggle | Assignee selected |

---

## 3. Shared Primitive & Capture Component Inventory
- **Primitives (`src/components/ui/`):** `StepShell` (56px header, `role="progressbar"`, offline bar, 52px sticky CTA footer), `OptionCard`, `ChipGroup`, `SmoothSelectSheet`, `BottomSheet`, `ModalDialog`, `IndianCurrencyInput`, `OtpInput`, `StatusBadge` (`TemperatureBadge` + `StatusChip`).
- **Domain Steps (`src/components/lead/steps/`):** `MobileConsentSection`, `LoanProductSelector`, `LiveCameraCapture`, `QuickLeadScreens`, `AssistedLeadScreens`.

---

## 4. Open TODOs for Backend Integration
1. **Product Policy Feed (`src/config/loanProducts.ts`)**: Back `LOAN_PRODUCTS` + `PRODUCT_POLICY_META` from credit-policy config API and confirm RBI HFC eligibility flags on `PLOT` (plot-only vs composite timeline) and `STOCK`.
2. **Real-Time Dedupe & Consent Webhook**: Wire `POST /api/v1/leads/dedupe` and `POST /api/v1/consent/link` for `/consent/[token]`.
3. **Auth JWT Role & Officer Workload**: Replace Presenter Bar `activeRole` toggle with session claims and connect `GET /api/v1/officers/workload?branchId=`.
4. **Media & Geo Evidence Upload (`F5`)**: Upload accepted `LiveCapturePhoto` payloads with `lat`, `lng`, `accuracyMeters`, `capturedAt`, `deviceId`, and `mockLocationSuspected` to signed object storage instead of in-memory data URLs.
5. **Background Offline Queue Sync**: Migrate `localStorage` offline queue to IndexedDB + Service Worker Background Sync with idempotency keys.
