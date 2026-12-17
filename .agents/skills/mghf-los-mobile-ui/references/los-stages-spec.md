# LOS Stages, Data Capture and Access Specification

**Product:** Loan Origination System (LOS) for a micro housing-finance NBFC
**Version:** 0.1 draft, 14 Dec 2026
**Scope:** Lead creation to disbursement. Post-disbursement servicing (EMI collection, collections, closure) belongs to the LMS and is out of scope except for the handoff.

---

## 0. How to read this document

### Source tags

Every statement in this document carries one of three tags, so you can tell what is observed from what is proposed.

| Tag | Meaning |
|---|---|
| **[RAHI]** | Observed on the RAHI "Core Lending Platform" demo screens (64 screenshots, read via OCR). Field names and sample values are as seen. |
| **[PROD]** | Observed in the `losprod3` production schema dump (66 tables). |
| **[REC]** | My recommendation for your new build. Not observed anywhere; check against your credit policy and current RBI Directions. |

### Limits of the source material

- RAHI screens were read by OCR. Labels are reliable; some numbers (for example a valuation fee) may be off by a digit. The screen recording (.mov) was not analysed.
- Several RAHI tabs were listed but never opened in the screenshots (for example **Primary Check**, **Field Verification** details, **Mandate**). They are marked "not seen".
- RAHI shows who *performed* each activity in one demo case. It does not show a permission matrix, so every "who can see / who can edit" table below is **[REC]**, informed by those activity owners.
- This is a design aid, not legal or compliance advice. RBI requirements (KYC, key facts statement, fair practices, outsourcing, digital lending) change; confirm each against the current RBI Directions before building.

### Field table columns

| Column | Meaning |
|---|---|
| **Field** | Data item |
| **Input / values** | Input type and the allowed values or format |
| **Req** | **M** mandatory, **O** optional, **C** conditional |
| **Card.** | Cardinality: `1` = one per application, `1/P` = one per party, `N/P` = many per party, `N/A` = many per application |
| **Src** | **U** typed by a user, **S** system-generated, **V** fetched from a vendor/API, **L** lookup from a master |

---

## 1. Roles used in this document

| Code | Role | Notes |
|---|---|---|
| **FSO** | Field Sales Officer / BDM | Sources and owns the customer. RAHI "Sales" department. |
| **BM** | Branch Manager | Oversees a branch's pipeline. |
| **LOP** | Login / Processing Ops | Checks file completeness, raises queries. |
| **CO** | Credit Officer | Does the PD and credit assessment. RAHI "Credit" department. |
| **CH** | Credit Head / Sanctioning authority | Approves by authority level. |
| **RCU** | Risk Containment / Fraud Control Unit | Document and fraud verification (RAHI "FCU"). |
| **LEG** | Legal vendor (advocate) | External, logs in, sees only assigned tasks. |
| **VAL** | Technical valuer vendor | External, logs in, sees only assigned tasks. |
| **DM** | Disbursement Maker | Prepares the disbursement. RAHI "Operations". |
| **DC** | Disbursement Checker | Different person from DM. |
| **ADM** | Admin / IT | Users, masters, configuration. No case decisions. |
| **AUD** | Compliance / Audit | Read-only everywhere, including the audit trail. |
| **CUST** | Customer | Edge only: creates a lead, verifies mobile, gives consent. |

---

## 2. Data capture principles (how an NBFC LOS should capture data)

**P1. The application is the spine; the lead is the pre-case.** A lead is cheap and may never convert. An application is a controlled case with a number, a product, and an audit trail. Convert once, keep the link both ways. **[REC]** (RAHI keeps `Lead ID` on the application "One View"; **[PROD]** has `leads.application_id`.)

**P2. Parties and roles, not copy-pasted tables.** An applicant, co-applicant, guarantor, joint owner or director is a *party* playing a *role* on an application. **[RAHI]** shows `Applicant Type` = Main Borrower / Guarantor on one Applicant list. **[PROD]** instead has six near-identical person tables. **[REC]** one `party` table plus an `application_party` link carrying the role.

**P3. Keep three values for any number that drives a decision.** The user's declared value, the system-computed value, and the final value the underwriter considered. **[RAHI]** does exactly this: Income has `Computed Income`, `Final Income to be considered`, `Underwriter Decision`, `Remarks`; Obligations have `Derived Obligation EMI`, `System Consider Obligation`, `Final Obligation EMI`, `UW Consider Obligation`, `Decision Remarks`. Never overwrite the declared or computed value.

**P4. Every verification is a task with a result.** Trigger date, performer, status, structured answers, a decision (Positive / Negative / Refer), a report file and photos. **[RAHI]** shows Verification IDs (VER1007 Tele, VER1008 PD, VER1009 Reference, VER1011 FCU, VER1013 Legal, VER1014 Technical valuation) each with a `Waive` action. **[REC]** record waivers with reason and approver.

**P5. A document is metadata plus a file, not just a file.** **[RAHI]** capture fields: Document Type, Applicable For (which party or asset), Document Number, Issuance Date, Expiry Date, Number of Pages, Is Verified?, Remarks, Status (Pending / Received), Due Date, uploaded file, plus **Capture**, **Verify** and **Mark as PDD** (post-disbursement document) actions. The file lives in object storage; the database holds the path and these fields.

**P6. Store what vendors return twice.** Keep the raw response (for audit and dispute) and a parsed summary (for screens and rules). Bureau, KYC, AML, bank-statement analysis and e-sign all follow this. **[PROD]** has the raw side but with no consistent summary.

**P7. Consent comes before data pull.** **[RAHI]** shows `Application Consent*` per applicant and `Mobile Verification` before bureau and KYC pulls, and a `Consent` tab in Underwriting (for account-aggregator bank data). Store who consented, to what purpose, when, how (OTP/e-sign), and the version of the consent text.

**P8. Generated documents are frozen snapshots.** KFS, CAM, sanction letter, loan agreement and application form are generated from data at that moment. **[RAHI]** Loan Kit lists KFS, CAM, LOAN_AGREEMENT_LETTER, SANCTION_LETTER, APPLICATION_FORM, each with Language and Download. **[REC]** store the generated file and the data snapshot it was built from, so a later edit cannot silently change what the customer signed.

**P9. Rules and masters are data, not code.** Products and schemes, fee types, document checklists, deviation rules, sanction-condition templates, authority matrix, pincode serviceability. **[RAHI]** has a "Config Studio" and configured deviation codes (MIN_AGE, MAX_AGE, MIN_SALARY and so on).

**P10. Append-only history.** Stage transitions, status changes, assignments, approvals and field edits to regulated data are recorded as new rows, never overwritten. **[RAHI]** Activity Summary shows each activity with owner, department, initiated-on, assigned-on, completion date and time spent.

**P11. Collect the minimum personal data.** **[RAHI]** marks `Religion*` and `Caste*` as mandatory on the Applicant form. **[REC]** do not collect religion or caste unless a specific lending policy or regulation requires it; treat PEP and disability fields as sensitive and optional unless required. Mask Aadhaar everywhere except where a function strictly needs it, never store the full Aadhaar number without a legal basis, and encrypt PAN, bank account numbers and card numbers. **[PROD]** stores `aadhaar_no`, `aadhaar_full` and `card_number` in plain columns; do not copy that.

---

## 3. Access model

Access is decided by four checks, applied on the server on every request (never only in the UI).

| Check | Question | Example |
|---|---|---|
| **Capability** | Does the role allow this action at all? | CO may *recommend*, CH may *approve*. |
| **Scope** | Does the user's scope include this case? | FSO sees own cases; BM sees own branch; CH sees region. |
| **Stage lock** | Is the case currently at the stage where this data is editable? | Income can be edited at Stage 3, not after Stage 5 without a send-back. |
| **Assignment** | Is the task assigned to this user (or their organisation, for vendors)? | A valuer sees only cases with an open valuation task assigned to their firm. |

### Rules

| # | Rule |
|---|---|
| R1 | A user edits a section only while the case is at that section's stage **and** the task is assigned to them. |
| R2 | After a stage is completed, its data becomes read-only. Changes go through a **send-back** to that stage or a controlled **amendment** with reason and approver. |
| R3 | **Maker and checker are different people**, enforced in data (compare user ids), not just the UI. |
| R4 | **Vendors (LEG, VAL)** see only the property and task details they need. They never see income, bureau, full KYC or other parties' data. Their access ends when the task closes. |
| R5 | **Sensitive fields are masked by role.** Aadhaar shows last 4 digits; PAN and bank account numbers show partially except to roles that verify them. |
| R6 | **AUD** has read-only access to everything including the audit trail, and cannot edit any case data. |
| R7 | **CUST** can only create a lead, verify mobile, give consent, and (optionally) see the status of their own lead or application. |
| R8 | Every view of a sensitive document and every export is logged. |
| R9 | Credit-confidential data (scores, deviations, CAM, decision notes) is hidden from FSO until the decision is communicated, as a policy choice. **[REC]** |

### Field visibility classes

| Class | Examples | Who normally sees it |
|---|---|---|
| **Internal-general** | Name, mobile, loan amount, branch, status | All internal roles with scope |
| **Restricted-PII** | Aadhaar, PAN, DOB, bank accounts, card numbers | Roles that verify or process KYC; masked for others |
| **Credit-confidential** | Bureau score, FOIR, deviations, CAM, credit notes | CO, CH, RCU, AUD (FSO only after decision) |
| **Vendor-visible** | Property address, type, area, builder, contact | Assigned LEG / VAL only |
| **Financial-ops** | Disbursement bank details, payout amounts | DM, DC, AUD |

---

## 4. Stage map

### 4.1 The 12 stages

| Stage | Name | RAHI activity / module | Primary owner | Exit gate |
|---|---|---|---|---|
| 0 | Lead | Lead module | FSO / BM / CUST | Qualified, consented, assigned, converted |
| 1 | Application login | `CreateApplication`, `UpdateProductScheme`, `CollectIMD` | FSO | Application created, product set, login fee paid |
| 2 | Parties and KYC | `ApplicationDataEntry` (Applicant), Documents > KYC | FSO + LOP | All parties identified and KYC verified |
| 3 | Income and financial profile | `ApplicationDataEntry` (Applicant financials, References), Underwriting > Financial Statements / Banking | FSO + CO | Income, obligations, banking and references captured |
| 4 | Property and collateral | `ApplicationDataEntry` (Assets, Collateral) | FSO | Property, ownership and cost captured |
| 5 | File completeness | Documents tab, `PreUnderwriting` | LOP | Checklist complete, queries cleared |
| 6 | Verification | Pre Underwriting (Bureau, Dedupe, Rejection Policy), Verification (Field, Tele, Reference, FCU) | RCU + CO | All verifications complete or waived |
| 7 | Legal and technical (vendors) | Valuation (Asset Valuation, Title Search, Legal Verification) | LEG + VAL | Both reports submitted and accepted |
| 8 | PD and credit assessment | `PersonalDiscussion`, Underwriting (One View, Loan Eligibility, Policy Deviation) | CO | Assessment done, recommendation made |
| 9 | Approval | `FinalSanction`, Credit Decision, Sanction Conditions, Pricing | CH | Sanction decision recorded |
| 10 | Sanction and documentation | `SalesAcceptance`, Fee & Payment, Pre Disbursement (Conditions, Loan Kit, Documents, Mandate) | FSO + LOP | Agreement signed, security and mandate in place |
| 11 | Disbursement | `PreDisbursement`, `DisbursementRequest`, Disbursement | DM then DC | Funds released, LMS updated |

**Observed in RAHI demo (case AP00000524):** CreateApplication, CollectIMD and PreUnderwriting were done by **Sales**; PersonalDiscussion and FinalSanction by **Credit**; SalesAcceptance by **Sales**; PreDisbursement and DisbursementRequest by **Operations**. Total times per activity are recorded.

### 4.2 Application statuses

**[RAHI]** statuses seen: **In Progress**, **In Review**, **Post Sanction**, **Ready for Disbursement**. Stages seen: **Credit PD**, **Final Sanction**, **Disbursement Request**, **Application Data Entry**.

**[REC]** keep *status* (a coarse state for dashboards) separate from *stage* (the workflow position):

| Status | Meaning |
|---|---|
| Draft | Created, data entry in progress |
| In Review | With operations, risk or credit |
| Query Raised | Sent back to sales for information |
| On Hold | Paused (customer or internal reason) |
| Approved / Post Sanction | Sanctioned, documentation in progress |
| Ready for Disbursement | All conditions met |
| Disbursed (Partly / Fully) | Money released |
| Rejected | Declined, with reason code |
| Withdrawn / Cancelled | Customer or system closed |

### 4.3 RAHI working screens (for reference)

**Left menu:** Lead, Application Login, Application Worklist, Property Valuation, Legal Verification, Application Queue, Global Search, plus Dashboards and Reports.
**Worklist tabs:** My Task, Claim Application, My Team Task, Reject Queue, My Team Application, Application List.
**Application tabs (top row):** Applicant, Application Summary, Assets, Collateral, Loan Details, Product Setup, Primary Check.
**Application tabs (second row):** Documents, Pre Underwriting, Verification, Valuation, Fee & Payment, Underwriting, Pricing, Pre Disbursement, Disbursement.
**Application tabs (third row):** Loan Details, Office Use, References.
**Dashboard widgets:** month and branch-wise application count, branch-wise sanctioned loan amount, status-wise application count.

---
## Stage 0: Lead

**Purpose:** capture a prospective borrower cheaply, verify the mobile number, record consent, screen for duplicates, assign an owner, and track follow-ups until the lead is converted or dropped.

**Sources:** [RAHI] Lead module (Lead Details, Prospect Details, Documents, Follow Up). [PROD] `leads`, `vendor_leads`, `mobile_otp_verifications`, `assignments`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C0.1 | Source captured | Channel and source user recorded |
| C0.2 | Mobile verified | OTP verified for the prospect's mobile |
| C0.3 | Consent recorded | Consent to contact and to checks stored |
| C0.4 | Duplicate check done | Matches on mobile / PAN shown and resolved |
| C0.5 | Owner assigned | Branch and owner set |
| C0.6 | Pre-qualification | Serviceable pincode, basic eligibility |
| C0.7 | Conversion decision | Converted to application, or dropped with reason |

### 0.1 Lead details (1 per lead)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Lead ID | Auto number (RAHI sample `LO0000000102`) | S | 1 | S |
| Full name | Text | M | 1 | U |
| Mobile number | +91 and 10 digits, OTP-verified | M | 1 | U |
| Loan amount (expected) | Rupees, numeric | M | 1 | U |
| Loan purpose | Dropdown: First Home Purchase, Second Home, Home Construction, others per product | M | 1 | L |
| Sourcing branch | Lookup of branches | M | 1 | L |
| Sourcing type | Dropdown: Branch, Field, Partner/DSA, Web/App, Referral, Campaign **[REC]** | M | 1 | L |
| Sourcing partner | Lookup | C (partner leads) | 1 | L |
| Source user | Lookup of staff | M | 1 | L |
| Sales promotion code | Text | O | 1 | U |
| Lead status | New, Contacted, Qualified, Follow-up, Converted to Application, Dropped **[REC]** (RAHI shows "Converted to Application" as a follow-up feedback option) | M | 1 | S |

### 0.2 Prospect details (1 per lead)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Gender | Male, Female, Other | M | 1 | U |
| Marital status | Single, Married, Widowed, Divorced | M | 1 | U |
| Occupation | Salaried, Self-employed professional, Self-employed business, other | M | 1 | L |
| Current address | Line 1, line 2, locality, landmark | M | 1 | U |
| Current address pincode | 6 digits, validated against pincode master | M | 1 | U |
| City, state | Auto-filled from pincode | M | 1 | L |
| Approximate monthly income | Numeric (for pre-qualification only) **[REC]** | O | 1 | U |

### 0.3 Lead documents (many per lead)

**[RAHI]** "Add Lead Document" with a Document Group dropdown.

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Document group | PAN, Driving License, Bank Statement, Property Photo, Residence Photo, Business Photo, Property Deed, Revenue Record, Udyam, Salary Slip, Bureau report, Other | M | N/A | L |
| Document name | Text | O | N/A | U |
| File | Upload (image/PDF), stored in object storage | M | N/A | U |
| Status | Pending, Uploaded | M | N/A | S |
| Updated date, remarks | Date, text | O | N/A | S/U |

### 0.4 Follow-ups (many per lead)

**[RAHI]** "Add Follow-up" form; list shows Contacted Person, Contacted By, Date, Feedback Category, Feedback Code, Remarks, Next Follow-up Action, Next Action Date.

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Contacted by | Staff lookup | M | N/A | L |
| Contacted person | Prospect or related person | M | N/A | L |
| Mode of follow-up | Call, Visit, SMS/WhatsApp, Email **[REC]** | M | N/A | L |
| Date, time of follow-up | Date, time | M | N/A | U |
| Feedback category, feedback code | Two-level dropdown (for example Interested, Not reachable, Not interested, Converted to Application) | M | N/A | L |
| Remarks | Text | O | N/A | U |
| Next follow-up action, next action date | Dropdown, date | C | N/A | L/U |

### 0.5 Consent and duplicate check

| Item | What is stored | Card. |
|---|---|---|
| OTP verification | Mobile, OTP hash/result, timestamp, attempts, channel | N/A |
| Consent | Purpose (contact, KYC, bureau), text version, timestamp, method | N/A |
| Dedupe result | Match keys (mobile, PAN, Aadhaar last 4 and DOB), matched lead/application ids, outcome (new / link / block) | N/A |

### Generates

- Lead ID, OTP verification record, consent record
- Dedupe result and a duplicate flag on the lead
- Assignment record (branch, owner, date)
- Follow-up timeline, reminders for next action dates
- On conversion: an **Application number** and a back-link from lead to application

### Who can see and edit (Stage 0) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Own leads | Create, edit own lead, add follow-ups and documents, convert |
| BM | All leads in branch | Quick-create lead, reassign, edit, convert |
| LOP | Leads in scope | View only, plus dedupe resolution |
| CO, CH | Converted leads' summary only | None |
| ADM | Masters only | Configure sources, feedback codes, pincodes |
| AUD | All | None |
| CUST | Own submitted lead status | Create lead, verify mobile, give consent |
| LEG, VAL | None | None |

**Exit gate:** lead converted, or marked Dropped with reason.

---

## Stage 1: Application login

**Purpose:** turn a qualified lead into a controlled application, fix the product and loan request, and collect the login fee or initial money deposit.

**Sources:** [RAHI] activities `CreateApplication`, `UpdateProductScheme`, `CollectIMD`; tabs Loan Details, Product Setup, Application Summary, Fee & Payment. [PROD] `applications`, `payment_details`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C1.1 | Application created | Unique application number issued, linked to lead |
| C1.2 | Product and scheme set | Product, scheme and asset class chosen |
| C1.3 | Loan request captured | Amount, tenure, frequency, purpose entered |
| C1.4 | Login fee collected | IMD / login fee paid and receipted |
| C1.5 | Consents in place | Application consent per party, mobile verified |

### 1.1 Application header (1 per application)

**[RAHI] "One View"** shows these fields.

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Application number | Auto (sample `AP00000524`) | S | 1 | S |
| Application reference number | Text | O | 1 | U/S |
| Lead ID | Link to lead | M | 1 | S |
| Loan type | Home Loan, Loan Against Property, others per product | M | 1 | L |
| Application type | New, Top-up, Balance transfer **[REC]** | M | 1 | L |
| Application creation date | Date | S | 1 | S |
| Sourcing branch, sourcing type, partner, source user | As Stage 0 | M | 1 | L |
| Current stage, status, current owner | Enum, enum, user | S | 1 | S |
| CIF / customer id | Created once KYC is verified | C | 1/P | S |

### 1.2 Loan details (1 per application; the RAHI "Loan Details" section)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Credit facility type | Term Loan (RAHI sample) | M | 1 | L |
| Requested loan amount | Rupees (sample ₹50,00,000) | M | 1 | U |
| Installment frequency | Monthly (sample) | M | 1 | L |
| Number of installments | Integer (sample 72) | M | 1 | U |
| Tenor in months | Derived from installments (72) | S | 1 | S |
| Rate option / ROI type | Fixed (sample); Floating if product allows | M | 1 | L |
| Loan purpose | First Home Purchase, Second Home, Home Construction | M | 1 | L |
| Loan ID | Auto (sample `LRQ000000000756`) | S | 1 | S |

### 1.3 Product setup (1 per application; "Product Setup" tab, not opened in screenshots)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Product | Home Loan - NEW (RAHI sample) | M | 1 | L |
| Scheme / eligibility program | For example `HL_SAL` (salaried), a self-employed program | M | 1 | L |
| Amortization method | Reducing Balance (sample) | M | 1 | L |
| Amortization variation, impact | Normal (sample) | M | 1 | L |
| BPI (broken-period interest) recovery method | Deduct from Disbursement (sample) | M | 1 | L |

### 1.4 Login fee / IMD (many per application)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Fee type | Application Login Fee (sample ₹4,999) | M | N/A | L |
| Amount (base, tax, total) | Rupees | M | N/A | S |
| Payment mode | Cash, UPI, Cheque, Online | M | N/A | L |
| Paid amount, status | Numeric, Paid / Pending / Waived | M | N/A | S/U |
| Reference / receipt number | Text, generated | M | N/A | S |

### Generates

- Application number, Loan ID, link back to the lead
- Fee receipt for the login fee
- Initial task: data entry assigned to the owner (FSO)
- Activity log entry `CreateApplication`, `CollectIMD` with times and owner

### Who can see and edit (Stage 1) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Own applications | Create application, set product and loan request, collect fee |
| BM | Branch applications | Same, plus reassign |
| LOP | Applications in scope | View, correct non-financial header data |
| CO, CH | When the case reaches them | None at this stage |
| ADM | Masters | Products, schemes, fee masters |
| AUD | All | None |
| CUST, LEG, VAL | None | None |

**Exit gate:** application created, product and loan request set, login fee paid, consents recorded.

---

## Stage 2: Parties and KYC

**Purpose:** identify every person or entity attached to the loan, with their role, and verify identity.

**Sources:** [RAHI] Applicant tab; Documents > Pre-Sanction > KYC ("Digital KYC"); Documents > Application (Mobile Verification, Application Consent). [PROD] `co_applicants`, `application_guarantors`, `application_joint_owners`, `family_members`, `business_members`, `company_directors`, `user_kyc_details`, `business_kyc_details`, `address_details`, `ckyc_data`, `aml_response`, `crime_response`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C2.1 | Party list complete | At least one main borrower; roles assigned |
| C2.2 | Personal data complete | Mandatory fields filled for each party |
| C2.3 | Identity documents captured | PAN and one address proof per party, as the product requires |
| C2.4 | KYC verified | PAN, Aadhaar (masked) and CKYC checked |
| C2.5 | Screening clear | AML / sanctions / adverse-media outcome recorded |
| C2.6 | Consent and mobile verification | Per party |

### 2.1 Party (1 record per person or entity, linked to the application with a role)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Party type | Individual, Non-individual (entity) | M | 1/P | L |
| Applicant role on this application | Main Borrower, Co-applicant, Guarantor, Joint property owner, Director/Partner (RAHI shows Main Borrower and Guarantor) | M | 1/P | L |
| Relationship to main borrower | Husband, Wife, Father, Mother, Son, Daughter, Brother, Sister, Other (RAHI sample "Husband") | C | 1/P | L |
| Is financial borrower? | Yes / No (RAHI "Is Financial Borrower?") | M | 1/P | U |
| Is registered under GST? | Yes / No | C | 1/P | U |
| Full name | Text, as per PAN | M | 1/P | U |
| Father's name, mother's name, mother's maiden name | Text (RAHI Applicant form) | M | 1/P | U |
| Date of birth | Date, age auto-calculated | M | 1/P | U |
| Gender, marital status | Dropdowns | M | 1/P | L |
| Spouse name | Text | C (married) | 1/P | U |
| Educational qualification | Graduate, Post-graduate, Below graduate, others (RAHI sample "Graduate") | M | 1/P | L |
| Nationality, residential status | Indian; Resident Indian / NRI | M | 1/P | L |
| Total number of dependants, dependants who are children | Integers | M | 1/P | U |
| Mobile, email | 10 digits OTP-verified; email optional | M / O | 1/P | U |
| Preferred language | Dropdown (for communication and KFS) | M | 1/P | L |
| Politically exposed person? | Yes / No (for AML) | M | 1/P | U |
| Disability / impairment | Yes / No **[REC]** optional, only if policy requires | O | 1/P | U |
| Risk category | Low, Medium, High (system or user) | M | 1/P | S |
| Religion, caste | **Not recommended.** RAHI marks both mandatory; keep out unless a policy or regulation requires them. | O | 1/P | U |

### 2.2 Addresses (many per party)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Address type | Current, Permanent, Office/Business, Property (see Stage 4) | M | N/P | L |
| Line 1, line 2, locality, landmark | Text | M | N/P | U |
| Pincode | 6 digits, validated | M | N/P | U |
| City, state | Auto from pincode | M | N/P | L |
| Residence ownership | Owned, Rented, Parental, Company-provided | M | N/P | L |
| Years at address | Number | M | N/P | U |

### 2.3 KYC documents (many per party) — [RAHI] Documents > KYC > "Digital KYC"

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Applicant | Pick from party list | M | N/P | L |
| Document | Personal PAN* (marked mandatory), Aadhaar, Voter ID, Passport, Driving licence, Utility bill, others per KYC policy | M | N/P | L |
| Document number | Text; PAN format validated; Aadhaar stored masked | M | N/P | U |
| Issuance date, expiry date | Dates | C | N/P | U |
| Number of pages | Integer | O | N/P | U |
| Is verified? | Yes / No | M | N/P | U/V |
| Remarks | Text | O | N/P | U |
| File | Upload, or **Capture** via camera | M | N/P | U |
| Status | Pending, Received (RAHI) | M | N/P | S |
| Updated by, date and time | System | S | N/P | S |

### 2.4 Verification results (many per party, system-fetched)

| Check | Stored | Src |
|---|---|---|
| PAN verification | Name match, status | V |
| Aadhaar / e-KYC | Masked number, name, DOB, address, photo | V |
| CKYC lookup | CKYC number, match, raw response | V |
| AML / sanctions / PEP screening | Hit or no hit, list, raw response | V |
| Adverse / criminal record check | Result, report file | V |
| Mobile verification | OTP result (RAHI "Verify Mobile Number") | V |
| Application consent | Per party (RAHI "Application Consent*"), who and when | U |

### 2.5 Non-individual parties (conditional)

For a business or company borrower: entity name, constitution (proprietorship, partnership, private limited), registration numbers (GST, Udyam, CIN), incorporation date, registered and operating address, and directors or partners each as a party with role and shareholding. [PROD] `business_kyc_details`, `company_directors`.

### Generates

- Party records and role links, CIF number once KYC passes
- KYC and AML verification records with raw responses
- Masked identity summary for display
- Flags: PEP, AML hit, KYC mismatch
- Tasks for any rejected or missing document

### Who can see and edit (Stage 2) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Own cases, masked identity | Create and edit parties, upload documents |
| BM | Branch, masked | View, reassign |
| LOP | Full identity for KYC | Edit and verify KYC fields, reject documents |
| RCU | Documents and screening results | Mark documents verified or flagged |
| CO, CH | Masked identity, screening results | None |
| AUD | All | None |
| ADM | None (masters only) | KYC document master |
| CUST | Own consent only | Give consent |
| LEG, VAL | None | None |

**Exit gate:** every party has KYC verified and screening outcome recorded.

---

## Stage 3: Income and financial profile

**Purpose:** capture how each earning party makes money, what they owe, how their bank accounts behave, and who can vouch for them. This is the core of the credit file in micro housing finance, where income is often informal.

**Sources:** [RAHI] Applicant tab ("Professional Details", "Declared Financial Details"), Underwriting > Financial Statements, DSCR Calculations, Obligation, Banking, Consent; Documents > Income; References tab. [PROD] `employer_details`, `salary_details`, `business_income_details`, `application_incomes`, `application_expenses`, `application_assets`, `application_liabilities`, `application_bank_details`, `application_borrowing_details`, `application_cc_details`, `application_references`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C3.1 | Occupation and employer or business captured | Per earning party |
| C3.2 | Declared income and expenses captured | Monthly figures per party |
| C3.3 | Financial statements entered | Salary months or business years, as per profile |
| C3.4 | Income documents received | Bank statements, salary slips, ITR, business proof |
| C3.5 | Existing obligations listed | From declaration and bureau |
| C3.6 | Bank analysis done | Account aggregator or statement analysis run |
| C3.7 | References captured | At least the minimum number per policy |

### 3.1 Professional details (1 per earning party) — [RAHI] Applicant tab

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Occupation | Salaried, Self Employed Professional, Self Employed Non-Professional, Retired, Homemaker, Other (RAHI sample "Self Employed Professional") | M | 1/P | L |
| Is earner? | Yes / No | M | 1/P | U |
| Profession | For professionals, for example Doctor (RAHI sample) | C | 1/P | L |
| Employer / business / company name | Text (RAHI sample "SAI CLINIC") | M | 1/P | U |
| Business or employment type | Proprietorship, Partnership, Pvt Ltd, Government, Private | C | 1/P | L |
| Current experience (years, months), total experience | Numbers | M | 1/P | U |
| Number of employees | Integer | C (business) | 1/P | U |
| Date of commencement of business | Date | C (business) | 1/P | U |
| Employer / business address, phone | Text | M | 1/P | U |

### 3.2 Declared financial details (1 per earning party) — [RAHI]

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Monthly net income | Rupees (sample ₹4,00,000) | M | 1/P | U |
| Monthly other income | Rupees (sample ₹50,000) | O | 1/P | U |
| Monthly net obligation | Rupees (sample ₹2,25,000) | M | 1/P | U |
| Monthly net expenses | Rupees (sample ₹60,000) | M | 1/P | U |
| Yearly turnover | Rupees (sample ₹1,00,00,000) | C (business) | 1/P | U |
| Yearly net profit | Rupees (sample ₹48,00,000) | C (business) | 1/P | U |

### 3.3 Financial statements (many per party) — [RAHI] Underwriting > Financial Statements

**Salaried model:** enter *Number of Months* (sample 2), *Latest Year*, *Latest Month*, then a column per month.

| Field | Input / values | Req | Card. |
|---|---|---|---|
| Basic pay (+) | Rupees | M | N/P (per month) |
| Variable pay (+) | Rupees | O | N/P |
| Reimbursement (+) | Rupees | O | N/P |
| Other component (+) | Rupees | O | N/P |
| Cash component (+) | Rupees | O | N/P |
| Gross monthly income | Calculated | S | N/P |
| Total deductions (-) | Rupees | O | N/P |
| Net monthly income | Calculated | S | N/P |
| Annual bonus, annual other income | Rupees | O | 1/P |

**Business model:** enter *Number of Years* (sample 2) and *Latest Year*, then a column per year.

| Field | Input / values | Req | Card. |
|---|---|---|---|
| Sales / gross receipts: bank account (+) | Rupees (sample ₹10,00,00,000) | M | N/P (per year) |
| Sales / gross receipts: cash (+), other (+) | Rupees | O | N/P |
| Total gross business income / turnover | Calculated | S | N/P |
| Raw materials consumed (+), other direct costs, overheads, depreciation, taxes, net profit | Rupees; the detailed P&L lines vary by business type | O | N/P |

A DSCR calculation (debt service coverage) is then produced from these ([RAHI] "DSCR Calculations" tab).

### 3.4 Income documents (many per party) — [RAHI] Documents > Income

| Field | Input / values | Req | Card. |
|---|---|---|---|
| Profile bucket | Individual Salaried, Self-employed, Business entity (RAHI shows "Individual Salaried - Income Docs") | S | 1/P |
| Document type | Bank Statement, Salary Slip, ITR, Form 16, GST returns, Business proof, Udyam | M | N/P |
| Due date | Date (sample 08 Jan 2027) | S | N/P |
| Status, status details | Pending, Received | S | N/P |
| Document number, issue/expiry date, pages, is verified, remarks | As in 2.3 | O | N/P |

### 3.5 Existing obligations (many per party) — [RAHI] Underwriting > Obligation

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Applicant name | Party | M | N/P | L |
| Account number | Masked (for example XXXX) | M | N/P | V/U |
| Account type | Personal Loan, Credit Card, Home Loan, Auto Loan, Gold Loan, other | M | N/P | V/U |
| Loan amount / limit | Rupees | M | N/P | V/U |
| Derived obligation EMI | Rupees, from bureau | S | N/P | V |
| System consider obligation for eligibility | Yes / No | S | N/P | S |
| Final obligation EMI | Rupees, user-adjustable | M | N/P | U |
| UW consider obligation | Yes / No | M | N/P | U |
| Decision remarks | Text | O | N/P | U |
| Is secured? | Yes / No | M | N/P | U |

The same list is used by the Stage 8 eligibility calculation.

### 3.6 Bank accounts and analysis (many per party) — [RAHI] Underwriting > Banking

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Account details | Bank, account number (masked), type, IFSC, since when | M | N/P | U |
| Source of statement | Account Aggregator (RAHI "Account Aggregator Details", "Fetch Reports", "Download Analysis"), uploaded PDF, or manual | M | N/P | U/V |
| Consent for account aggregator | Per party (RAHI "Consent" tab) | M | N/P | U |
| Analysis metrics | Average, min and max EOD balance; total and min/max credit and debit amounts; credit-to-debit ratio; variance and standard deviation of balance; credits and debits in last 90, 180, 270 days; surplus amount; EMI and salary patterns; frequent credits | S | N/P | V |
| Analysis workbook | Downloadable file with sheets EOD Balances, Monthly Analytics, Weekly Analytics, Salary Analytics, Frequent Credits, EMI (RAHI) | S | N/P | V |
| Cheque bounces, limit utilisation | Counts and ratios | S | N/P | V |

### 3.7 References (many per application) — [RAHI] References tab

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Reference name | Text (sample "BIPIN") | M | N/A | U |
| Reference type | Neighbour, Relative, Friend, Colleague, Business associate | M | N/A | L |
| Mobile number | 10 digits | M | N/A | U |
| Email | Email | O | N/A | U |
| Address (line 1, line 2, locality, landmark, pincode, city, state) | Text and lookups | M | N/A | U |
| Relationship, since (years) | Text, number | M | N/A | U |

### 3.8 Other financial facts (optional, many per party) **[PROD]**

Assets and liabilities (savings, gold, vehicles), insurance policies, credit cards, and household expenses. **[REC]** capture only what feeds a credit rule; avoid collecting data that is never used.

### Generates

- Normalised income per party (declared, computed, final) feeding Stage 8
- Obligation list with system and final EMI, feeding FOIR
- Bank-analysis metrics and downloadable analysis workbook
- DSCR figures (business profiles)
- Document tasks and reminders for missing income proofs
- Reference verification tasks for Stage 6

### Who can see and edit (Stage 3) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Own cases | Declared figures, financial statements, references, upload income documents |
| BM | Branch | View |
| LOP | Full | Correct data entry errors, mark documents received |
| CO | Full | Edit computed and final values with reason (the *final income* and *final obligation* columns); cannot edit declared values |
| CH | Full | None |
| RCU | Documents | Mark verified or flagged |
| AUD | All | None |
| CUST, LEG, VAL | None | None |

**Exit gate:** income, obligations, bank analysis and references captured for every earning party.

---
## Stage 4: Property and collateral

**Purpose:** identify the property being financed or mortgaged, its owners, its cost, and how the purchase is funded.

**Sources:** [RAHI] Assets tab (Asset Selection), Collateral tab (not opened), Underwriting > One View > Asset Details and Property Details. [PROD] `address_details` (property rows), `application_collateral_details`, `application_property_costs`, `application_joint_owners`, `application_legal_details`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C4.1 | Asset selected | Asset class, type, sub-type, price entered |
| C4.2 | Property address complete | Full address with pincode and RERA/unit details |
| C4.3 | Owners identified | Every owner is a party with a role |
| C4.4 | Cost and funding captured | Property cost, own contribution, loan share |
| C4.5 | Seller / builder captured | Name and bank details for payout |
| C4.6 | Property documents requested | Per the property-type checklist |

### 4.1 Asset (usually 1, can be many) — [RAHI] Assets > Asset Selection

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Asset ID | Auto (sample `AST000000000311`) | S | N/A | S |
| Asset class | Fresh Purchase (sample); Resale, Construction, Extension/Improvement, Plot + Construction **[REC]** | M | N/A | L |
| Asset type | Residential (sample), Commercial, Mixed | M | N/A | L |
| Asset sub-type | Row House (sample), Flat/Apartment, Independent House, Plot | M | N/A | L |
| Asset count | Integer (sample 1) | M | N/A | U |
| Asset price / declared value | Rupees (sample ₹1,00,00,000) | M | N/A | U |
| Market valuation | Rupees; filled by Stage 7 valuation | S | N/A | V |

### 4.2 Property details (1 per asset)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Property name / project / builder | Text (RAHI sample builder "LODHA BUILDERS") | M | 1 | U |
| RERA number | Text | C | 1 | U |
| Unit number, floor, block | Text | M | 1 | U |
| Address (lines, locality, landmark, pincode, city, state) | Text and lookups | M | 1 | U |
| Land type | Freehold, Leasehold, Agricultural-converted, Gram panchayat, etc. **[REC]** | M | 1 | L |
| Nature of property documents | Sale deed, Allotment letter, Agreement to sell, Gift deed, Inheritance, etc. | M | 1 | L |
| Nature of acquisition | Allotment from Builder/Developer, Purchase from owner, Inheritance, Gift (RAHI legal form option "Allotment from Builder/Developer") | M | 1 | L |
| Area (built-up, carpet, plot) with unit | Numbers | M | 1 | U |
| Property age, construction stage | Years; Ready, Under construction (% complete) | M | 1 | U |
| Occupancy | Self-occupied, Let out, Vacant | M | 1 | L |
| Is security? | Yes / No (mortgaged to the lender) | M | 1 | U |

### 4.3 Ownership (many per property)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Owner | Link to a party, or a new party | M | N/A | L |
| Ownership share | Percent | M | N/A | U |
| Relationship to borrower | Dropdown | M | N/A | L |
| Joint owner is also co-applicant? | Yes / No (policy often requires owners to be co-applicants) | M | N/A | U |

### 4.4 Cost and funding (1 per property) **[PROD]** `application_property_costs`

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Agreement value / property cost | Rupees | M | 1 | U |
| Stamp duty and registration | Rupees | M | 1 | U |
| Other costs (maintenance deposit, parking, GST) | Rupees | O | 1 | U |
| Total cost of acquisition | Calculated | S | 1 | S |
| Own contribution / down payment | Rupees | M | 1 | U |
| Source of own contribution | Savings, Sale of property, Gift, Other | M | 1 | L |
| Requested loan share | Calculated | S | 1 | S |
| LTV requested | Calculated percent | S | 1 | S |

### 4.5 Seller / beneficiary (many per property)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Beneficiary name | Text (RAHI payout beneficiary "Lodha Group") | M | N/A | U |
| Beneficiary type | Main Party (RAHI), Builder, Seller, Customer, Third party | M | N/A | L |
| Bank account number, IFSC, bank name | Encrypted, validated | M | N/A | U |
| Payout basis | Full, Staged (construction-linked) | M | N/A | L |

### 4.6 Collateral (other than the financed property)

**[RAHI]** has a separate **Collateral** tab (not opened). **[REC]** use the same asset and ownership structure with a flag for "additional security".

### Generates

- Asset record(s), property record, owner links
- LTV requested and total cost of acquisition
- A dynamic **document checklist** for the property type (feeds Stage 5)
- Valuation and legal task templates (created at Stage 7)

### Who can see and edit (Stage 4) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Own cases | Create and edit property, owners, costs |
| BM | Branch | View |
| LOP | Full | Correct data, verify against documents |
| CO, CH | Full | None |
| LEG, VAL | Only the property block of an *assigned task* (address, type, area, builder, contact) | None |
| AUD | All | None |

**Exit gate:** property, owners, cost and funding captured and consistent with the loan request.

---

## Stage 5: File completeness

**Purpose:** a structured hand-off from sales to operations. Confirm every required document and field is present and legible before the case spends money on checks.

**Sources:** [RAHI] Documents tab (Pre-Sanction: KYC, Income, Application; Pre-Disbursement; Post-Disbursement), "Primary Check" tab (not opened), `PreUnderwriting` activity. [PROD] `uploads`, `application_comments`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C5.1 | Checklist generated | Required documents listed per applicant profile and property type |
| C5.2 | All mandatory documents received | Each is Received, not Pending |
| C5.3 | Quality review passed | Legible, unexpired, matches entered data |
| C5.4 | Queries closed | Every query to sales has a response |
| C5.5 | Primary check done | Basic sanity and policy-eligibility screen passed |
| C5.6 | Submitted for underwriting | Case moves out of data entry |

### 5.1 Document checklist (many per application) — [RAHI]

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Stage group | Pre-Sanction, Pre-Disbursement, Post-Disbursement (RAHI tabs) | S | N/A | S |
| Sub-group | KYC, Income, Application, Property, Legal | S | N/A | S |
| Applicable for | Party or asset | S | N/A | S |
| Document type | From the master | S | N/A | L |
| Mandatory | Yes / No | S | N/A | L |
| Due date | Date | S | N/A | S |
| Status | Pending, Received, Waived, Rejected | M | N/A | S/U |
| Verified by, verified on | User, time | S | N/A | S |
| Mark as PDD | Post-disbursement document, deadline | C | N/A | U |

### 5.2 Application documents

| Document | Stored |
|---|---|
| Mobile verification | Result and time per party (RAHI "Verify Mobile Number") |
| Application consent | Per party, who/when (RAHI "Application Consent*") |
| Signed application form | File, date |
| Declarations | Text of declaration and acceptance |

### 5.3 Queries (many per application) **[PROD]** `application_comments`, **[REC]** structured

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Raised by, raised to | Users or roles | M | N/A | S |
| Section | Which form section | M | N/A | L |
| Query text | Text | M | N/A | U |
| Status | Open, Answered, Closed | M | N/A | S |
| Response, responded by, date | Text, user, time | C | N/A | U |

### 5.4 Primary check (1 per application) — tab seen, contents not captured

**[REC]** a rules-based screen: serviceable pincode, minimum and maximum age at maturity, minimum income, loan amount and tenure within product limits, no blocked profile.

### Generates

- Completed checklist and "file complete" flag
- Query history
- Hand-off event: ownership moves from sales to processing/credit (RAHI `PreUnderwriting`)
- Time stamps feeding turnaround dashboards

### Who can see and edit (Stage 5) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Own cases | Upload, respond to queries |
| BM | Branch | View |
| LOP | Full | Mark documents received/rejected/waived (with reason), raise queries, submit |
| CO, CH, RCU | Full | View only |
| AUD | All | None |

**Exit gate:** all mandatory documents received, queries closed, submitted.

---

## Stage 6: Verification

**Purpose:** independently confirm that the customer, the documents and the declared facts are genuine.

**Sources:** [RAHI] Pre Underwriting (Bureau, Rejection Policy, Dedupe), Verification (Field, Tele, Personal Discussion, Reference, FCU). [PROD] `bureau_details`, `cygnet_response`, `api_logs`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C6.1 | Bureau pulled | For every party, with consent |
| C6.2 | Rejection policy run | Hard-stop rules evaluated |
| C6.3 | Dedupe resolved | Matched applications reviewed |
| C6.4 | Field verification | Residence and business visits done |
| C6.5 | Tele verification | Calls done per party |
| C6.6 | Reference verification | Each reference contacted |
| C6.7 | FCU / document verification | Documents screened or sampled |

### 6.1 Bureau (1 or more per party) — [RAHI] Pre Underwriting > Bureau

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Applicant | Party | M | N/P | L |
| Bureau | CHM - CRIF High Mark, Equifax, CIBIL, Experian (RAHI shows CRIF and Equifax) | M | N/P | L |
| Action | Fetch / View report | M | N/P | U |
| Score, enquiries, DPD history, accounts | Parsed fields | S | N/P | V |
| Raw report | File/JSON in object storage | S | N/P | V |
| Fetched by, date and time | System | S | N/P | S |

### 6.2 Rejection policy (1 evaluation per run) — [RAHI]

| Field | Stored |
|---|---|
| Rule code, description, applies to, result (Pass / Reject / Refer), inputs used | Every run, with the rule version |

### 6.3 Dedupe (1 evaluation per run) — [RAHI] Pre Underwriting > Dedupe

| Field | Stored |
|---|---|
| Applicant | Party checked |
| Matched applications | Application number, status (In Review, Ready for Disbursement), stage (Final Sanction, Disbursement Request, Credit PD), sourcing branch, date, **matched logic** (for example PAN) |
| Decision | Proceed, Link to existing customer, Reject as duplicate, with remarks |

### 6.4 Verification tasks — one list per verification type; **[RAHI]** columns: Verification ID, Verification Name, Trigger Date, Applicant Name, Applicant Type, Address Type or Reference, Status, Waive

**Common fields for all types**

| Field | Input / values | Card. |
|---|---|---|
| Verification ID | Auto (VER1007 and so on) | N/A |
| Type | Field, Tele, Personal Discussion, Reference, FCU Document | N/A |
| Trigger date | Date | N/A |
| Subject | Party, reference or asset | N/A |
| Assigned to | User or vendor | N/A |
| Status | Pending, Completed, Waived | N/A |
| Waiver | Reason and approver | C |
| Result | Positive, Negative, Refer **[REC]** (RAHI sample "Positive") | 1 |
| Remarks | Text (RAHI sample "APPROVED") | 1 |
| Report file, verification photos | Uploads | N/A |

**Field verification** (residence and business): address type (Residence / Business), visit date and time, GPS location and distance from declared address **[REC]**, person met and relation, premises ownership, neighbourhood feedback, business activity observed, stock and employees seen, photos. *Not opened in the screenshots.*

**Tele verification:** call date and time, number called, person reached, questions asked and responses (employment, income, loan purpose), result.

**Reference verification** (per reference, [RAHI] sample "DINESH, Neighbour"): reference name and type, relationship confirmed, years known, opinion of the borrower, result.

**FCU document verification** ([RAHI]): per document, *Applicable for*, *Image*, *FCU Verification Method* (**Screening** or **Sampling**), *Status* (for example Satisfactory), *Remarks*; plus a decision with *Verification Result* (Positive), *Remarks*, uploaded report and photos.

### Generates

- Bureau reports and parsed scores per party
- Dedupe and rejection-policy results with rule versions
- One verification record per task with decision, report and photos
- Fraud flags and risk notes feeding the credit decision
- Tasks created automatically from rules (for example "trigger field visit for self-employed")

### Who can see and edit (Stage 6) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Task status only | Complete field/tele tasks assigned to them, upload photos |
| BM | Branch status | Reassign tasks |
| LOP | Full | Trigger bureau, run dedupe, trigger tasks |
| RCU | Full | Complete FCU tasks, flag documents, waive with approval |
| CO | Full (bureau scores, results) | Review; may request re-verification |
| CH | Full | View |
| AUD | All | None |
| CUST | None | None |

**Exit gate:** bureau pulled, dedupe resolved, and every triggered verification Completed or Waived.

---

## Stage 7: Legal and technical (vendor tasks)

**Purpose:** confirm that the property has clear title and is worth what is claimed. These are done by outside vendors who log into the LOS.

**Sources:** [RAHI] Valuation tab (Asset Valuation, Title Search Verification, Legal Verification), left menu "Property Valuation" and "Legal Verification". [PROD] `assignments` (thin), `application_legal_details`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C7.1 | Tasks assigned | Legal and valuation tasks sent to empanelled vendors with due dates |
| C7.2 | Valuation submitted | Technical valuation report received |
| C7.3 | Title search done | Title search verification recorded |
| C7.4 | Legal opinion submitted | Legal verification form and report received |
| C7.5 | Reports reviewed | Credit accepts or raises a query |
| C7.6 | Vendor fee recorded | Fee and invoice status |

### 7.1 Vendor task (1 per type per property) — [RAHI] columns: Valuation ID / Verification ID, Name, Trigger Date, Asset Details, Status, Waive

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Task ID | VER1013 (Legal Document Verification), VER1014 (Technical Valuation) | S | N/A | S |
| Task type | Technical valuation, Title search, Legal verification | M | N/A | L |
| Assigned vendor organisation, vendor user | Lookup of empanelled vendors | M | N/A | L |
| Trigger date, due date | Dates | M | N/A | S |
| Property reference | Asset description (RAHI sample "LODHA BUILDERS 12") | S | N/A | S |
| Status | Requested, Accepted, In Progress, Submitted, Query Raised, Accepted by Credit, Closed, Waived | M | N/A | S |
| Vendor fee, invoice reference, payment status | Rupees, text, status **[REC]** | O | N/A | U |

### 7.2 Legal verification form (1 per legal task) — [RAHI] fields seen

| Section | Field | Input / values |
|---|---|---|
| Summary | Applicant name, asset class, type, sub-type | Pre-filled |
| Property | Address lines, locality, landmark, pincode, city, **RERA number**, **unit number** | Text |
| Title documents | Mutation document verified | Yes / No |
| | Land revenue receipts | Yes / No |
| | Property tax payment proof | Yes / No |
| | Description of property | Text |
| | Land type | Dropdown |
| | Nature of documents | Dropdown |
| | Name of vendor / donor | Text |
| | Name of donee / vendee | Text |
| | Nature of acquisition of property | Allotment from Builder/Developer, Purchase, Inheritance, Gift, others |
| Encumbrances | Encumbrance in respect of property offered as security | Yes / No |
| | Any subsisting charge on the property? | Yes / No |
| | Any local laws which may affect title? | Yes / No |
| | Whether Khata stands in the name of the owner(s)? | Yes / No |
| | Khata details | Text |
| | Owner(s) paid tax and maintenance up to date? | Yes / No |
| Opinion | Precautions recommended | Text |
| | Description of searches carried out by advocate | Text |
| Supporting documents | Document, applicable for, image, status, remarks | List, for example Proof of Down Payment, Estimation from valuer or builder, each Satisfactory / Unsatisfactory |
| Decision | Verification result | Positive, Negative, Refer (RAHI sample "Positive") |
| | Remarks | Text |
| | Upload verification report, verification photos | Files |

### 7.3 Technical valuation report (1 per valuation task) **[REC]** (content not seen in RAHI)

| Field | Input / values |
|---|---|
| Valuation date, valuer name and registration | Text, date |
| Property address as inspected, GPS, photos | Text, coordinates, files |
| Land and built-up area as measured vs documents | Numbers |
| Construction quality, age, remaining life, stage of construction | Dropdown, numbers |
| Market value, realisable value, distress value, government/guideline value | Rupees |
| Comparable sales used | Rows of address, area, rate |
| Occupancy, boundaries, access, civic amenities, legal observations | Text |
| Valuation decision | Acceptable, Not acceptable, Refer |

### 7.4 Title search verification (1 per property) — tab seen, not opened

**[REC]** search period (usually 30 years), registry offices searched, encumbrance certificate reference, litigation search, CERSAI search result for existing charges, result.

### Generates

- Vendor task records with due dates, reminders and escalations
- Structured legal and valuation results usable by credit rules
- **Market valuation** written back to the asset (feeds LTV in Stage 8)
- Report files in object storage; photos
- Vendor fee entries for payment

### Who can see and edit (Stage 7) **[REC]**

| Role | See | Edit |
|---|---|---|
| LEG | Only the property block and task of *their assigned legal task*; expires when the task closes | Fill the legal form, upload the report |
| VAL | Only the property block and task of *their assigned valuation task*; expires when closed | Fill the valuation report, upload photos |
| LOP | Task status and reports | Trigger and assign tasks, reassign |
| CO | Full reports | Accept report, raise query, reject |
| CH | Full reports | View |
| FSO | Status only | Give access details (contact for site visit) |
| RCU | Reports | View |
| AUD | All | None |

Vendors never see income, bureau, KYC numbers or other parties' data.

**Exit gate:** legal and technical reports submitted and accepted (or waived with approval).

---

## Stage 8: Personal discussion and credit assessment

**Purpose:** decide whether the borrower can and will repay, and what the right loan amount and terms are.

**Sources:** [RAHI] `PersonalDiscussion` activity and PD form; Underwriting tab (One View, Loan Eligibility, Policy Deviation, Sanction Conditions, Credit Decision); Generate CAM and Generate Eligibility. [PROD] `application_scores`, `applications` (`pd_*`, `deviation_comment`), `recommendations`, `application_comments`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C8.1 | PD done | Personal discussion recorded with result |
| C8.2 | Income finalised | Final income to be considered set per party |
| C8.3 | Obligations finalised | Final obligation EMI per account set |
| C8.4 | Eligibility computed | Program loan amount and FOIR computed |
| C8.5 | Deviations evaluated | Rule deviations listed and explained |
| C8.6 | CAM generated | Credit appraisal memo produced |
| C8.7 | Recommendation made | Amount, tenure, rate, conditions recommended |

### 8.1 Personal discussion (1 per party interviewed) — [RAHI] PD form

| Section | Field | Input / values |
|---|---|---|
| Summary | Applicant name, portfolio, PAN, occupation, employer/business name, gender, preferred language, mobile | Pre-filled |
| Response | Is individual residing at location? | Yes / No |
| | Is individual working at location? | Yes / No |
| | Any existing relation with bank? | Yes / No |
| | Financial overview | Satisfactory, Not satisfactory, Needs review (RAHI sample "SATISFACTORY") |
| | Insurance needed? | Yes / No |
| | Any other source of income? | Yes / No |
| | Loan purpose | Text/dropdown |
| **[REC]** extra | Business model, cash flow estimate, seasonality, customers and suppliers, stock levels, household composition, repayment source, intent to repay, concerns | Text and numbers |
| Decision | Verification result | Positive, Negative, Refer (RAHI "Positive") |
| | Remarks to the report | Text (RAHI "APPROVED") |
| | Upload verification report, verification photo upload | Files |

### 8.2 Income decision (1 row per earning party) — [RAHI] Underwriting > One View > Income Details

| Field | Input / values | Src |
|---|---|---|
| Applicant name | Party | L |
| Eligibility program | `HL_SAL` (sample) or other | L |
| Computed income | Rupees (sample ₹4,00,060 and ₹3,00,500) | S |
| Final income to be considered | Rupees; editable by CO | U |
| Underwriter decision | Accept computed / Override | U |
| Remarks | Text, mandatory when overridden | U |

### 8.3 Obligation decision (many per party) — see 3.5; CO sets **Final obligation EMI**, **UW consider obligation**, remarks.

### 8.4 Eligibility computation (1 per run, history kept) — [RAHI] Loan Eligibility

| Field | Input / values | Src |
|---|---|---|
| Program name | `TIP_SALARY` (sample) | S |
| Total income | Rupees (sample ₹7,00,560) | S |
| Total obligation | Rupees (sample ₹54,875) | S |
| FOIR considered | Percent (sample 70) | S |
| Rate of interest, installment frequency, number of installments | Percent, enum, integer | S |
| Program loan amount computed? / reason for non computation | Yes/No, text | S |
| **Loan eligibility** | Installment amount (sample ₹26,179), eligible loan amount | S |
| Is this combination selected? / final combination selection | Yes / No | U |
| Asset details | Asset class, type, sub-type, declared value, **market valuation**, **LTV** (sample 70%), **LTV finance amount** (sample ₹70,00,000) | S |
| **Sanction status** | Sanctioned loan amount (sample ₹50,00,000), sanctioned installment (sample ₹90,128), sanctioned loan FOIR (sample 34.97) | S |
| **Eligibility history** | Per run: loan decision (APPROVED, SYS_RECOMMENDED), application stage (Final Sanction, Application Data Entry), loan amount | S |

### 8.5 Policy deviations (many per application) — [RAHI] Policy Deviation

| Field | Input / values |
|---|---|
| Deviation code | Examples seen: `MIN_WORKEXP` (total work experience below 3 years), `MIN_AGE` (below 21), `MAX_AGE` (above 65), `MIN_SALARY` (net declared income below ₹25,000), `MIN_SEPINCOME` (declared monthly income below ₹36,000), `PROPERTY_PRICE` (for LAP, asset price below ₹20 lakh), `RESIDENCE_OWNERSHIP` (current residence not owned), `MARITAL_STATUS` (age 30 to 55 and not married), `OFFICE_OWNERSHIP` (office not owned, self-employed) |
| Description | Text |
| Applicable for | Applicant, Asset, Application |
| Execution status, outcome | SUCCESS / FAILED; PASS / FAIL |
| Decision level | Who must approve a failed deviation |
| Category | Configured or Manual |
| Severity | Medium, High, Critical |
| Remarks, approval history | Text, rows |
| **Manual deviation** | Add: code, description, applicable for, level, category, severity, remarks |
| **Manual rejection** | Add: rejection code, description, applicable for, category, severity, remarks |

### 8.6 Credit memo and recommendation

| Output | Contents |
|---|---|
| **CAM** (Credit Appraisal Memo) | Applicant summary, income and obligation analysis, banking behaviour, bureau, verifications, property and valuation, LTV and FOIR, deviations and mitigants, recommendation (RAHI "Generate CAM") |
| Recommendation | Recommended amount, tenure, rate, fees, sanction conditions, reasons, recommender |

### Generates

- Final income and obligation decisions with audit trail
- Eligibility run history and the selected combination
- Deviation list with severity, routed to the right approval level
- **CAM** (generated, frozen snapshot), recommendation, notes
- Authority routing for Stage 9

### Who can see and edit (Stage 8) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Status; decision once communicated (R9) | May attend the PD; cannot edit credit fields |
| LOP | Summary | None |
| CO | Full | PD form, final income and obligation, deviations (manual), recommendation, generate CAM |
| CH | Full | Review; may modify recommendation at Stage 9 with reason |
| RCU | Verification parts | View |
| AUD | All | None |

**Exit gate:** recommendation and CAM produced.

---
## Stage 9: Approval

**Purpose:** a person with the right authority decides, records why, and sets the final terms and conditions.

**Sources:** [RAHI] `FinalSanction` activity, Underwriting > Credit Decision, Sanction Conditions, Pricing tab (Pricing Details, Rate Approval, Fee Approval), application status history. [PROD] `application_approvals`, `recommendations`, `application_comments`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C9.1 | Authority routing | Case routed to the level the amount and deviations require |
| C9.2 | Decision recorded | Approve, Approve with changes, Reject or Send back, with reasons |
| C9.3 | Final terms set | Sanctioned amount, tenure, installment, rate, FOIR |
| C9.4 | Pricing approved | Rate (and any rate change) approved |
| C9.5 | Fees approved | Fee amounts and who they are payable to |
| C9.6 | Sanction conditions set | Pre- and post-disbursement conditions listed |

### 9.1 Credit decision (many per application, one per approval level)

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Approval level | L1, L2, Committee, based on amount and deviations | S | N/A | S |
| Approver | User | S | N/A | S |
| Decision | Approve, Approve with changes, Reject, Send back, Hold | M | N/A | U |
| Reason code, remarks | Dropdown, text | M | N/A | U |
| Decision date and time | Timestamp | S | N/A | S |
| Application status after the decision | In Review → Post Sanction (RAHI history), or Rejected | S | N/A | S |

**[RAHI]** "Application Status" shows a history table (user, status, rejection reason, date, remarks): In Progress, In Review, Post Sanction, Ready for Disbursement, and a **Submit for Approval** action with remarks.

### 9.2 Sanctioned terms (1 per application) — [RAHI] Pricing > Pricing Details, Sanction Status

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Loan ID | `LRQ000000000756` | S | 1 | S |
| Sanctioned loan amount | Rupees (sample ₹50,00,000) | M | 1 | U |
| Sanctioned installment amount | Rupees (sample ₹90,128) | S | 1 | S |
| Sanctioned loan FOIR | Percent (sample 34.97) | S | 1 | S |
| Tenor and number of installments | 72 (sample) | M | 1 | U |
| Rate type | Fixed (sample) | M | 1 | L |
| **Index rate**, **base**, **spread**, **offset** | Numbers (sample base 6, spread 2, offset 1) | M | 1 | U |
| **Computed rate**, **final rate** | Percent (sample 9) | S | 1 | S |
| New rate, change in offset, final remarks | Numbers, text (Rate Approval screen) | C | 1 | U |

### 9.3 Fee approval (many per application) — [RAHI] Pricing > Fee Approval

| Field | Input / values | Req | Card. |
|---|---|---|---|
| Fee type | Application Login Fee, Admin Fees, Processing Fees, Valuation Fees, CERSAI Fees, MOE/MODT, Stamp Duty, Legal Fees | M | N/A |
| Base amount, tax amount, new fee amount | Rupees (samples: login fee ₹4,236 + ₹762 = ₹4,999; admin ₹500 + ₹90 = ₹590; processing ₹1,00,000 + ₹18,000 = ₹1,18,000) | M | N/A |
| Fee payable to | Lender or Third Party | M | N/A |
| Beneficiary type, beneficiary name | Third party and name (RAHI sample "AZB and Partners") | C | N/A |
| Fee recovery method | Collect from Customer, Deduct from Disbursement, Capitalise | M | N/A |
| Remarks | Text | O | N/A |

### 9.4 Down payment details — [RAHI] (pricing/fee approval screens)

| Field | Input / values |
|---|---|
| Amount | Rupees |
| Recovery method* | Collect from Customer, other |

### 9.5 Sanction conditions (many per application) — [RAHI] Underwriting > Sanction Conditions

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Condition | From a master or free text. Samples: NACH required for applicant and co-applicant accounts; SPDCs to be taken from applicant and co-applicant; shop/workshop electricity bill; business vintage proof; ownership proof and residence; ownership proof of shop/workshop; updated bank statement (`BANK_STMT_UPDATED`); updated current address proof | M | N/A | L/U |
| Applicable for | Applicant, co-applicant, asset | M | N/A | L |
| Condition stage | **Pre Disbursement** (sample), Post Disbursement | M | N/A | L |
| Status | Pending, Received, Waived | M | N/A | S/U |
| Updated by, history | User, rows | S | N/A | S |

### Generates

- Approval record(s) with level, approver, decision, reasons
- **Final sanctioned terms** and pricing record (rate build-up)
- Approved fee schedule
- Sanction conditions list that gates Stage 11
- Status change to Post Sanction; task for sales acceptance

### Who can see and edit (Stage 9) **[REC]**

| Role | See | Edit |
|---|---|---|
| CH (approver) | Full | Approve / reject / send back; modify terms within authority, with reason |
| CO | Full | None (recommender cannot approve own case: maker-checker, R3) |
| LOP | Decision and conditions | Maintain condition status |
| FSO | Decision and terms once communicated (R9) | None |
| Pricing/finance approver (if separate) | Pricing, fees | Approve rate and fee changes |
| RCU | Verification parts | View |
| AUD | All, including who approved what and when | None |

**Exit gate:** approval decision recorded at the correct authority level; terms, rate, fees and conditions set.

---

## Stage 10: Sanction and documentation

**Purpose:** communicate the sanction, get the customer's acceptance, collect fees, create legal documents, sign, create security and set up repayment.

**Sources:** [RAHI] `SalesAcceptance` activity; Fee & Payment tab; Pre Disbursement tab (Conditions, Loan Kit, Disbursement Documents, Mandate); generated Sanction Letter. [PROD] `esign_response`, `legality_response`, `mandates`, `payment_details`, `uploads`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C10.1 | Sanction communicated | Sanction letter and KFS issued |
| C10.2 | Customer acceptance | Signed sanction letter and KFS received |
| C10.3 | Fees collected | Each fee Paid, or arranged to be deducted |
| C10.4 | Agreement executed | Loan agreement signed (physical or e-sign) |
| C10.5 | Security created | Mortgage deed executed, original documents held |
| C10.6 | Repayment instrument set | Mandate (eNACH/NACH) and SPDCs as required |
| C10.7 | Pre-disbursement conditions met | Each condition Received or Waived |

### 10.1 Fees and payments (many per application) — [RAHI] Fee & Payment > Generated Fees

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Fee description | Application Login Fee (₹4,999), Admin Fees (₹590), Processing Fees (₹1,18,000), Valuation Fees (about ₹2,359), CERSAI Fees (₹499), MOE / MODT (₹15,000), Stamp Duty (₹2,199) | S | N/A | L |
| Total fee amount | Rupees | S | N/A | S |
| Paid amount | Rupees | M | N/A | U/S |
| Fee recovery method | Collect from Customer, Deduct from Disbursement | S | N/A | L |
| Status | PAID, PENDING, WAIVED | M | N/A | S |
| Payment mode, reference, date, receipt | Cash, UPI, Cheque, Online; text; date; file | M | N/A | U |

### 10.2 Loan kit (documents generated) — [RAHI] Pre Disbursement > Loan Kit

| Document | Generated from | Controls |
|---|---|---|
| **KFS** (key facts statement) | Sanctioned terms, rate, all fees and APR | Language, Download |
| **CAM** | Stage 8 | Language, Download |
| **LOAN_AGREEMENT_LETTER** | Terms, parties, property | Language, Download |
| **SANCTION_LETTER** | Terms, conditions, charges | Language, Download |
| **APPLICATION_FORM** | Application data | Language, Download |

[RAHI] sample sanction letter fields: loan account number (LAN), loan amount in figures and words, main borrower, guarantor, purpose, validity (30 days), tenor (72 months), EMI date (5th of each month), rate (9% p.a. fixed, reducing balance), EMI amount, prepayment rules (lock-in, notice, minimum prepayment, prepayment charge), penal charge, processing fee, other charges (cheque dishonour, swapping, legal, collection visit, document retrieval, statements, foreclosure letter), cancellation charge.

### 10.3 Disbursement documents (many per application) — [RAHI] Pre Disbursement > Disbursement Documents

| Field | Input / values | Req | Card. |
|---|---|---|---|
| Document | **Mortgage Deed\***, **Signed Loan Agreement\***, **Signed Sanction Letter and KFS\*** | M | N/A |
| Capture / upload | File or camera | M | N/A |
| Verify | Verified by, date | M | N/A |
| Mark as PDD | Post-disbursement deferral with due date and approver | C | N/A |
| Document details | Number, date, pages, registered at, remarks | O | N/A |

### 10.4 E-sign and signing (1 per document set) **[PROD]** `esign_response`

Signers (party, mobile/email), signing order, document hash, request and response references, signing time and status, signed-document file and link, expiry.

### 10.5 Repayment mandate (1 or more per application) — [RAHI] Mandate tab, not opened; **[PROD]** `mandates`, `cancel_mandate`

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Mandate type | eNACH, NACH physical, UPI AutoPay | M | N/A | L |
| Account holder, account number, IFSC, bank | Party's account (encrypted) | M | N/A | U |
| Maximum amount, frequency, start and end date | Rupees, enum, dates | M | N/A | S |
| Registration reference and status | Text, Pending / Registered / Failed | M | N/A | V |
| SPDC details | Cheque numbers, bank, count (if used) | C | N/A | U |

### 10.6 Pre-disbursement conditions — [RAHI] Pre Disbursement > Conditions

The list from Stage 9.5, filtered to "Pre Disbursement" conditions, with status **Pending / Received / Waived**, updater and history.

### 10.7 Sales acceptance (1 per application)

| Field | Input / values |
|---|---|
| Customer acceptance of terms | Accepted / Declined, date, method (signed letter, OTP, e-sign) |
| Accepted by (sales user), remarks | User, text |
| Sanction validity expiry | Date (RAHI sample: 30 days from issue) |

### Generates

- Fee receipts and fee ledger entries
- KFS, sanction letter, agreement, application form, CAM (frozen)
- Signed documents and e-sign evidence
- Mortgage deed record and security details
- Mandate registration and SPDC record
- Condition compliance status
- Status: Post Sanction → Ready for Disbursement

### Who can see and edit (Stage 10) **[REC]**

| Role | See | Edit |
|---|---|---|
| FSO | Own cases | Record customer acceptance, collect fees, upload signed documents, capture mandate |
| LOP | Full | Generate loan kit, verify documents, set condition status, mark PDD with approver |
| Legal ops / CH | Agreements, security | Approve deviations in documents |
| CO | Conditions status | View |
| DM | Full for disbursement prep | View |
| AUD | All | None |
| CUST | Own documents to sign | Sign, accept via OTP / e-sign |
| LEG | Own task only (if mortgage drafting is outsourced) | Upload drafted documents |

**Exit gate:** all mandatory pre-disbursement documents verified, fees recovered or arranged, mandate registered.

---

## Stage 11: Disbursement

**Purpose:** release the money safely to the right party, with two people involved, and hand the loan to the LMS.

**Sources:** [RAHI] `PreDisbursement` and `DisbursementRequest` activities, Disbursement tab. [PROD] `disbursements`, `tranches`, `lms_logs`, `lms_repayment_schedule`.

### Checkpoints

| ID | Checkpoint | Pass condition |
|---|---|---|
| C11.1 | Pre-disbursement checks | All conditions met, no new red flags, sanction not expired |
| C11.2 | Beneficiary and amounts set | Payee, bank details, loan portion and down-payment portion |
| C11.3 | Maker prepares | Disbursement request created |
| C11.4 | Checker approves | Different user verifies and approves |
| C11.5 | Payment released | Bank reference captured |
| C11.6 | LMS handoff | Loan account created, schedule synced |
| C11.7 | Post-disbursement tasks | CERSAI charge registration, PDD tracking, welcome communication |

### 11.1 Disbursement request (1 per tranche) — [RAHI] Disbursement > Disbursement Details

| Field | Input / values | Req | Card. | Src |
|---|---|---|---|---|
| Beneficiary | Lookup of approved beneficiary (RAHI sample "Lodha Group") | M | N/A | L |
| Beneficiary type | Main Party, Builder, Seller, Customer, Third party | M | N/A | L |
| Asset details | Asset description (sample "Residential-Row House") | S | N/A | S |
| **Loan amount to be disbursed** | Rupees (sample ₹50,00,000) | M | N/A | U |
| **Down payment to be disbursed** | Rupees (sample ₹0) | M | N/A | U |
| Tranche number, tranche percent, construction stage | Number, percent, text (for staged payouts) **[PROD]** `tranches` | C | N/A | U |
| Total payout amount, pending amount | Calculated | S | N/A | S |
| **Final disbursement?** | Yes / No (last tranche) | M | N/A | U |
| **Target disbursement date\*** | Date | M | N/A | U |
| Actions | **Initiate Disbursement**, **Save**, **View Payout**, **Add Payout** | | | |

### 11.2 Payout (many per beneficiary) — [RAHI] Beneficiary Details

| Field | Input / values | Req | Card. |
|---|---|---|---|
| Account number | Encrypted | M | N/A |
| IFSC code, bank name | Validated | M | N/A |
| Payment amount | Rupees (update allowed before approval) | M | N/A |
| Payment mode | NEFT, RTGS, IMPS, Cheque, Demand draft | M | N/A |
| Payment status, bank reference (UTR), payment date | Pending, Released, Failed | S | N/A |

### 11.3 Disbursement charges and net amount **[PROD]** `disbursements`

Pre-EMI or broken-period interest recovered from disbursement (RAHI product "BPI Recovery Method: Deduct from Disbursement"), fees deducted, insurance premium, and the **net disbursement amount**.

### 11.4 LMS handoff (1 per loan)

| Field | Input / values |
|---|---|
| LMS customer id, loan account number (LAN) | Returned by the LMS (RAHI sanction letter sample `LAN0000000477`) |
| Repayment schedule | Instalment number, due date, principal, interest, balance |
| Request and response logs | Payload, status, timestamp (**[PROD]** `lms_logs`, `lms_repayment_schedule`) |
| First EMI date, number of EMIs, rate | Copied from sanctioned terms |

### 11.5 Post-disbursement tasks

CERSAI charge registration, tracking of PDD (post-disbursement documents) to closure, original property documents stored with location reference, welcome letter and repayment schedule to customer, insurance policy receipt.

### 11.6 Process timeline — [RAHI] Activity Summary

| Field | Meaning |
|---|---|
| Activity name | CreateApplication, CollectIMD, PreUnderwriting, PersonalDiscussion, FinalSanction, SalesAcceptance, PreDisbursement, DisbursementRequest |
| Status | Completed / In progress |
| Total time, owner time | Elapsed and active time (samples from 1s to 16m 44s) |
| Owner, department | User, Sales / Credit / Operations |
| Initiated on, assigned on, completion date | Dates |

### Generates

- Disbursement request, payout records and bank references
- Updated sanction and disbursement ledger (cumulative disbursed, balance undisbursed)
- Loan account and repayment schedule in the LMS
- Post-disbursement task list (CERSAI, PDD)
- Status: Disbursed (Partly / Fully); activity timeline closed

### Who can see and edit (Stage 11) **[REC]**

| Role | See | Edit |
|---|---|---|
| DM | Full for disbursement | Create request, add beneficiaries and payouts, initiate |
| **DC** | Full for disbursement | Approve or reject. **Must differ from DM (R3).** |
| FSO | Status only | None |
| LOP | Conditions and documents | Confirm conditions |
| CO, CH | Disbursement status | None |
| ADM | None | Beneficiary and bank masters (separate approval) |
| AUD | All, including bank references | None |
| CUST | Own loan account and schedule | None |

**Exit gate:** funds released, bank reference captured, LMS loan account created.

---

## Appendix A: Entities this spec implies

| Entity | Replaces in production schema | Notes |
|---|---|---|
| `lead` | `leads`, `vendor_leads` | Source, consent, status, owner, link to application |
| `application` | `applications` | Spine; stage, status, owner, product |
| `party` | `co_applicants`, `application_guarantors`, `family_members`, `business_members`, `company_directors`, `user_kyc_details`, `business_kyc_details` | One table for every person or entity |
| `application_party` | roles scattered across tables | Role per application |
| `address` | `address_details` | Many per party or property; type column |
| `employment_income` | `employer_details`, `salary_details`, `business_income_details`, `application_incomes` | Declared / computed / final columns |
| `obligation` | `application_liabilities`, `application_borrowing_details`, `application_cc_details` | System vs final EMI |
| `bank_account`, `bank_analysis` | `application_bank_details` | Raw and parsed analysis |
| `property` (asset), `property_owner`, `property_cost` | `address_details` (property rows), `application_joint_owners`, `application_property_costs`, `application_collateral_details` | |
| `document` | `uploads` | Metadata plus object-storage key |
| `checklist_item` | none | Per application, generated from masters |
| `verification_task` and typed result tables | `crime_response`, parts of `application_legal_details` | One generic task table plus typed results |
| `vendor_task`, `vendor_org` | `assignments` | Legal and valuation |
| `bureau_report`, `external_check` | `bureau_details`, `cygnet_response`, `aml_response`, `ckyc_data` | Raw plus parsed |
| `eligibility_run`, `deviation`, `credit_decision`, `approval` | `application_scores`, `application_approvals`, `recommendations` | History kept |
| `sanction_term`, `pricing`, `fee`, `sanction_condition` | parts of `applications`, `payment_details` | |
| `generated_document` | none | Frozen snapshots (KFS, CAM, letters) |
| `mandate`, `esign_request` | `mandates`, `esign_response`, `cancel_mandate` | |
| `disbursement`, `payout`, `tranche` | `disbursements`, `tranches` | Maker-checker fields |
| `stage_history`, `status_history`, `audit_event` | `case_logs`, `application_comments` | Append-only |
| `user`, `role`, `permission`, `scope`, `vendor_org` | `users`, `groups`, `employees` | Roles and scope as data |
| Masters | `settings`, `sms_templates`, `pincodes`, `targets` | Products, schemes, fees, rules, checklists |

---

## Appendix B: Things in the production schema not to copy

1. No foreign keys and only 3 secondary indexes across 66 tables; define keys and index every `application_id`, `party_id`, `status`, `stage` and lookup column.
2. Person data duplicated across six tables.
3. `lead_id` and `application_id` as free-text `varchar` of varying length; use integer or UUID keys, with the public application number as a separate unique column.
4. Plaintext Aadhaar (`aadhaar_no`, `aadhaar_full`), PAN, bank account and credit-card numbers.
5. Base64 photos in `longtext` columns; store files in object storage with metadata in the database.
6. Raw vendor payloads mixed with business columns; split raw (archive) from parsed (queried).
7. Statuses as `varchar` without a controlled list.
8. Typos baked into column names (`uesr_id`, `cerated_by`).

---

## Appendix C: Open questions to settle with your credit and compliance teams

| # | Question | Why it matters |
|---|---|---|
| 1 | Do legal and technical start before or after the PD? | Parallel is faster; sequential saves vendor fees on weak cases. |
| 2 | Exact authority matrix (amount, deviation, product) | Drives Stage 9 routing. |
| 3 | Mandatory document list per profile and per property type | Drives Stage 5 checklists. |
| 4 | Which bureaus and how many pulls per party | Cost and policy. |
| 5 | Income assessment methods per segment (banking, GST, cash flow, gross-up) | Drives Stage 3 and 8 formulas. |
| 6 | Vendor model: firms with several users, fee rules, empanelment | Drives Stage 7 data and access. |
| 7 | Disbursement: tranche rules for under-construction property, payee rules | Drives Stage 11. |
| 8 | Retention periods for KYC, loan and audit records | Drives storage and deletion design. |
| 9 | Which regulatory fields are mandatory (KFS format, consent text, grievance details) | Confirm against current RBI Directions. |
| 10 | LMS: build or buy, and the handoff contract | Drives Stage 11 integration. |
