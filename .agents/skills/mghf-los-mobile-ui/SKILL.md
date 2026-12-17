---
name: mghf-los-mobile-ui
description: Design system, UX rules and build workflow for the MGHF loan origination (LOS) mobile field app. Use this skill whenever you build, change or review ANY screen, component, style, form, flow, empty state, error state or navigation in the LOS mobile UI, including lead creation (quick and full), application stages, work queues, KYC, photo capture, verification, vendor (legal and valuation) views, approvals and disbursement. Use it even for small tweaks, so the look and behaviour stay identical across the whole app. Never invent colours, components, icons or layouts outside this skill.
---

# MGHF LOS mobile UI

A strict, small design system for a loan origination app used by field staff on phones. The goal is **consistency over creativity**: every screen should look like it was made by the same careful designer on the same day.

## 1. What this app is

- **Users:** field sales officers and BDMs, branch managers, processing ops, credit officers, approvers, disbursement makers and checkers, and outside legal and valuation vendors. Most are on a phone, one-handed, often outdoors, sometimes with a weak signal.
- **Job of the app:** tell the person **what to do now**, one task per screen, then pass the case to the next stage. It is a guided flow, not a dashboard of forms.
- **Feel:** calm, minimal, round, green. Think of a well-made banking app. Never an admin panel, never a spreadsheet.
- **Domain truth:** the 12 stages (Stage 0 Lead to Stage 11 Disbursement), roles, fields and who-can-see/edit are in `references/los-stages-spec.md`. Read only the stage section you are building (search its headings), not the whole file.

## 2. The 12 rules (never break these)

1. **One task per screen, one primary action.** One pill button at the bottom. No second competing primary.
2. **"Next up" guidance.** Every screen starts with the `Next up` line, a short title and one helper sentence that says what the person must do.
3. **Round everything.** Only these radii exist: 12, 16, 24, 28 and fully round (pills, circles). No square corners, no 4px or 8px radii.
4. **One accent colour (green).** Status colours (warn, danger, info) appear only on status tags, error text and the lead temperature dots. Never as decoration.
5. **Tokens only.** Colours, radii, spacing, font sizes and heights come from `assets/tokens.css`. Writing a hex value, a pixel radius or a font size in a component is a defect.
6. **Components only.** Use the components in `assets/components.css` and `references/components.md`. If something is missing, compose it from existing parts and mention it in your report. Do not invent a new style.
7. **Light and dark from the same tokens.** Never hard-code a colour, so dark mode works automatically.
8. **Thumb first.** Primary actions at the bottom. Touch targets are at least 48px. Nothing important in the top corners except Back.
9. **Plain words.** Sentence case, active verbs, no jargon, no filler. Follow `references/copy-and-states.md`.
10. **Never lose work.** Auto-save a draft on every step, show errors inline next to the field, keep entered values when going back.
11. **Show only what the role may see.** Hide what a role cannot use (do not grey it out). Locked, read-only data looks locked. Never show a full Aadhaar number.
12. **No decoration.** No gradients, no drop shadows on cards, no illustrations, no emojis, no animations beyond the ones listed in `components.md`.

## 3. Workflow: follow this every time

**Step 1. Load the system.** Read `assets/tokens.css` and `assets/components.css`. Open `assets/reference-lead-flow.html` once to see the finished look. Your output must look like it.

**Step 2. Pick the pattern.** Open `references/flows.md` and choose the pattern that matches the request (wizard, work queue, case screen, verification task, vendor task, approval, disbursement). Reuse that pattern's structure.

**Step 3. Write the screen spec first.** Fill in `references/screen-spec-template.md` for each screen: the Next up line, the one primary action, the fields (with type and keyboard), validation rules, empty, loading and error states, and which roles see or edit it. Show the spec before the code. If any field or rule is unknown, ask one short question instead of guessing.

**Step 4. Build.** Use the existing stack in the project. If there is none, use React with TypeScript and plain CSS imports of the two asset files. Build mobile first at 360 to 430px wide. On a wider screen, centre a column of at most 430px.

**Step 5. Self-check.** Go through `references/qa-checklist.md` line by line. Fix every failure. If you can run the app, take a screenshot at 390 wide in light and dark and compare it with the reference file.

**Step 6. Report.** End with a short note: screens built, components used, any component you had to compose, and the checklist result. Say plainly if something could not be verified.

## 4. Tokens at a glance

`assets/tokens.css` is the source of truth. This table is a summary.

| Group | Values |
|---|---|
| Accent | `--c-accent` green, `--c-accent-soft` tint, `--c-on-accent` text on green |
| Neutrals | `--c-bg` page, `--c-surface` cards and inputs, `--c-ink` text, `--c-muted` secondary text, `--c-line` borders, `--c-disabled` |
| Status | `--c-warn-*`, `--c-danger-*`, `--c-info-*` (each has `-bg` and `-fg`) |
| Lead temperature | `--c-hot`, `--c-warm`, `--c-cold` (dots only) |
| Radius | `--r-sm` 12, `--r-md` 16 (inputs), `--r-lg` 24 (cards), `--r-xl` 28 (EMI card, sheets), `--r-full` |
| Spacing | 4, 8, 12, 16, 20, 24, 32 (`--s-1` to `--s-8`). Nothing else. |
| Type | DM Sans. Sizes 11, 13, 14, 16, 18, 26, 34. Weights 400, 500, 600, 700. |
| Heights | button 54, input 52, chip 44, icon button 40, app bar 56 |
| Motion | 150ms and 200ms only |

## 5. Screen anatomy (every screen)

```
[ App bar ]   Back (round 40)  |  progress segments  |  3/6
[ Main     ]  Next up (13, accent, 600)
              Title (26, 700)
              Helper sentence (14, muted)
              ... content, left-aligned, one column ...
[ Footer   ]  One primary pill button (54)  + optional ghost button
```

- Page padding: 20px sides. Content gap: 12 to 16px between blocks.
- The footer is pinned to the bottom, with the device safe area added.
- Content scrolls inside Main. The App bar and Footer never scroll away.
- The home and list screens replace the progress bar with a title and use the bottom tab bar (see `flows.md`).

## 6. Navigation model

- **Home is a work queue**, not a menu. It lists what is waiting for this person. Bottom tabs: Tasks, Leads, Search, Me. Four tabs maximum.
- **Flows are linear wizards.** Back goes one step. Leaving the first step asks to keep or discard the draft.
- **No hamburger menus, no side drawers, no nested sheets, no tabs inside tabs.**
- **Bottom sheets** are only for pickers and confirmations, one at a time.
- **After finishing a step**, show what happens next and who has the case. A case never ends on a dead screen.

## 7. Data display rules

| Data | Format |
|---|---|
| Money | `₹` plus Indian grouping, no decimals unless needed: `₹25,00,000`. Use tabular numbers. |
| Phone | `+91 98765 43210` on screen, digits only in the input |
| Date | `14 Mar 1991` |
| Aadhaar | Always masked: `XXXX XXXX 4821` |
| PAN, bank account | Show the last 4 only unless the role verifies them |
| Status | A `los-tag`, never plain coloured text |
| Lead temperature | Dot plus word: Hot, Warm, Cold |
| IDs | `LD-48213` for leads, `AP00000524` for applications, shown in muted text |

## 8. Forms

- Labels sit **above** the field. Never use a placeholder as the label.
- One column. One question at a time when the field is complex.
- Set `inputmode`, `autocomplete` and `maxlength` for phone, amount, OTP and pincode.
- Validate when the person leaves the field and on Continue. The error appears under the field in danger text, saying how to fix it.
- The primary button stays disabled until the step is valid, and tells why through the visible errors, never a silent block.
- Fetched or verified data is shown in a **locked** card with a Verified tag. Only the fields a person may correct are editable.

## 9. Standard interaction patterns

- **Phone verification:** a segmented control with two ways: `Consent link` or `OTP`. A status tag changes from Not verified to Verified. Continue stays disabled until verified.
- **DigiLocker KYC:** one `Fetch from DigiLocker` button, then a locked card with the fetched details. A manual entry link is the fallback.
- **Live photo:** a round camera frame, a location tag, and Retake. Never ask for a photo from the gallery when a live one is required.
- **Amount and EMI:** a large amount number with a slider, a tenure segmented control, and the green EMI card that updates live. Rates shown as indicative until sanction.
- **Review page:** a card per section with a pill `Edit` button that jumps back to that step.
- **Success page:** a green round check, the ID, what happens next, and one button.

## 10. Banned list (these are what made past output look random)

- Gradients, glass blur, neon, glow, large shadows, 3D.
- Any new colour, any hex value outside `tokens.css`.
- Square or lightly rounded corners (under 12px).
- Emojis, mixed icon sets, filled and outlined icons mixed. Use one stroke icon set only (Lucide at stroke width 2.2, sizes 20 or 24).
- ALL CAPS labels, tracking-wide eyebrow text, numbered 01 / 02 decoration.
- Data tables, horizontal scrolling and multi-column layouts on mobile.
- Carousels, accordions inside accordions, tooltips, hover-only actions.
- Modals on top of modals, full-screen popups for simple choices.
- Centre-aligned long text. (Only success and empty states are centred.)
- Placeholder-only labels, tiny text (under 13px except 11px hints), low-contrast grey text.
- Inventing fields, stages or statuses that are not in `references/los-stages-spec.md`.

## 11. When something is missing or unclear

- Missing component: compose it from `los-card`, `los-row`, `los-chip`, `los-tag` and `los-btn`, keep the same tokens, and list it in your report.
- Missing field or rule: ask one short question. Do not guess regulatory or credit rules.
- Conflict between this skill and a request: follow this skill, and say what you changed and why.

## 12. Resources

| File | Read it when |
|---|---|
| `assets/tokens.css` | Always, first |
| `assets/components.css` | Always, to import or copy the component styles |
| `assets/reference-lead-flow.html` | Once, to see the finished quick and full lead flows |
| `assets/reference-screen-light.png`, `assets/reference-screen-dark.png` | To see the target look of a finished screen in light and dark. Match it. |
| `references/components.md` | Building any UI. Markup, states and rules for every component |
| `references/flows.md` | Choosing the screen pattern. Wizard, work queue, case, verification, vendor, approval, disbursement |
| `references/copy-and-states.md` | Writing any text, empty, loading, error, offline or draft state |
| `references/screen-spec-template.md` | Before writing code for a screen |
| `references/qa-checklist.md` | Before finishing |
| `references/los-stages-spec.md` | Need fields, roles, checkpoints or visibility for a stage |
