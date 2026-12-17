# Component reference

Every component below already exists in `assets/components.css`. Use these exact class names and structure. Do not restyle them. If you use React, wrap each one in a small component with the same markup.

Contents: app shell, app bar, page header, buttons, chips, segmented control, inputs, cards and rows, tags, amount and EMI, switch, lead temperature, verification card, locked data card, photo frame, task row, stage stepper, tab bar, bottom sheet, toast, document row, loading and empty, icons.

---

## App shell

```html
<div class="los-app">
  <header class="los-bar">…</header>
  <main class="los-main">…</main>
  <footer class="los-foot">…</footer>
</div>
```
Rules: one shell per screen. The footer exists on wizard and action screens. Home screens use `los-tabs` instead.

## App bar

```html
<header class="los-bar">
  <button class="los-ib" aria-label="Back">[chevron-left icon]</button>
  <div class="los-prog"><i class="on"></i><i class="on"></i><i></i></div>
  <span class="los-count">2/3</span>
</header>
```
Rules: one segment per step. Segments up to and including the current step get `on`. No title text in the bar. On top-level lists, replace the progress with the page title (26px, in `los-main`) and no Back button.

## Page header

```html
<p class="los-next">Next up</p>
<h1 class="los-title">Who is the customer?</h1>
<p class="los-sub">Add the name and verify the phone number.</p>
```
Rules: always all three. The title is a question or an instruction, 6 words or fewer where possible. The helper is one sentence.

## Buttons

```html
<button class="los-btn">Continue</button>
<button class="los-btn los-btn--soft">Send consent link</button>
<button class="los-btn los-btn--ghost">Enter details manually</button>
<button class="los-btn los-btn--danger">Reject case</button>
```
Rules:
- One primary `los-btn` per screen, in the footer.
- Secondary actions inside content use `--soft`. Escape routes use `--ghost`.
- Disabled uses the `disabled` attribute, never a different class.
- Loading: add `is-loading` and change the label to the progressive form ("Creating lead…"). Never show a spinner without text.
- Destructive actions use `--danger` and always open a confirmation sheet first.
- Label = the exact action: "Create lead", "Send OTP", "Approve". Not "Submit", not "OK".

## Chips (single choice from a short list)

```html
<div class="los-chips"><button class="los-chip on">DSA</button><button class="los-chip">DST</button></div>
```
Rules: use for 2 to 10 options. More than 10, use a searchable bottom sheet picker. Single selection only. For multi-select use chips with the same style plus a check icon in the label, and say "Choose all that apply" in the helper.

## Segmented control (switch between 2 to 5 modes)

```html
<div class="los-seg"><button class="on">Consent link</button><button>OTP</button></div>
```
Rules: for modes or short ranges such as tenure (10, 15, 20, 25, 30 yrs). Not for navigation.

## Inputs

```html
<label class="los-label" for="name">Customer name</label>
<input id="name" class="los-input" autocomplete="name" placeholder="As on Aadhaar">
<p class="los-hint">Use the name on the Aadhaar card.</p>
<p class="los-err">Enter at least 3 letters.</p>
```
Rules:
- Label above the field, always. Placeholder is an example, never the label.
- Error state: add `has-error` to the input and show `los-err` below. Remove the hint while an error shows.
- Phone: `inputmode="numeric" maxlength="10"`, label "Mobile number (+91)".
- Amount: use the amount pattern below, not a plain input.
- OTP: `los-input los-otp`, `inputmode="numeric" maxlength="6"`.
- Select with more than 6 options: bottom sheet picker with a search field.
- Dates: native date input, displayed `14 Mar 1991` outside the input.

## Cards and rows

```html
<section class="los-card">
  <div class="los-head"><b>Customer</b><button class="los-edit">Edit</button></div>
  <div class="los-row"><span>Name</span><b>Ramesh Jadhav</b></div>
  <div class="los-row"><span>Phone</span><b>+91 98765 43210</b></div>
</section>
```
Rules: cards have no shadow. One card = one topic. Rows are label (muted) left, value (bold) right. At most 8 rows per card.

## Tags (status)

```html
<span class="los-tag">Verified</span>
<span class="los-tag los-tag--warn">Not verified</span>
<span class="los-tag los-tag--danger">Rejected</span>
<span class="los-tag los-tag--info">In review</span>
<span class="los-tag los-tag--neutral">Draft</span>
```
Rules: status words come from the stage and status lists in the LOS spec. A tag has 1 to 2 words. A check icon (16px) may precede "Verified".

## Amount and EMI

```html
<label class="los-label">Loan amount</label>
<div class="los-amount">₹25,00,000</div>
<input class="los-range" type="range" min="100000" max="10000000" step="50000">

<div class="los-emi">
  <small>Estimated monthly EMI</small>
  <div class="los-amount">₹34,084</div>
  <small>20 years at 12.5% (indicative, final rate set at sanction)</small>
</div>
```
Rules: the EMI card is the one bold element of the screen. Update it live on every change. Always show the rate and tenure used, and that it is indicative. The rate value comes from the product config, never a guess.

## Switch

```html
<div class="los-head"><b>Present address is the same</b><button class="los-switch on" role="switch" aria-checked="true" aria-label="Same as permanent"></button></div>
```
Rules: for yes/no toggles that reveal or hide fields. Not for destructive options.

## Lead temperature

```html
<div class="los-temp">
  <button class="on"><i style="background:var(--c-hot)"></i><b>Hot</b><span>Ready to apply this week</span></button>
  <button><i style="background:var(--c-warm)"></i><b>Warm</b><span>Interested, within 1–3 months</span></button>
  <button><i style="background:var(--c-cold)"></i><b>Cold</b><span>Just exploring</span></button>
</div>
```
Rules: required on the sourcing step. Show the same dot plus word wherever a lead appears in a list (`los-task`).

## Verification card (phone, consent, OTP)

Structure: `los-card` with a `los-head` (title + Verified/Not verified tag), a `los-seg` to choose the method, then the method's content.
Behaviour: Continue stays disabled until the tag says Verified. On success the card shows one muted line saying what was saved ("The customer's consent is saved with the time and device.").

## Locked data card (fetched or verified data)

Structure: `los-card` with a `los-head` (source name + Verified tag) and `los-row`s. No inputs. Only fields allowed to change sit in a separate card below.
Rules: Aadhaar masked. If a field needs correction, offer "Enter details manually" as a ghost button, never edit inline.

## Photo frame

```html
<div class="los-cam got">R</div>
<span class="los-tag">Location captured – Hadapsar, Pune</span>
<button class="los-btn los-btn--soft">Retake photo</button>
```
Rules: round frame, dashed while empty, solid when captured. Always show the location tag after capture. The camera control is the primary action until a photo exists.

## Task row (work queue and lists)

```html
<button class="los-task">
  <div class="grow"><b>Ramesh Jadhav</b><small>Personal discussion due today</small></div>
  <span class="los-tag los-tag--warn">Due today</span>
</button>
```
Rules: the title is the customer name. The small line says what to do, in verb form. One tag at most. The whole row is the tap target. No swipe actions. Group rows under a 18px section title ("Due today", "This week").

## Stage stepper (case screen)

```html
<ul class="los-steps">
  <li class="done">Lead</li><li class="done">Application login</li><li class="now">Parties and KYC</li><li>Income</li>
</ul>
```
Rules: stage names come from the LOS spec. Show all stages, the current one in bold, completed ones filled. Locked future stages stay muted and are not tappable.

## Tab bar (home screens only)

```html
<nav class="los-tabs"><button class="on">[icon]Tasks</button><button>[icon]Leads</button><button>[icon]Search</button><button>[icon]Me</button></nav>
```
Rules: 4 tabs maximum, icon above label, active tab gets the soft pill. Never inside a wizard.

## Bottom sheet

```html
<div class="los-scrim"></div>
<div class="los-sheet" role="dialog" aria-modal="true">
  <h2 class="los-title" style="font-size:var(--fs-title-s)">Choose the DSA</h2>
  …options as los-task rows…
  <button class="los-btn los-btn--ghost">Cancel</button>
</div>
```
Rules: pickers and confirmations only. One at a time, never stacked. Tap on the scrim closes it. Maximum height 85%. Confirmations have exactly two buttons: the action and Cancel.

## Toast

`<div class="los-toast">Draft saved</div>`. Auto-dismiss after 3 seconds. One at a time. Used for saved, copied, sent. Never for errors that need action (use inline errors).

## Document row

```html
<div class="los-doc"><span>PAN card</span><span class="los-tag los-tag--warn">Pending</span></div>
```
Rules: tapping opens capture or upload. After upload the tag becomes Received. Rejected documents show the reason in `los-err` under the row.

## Loading and empty

- Loading: 2 to 4 `los-skel` bars with varying widths. No spinner screens.
- Empty: `los-empty` with one sentence and one action button. Example: "No tasks waiting. New leads you create will show up here."

## Icons

- One set: Lucide, stroke width 2.2, round caps and joins, 20px in buttons and 24px in tabs.
- Needed icons only: chevron-left, chevron-right, check, camera, shield-check, phone, user, home, search, plus, pencil, file-text, map-pin, clock, alert-circle, lock.
- Icons never carry meaning alone. Pair them with text.

## Motion

Only these exist: switch knob slide (200ms), button press feedback (opacity, 150ms), sheet slide-up (200ms). Everything else is static. Respect reduced motion.
