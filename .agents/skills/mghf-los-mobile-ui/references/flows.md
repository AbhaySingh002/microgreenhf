# Flow patterns

Pick one pattern per request and reuse its structure exactly. Contents: A wizard, B quick lead, C full lead, D work queue home, E case screen, F verification task, G vendor task, H approval, I disbursement (maker and checker), J drafts and offline.

Stage names and fields: `references/los-stages-spec.md`. Roles: FSO (field sales officer or BDM), BM (branch manager), LOP (login ops), CO (credit officer), CH (approver), RCU, LEG and VAL (vendors), DM and DC (disbursement maker and checker).

---

## A. Wizard (the base pattern for every multi-step task)

- App bar with Back, progress segments, step count.
- Header: Next up, title, helper.
- Content: one question or one group of 2 to 4 closely related fields.
- Footer: one primary button. The label is "Continue" on every step but the last, and the exact action on the last ("Create lead").
- Back keeps all entered values. Back from step 1 asks "Keep this draft?" in a sheet with Keep draft and Discard.
- The last step either shows a review (when several steps came before) or a summary on the same page (quick lead).
- After the last step: success page (green check, ID, what happens next, one button).

Limits: no more than 7 steps in any wizard. If a task needs more, split it into two tasks and put both in the work queue.

## B. Quick lead (BM, 3 steps, about 20 seconds)

| Step | Next up | Content | Gate |
|---|---|---|---|
| 1 Source | Where did this lead come from? | Channel chips, partner picker if DSA or Connector, lead type (Hot, Warm, Cold), branch | Channel and lead type chosen, partner when needed |
| 2 Customer | Who is the customer? | Name, phone, verification card (consent link or OTP) | Name valid, 10-digit phone, Verified |
| 3 Loan | What loan do they need? | Product chips, sub-category chips, amount, tenure, EMI card, lead summary card | Product and sub-category chosen |

Button on step 3: **Create lead**. Success: lead ID, "Next up: Application login. This lead is assigned to you."

## C. Full lead (FSO, 6 steps)

Steps 1 to 3 are identical to the quick lead, except step 3 ends with Continue and has no summary card.

| Step | Next up | Content | Gate |
|---|---|---|---|
| 4 KYC | Fetch KYC from DigiLocker | Fetch button, locked card (name, date of birth, gender, masked Aadhaar, permanent address), present address switch | KYC fetched, or manual entry completed |
| 5 Photo | Take a live photo | Round camera frame, location tag, Retake | Photo captured with location |
| 6 Review | Check and create | One card per section with Edit pills | None |

Button on step 6: **Create lead**.

## D. Work queue home (the first screen after login)

```
Title: "Today" (26)                     round avatar button (Me)
Section: Due today         (18, 600)
  los-task rows ...
Section: This week
  los-task rows ...
Floating primary pill (bottom, above tabs): "+ New lead"
Tab bar: Tasks | Leads | Search | Me
```
Rules:
- Shows only work for this person's role and scope. FSO sees follow-ups and pending documents. CO sees PD and assessment tasks. Vendors see assigned tasks only.
- Sorted by due time. Overdue rows get a danger tag "Overdue".
- Empty state: one sentence and the New lead action.
- "+ New lead" opens the home option cards: Quick lead and Full lead (role decides which one is shown).

## E. Case screen (open one application)

```
App bar: Back | customer name (title) | status tag
Card: Next up (the one thing to do now) + primary pill "Start personal discussion"
Card: Loan summary (product, amount, EMI) as rows
Stage stepper (los-steps)
Card: Documents (los-doc rows, pending first)
Card: Activity (last 3 events, "See all" ghost)
```
Rules: the "Next up" card is first and always names the action, the owner and the due time. If the current user is not the owner, replace the button with a muted line: "With Priya (Credit). Due 4 pm."

## F. Verification task (field visit, tele, reference, FCU, PD)

Wizard pattern. Steps: arrive, answers, evidence, decision.
1. Context card (who, where, what to confirm). Locked.
2. Questions as one group per step: chips for Yes/No and short choices, text only where needed.
3. Evidence: photos with location tag, and file upload for a report.
4. Decision: segmented control Positive, Negative, Refer, plus a required remark. Button: "Submit result".
Waive is a ghost button that opens a confirmation sheet requiring a reason.

## G. Vendor task (legal advocate, valuer)

- Vendor home shows only their assigned tasks with a due date tag.
- A task page shows only the property block (address, type, area, builder, contact). Never income, bureau or KYC.
- Wizard: details, findings (the legal or valuation form from the spec, grouped 3 to 5 fields per step), upload report and photos, submit.
- After submit the task is read-only and shows Submitted. If credit raises a query, it reappears with a Query tag and the question at the top.

## H. Approval (CH)

```
Header: Next up "Decide on this case"
Card: Summary (amount, tenure, rate, FOIR, LTV) as rows
Card: Deviations (each row with a severity tag)
Card: Recommendation from credit (read-only text)
Footer: primary "Approve"; soft "Approve with changes"; ghost "Send back"; danger "Reject" (sheet)
```
Rules: every decision needs a remark, requested in a sheet. The approver cannot approve a case they recommended.

## I. Disbursement (DM prepares, DC checks)

- DM: wizard with beneficiary, amounts (loan portion, down payment), bank details (masked after entry), tranche, then review. Button: "Send for check".
- DC: sees a read-only review card set and two actions: "Approve disbursement" and "Send back" (sheet with a reason).
- The same person can never do both. If the current user prepared it, show the muted line "A different person must check this."
- Success: the bank reference, loan account number, and the next step.

## J. Drafts and offline

- Auto-save after every step and show a `los-toast` "Draft saved" the first time only.
- Offline: show a `los-tag--warn` "Offline. Changes will sync." in the app bar area. Steps that need the network (OTP, DigiLocker, bureau) show a disabled button with the helper "Needs internet. Connect and try again."
- Drafts appear in the work queue as `los-tag--neutral` "Draft".
- Never discard a draft without asking.
