# QA checklist

Go through every line before finishing. Mark each Pass, Fail (then fix) or N/A. Report anything you could not verify.

## Consistency
- [ ] Only `tokens.css` variables are used for colour, radius, spacing, font size and heights. No hex values, no loose pixel radii in screen code.
- [ ] Only classes from `components.css` are used. Anything composed is listed in the report.
- [ ] Radii are only 12, 16, 24, 28 or fully round.
- [ ] One accent colour. Status colours appear only on tags, error text and lead temperature dots.
- [ ] One icon set (Lucide, stroke 2.2, 20 or 24px). No emojis.
- [ ] No gradients, shadows on cards, blur, illustrations or extra animations.
- [ ] Font is DM Sans from the token. Sizes only 11, 13, 14, 16, 18, 26, 34.

## Structure
- [ ] The screen has app bar, main and footer (or tab bar on a home screen).
- [ ] The header has Next up, a title and one helper sentence.
- [ ] There is exactly one primary button, in the footer, with an exact-action label.
- [ ] Content is one column and left-aligned (success and empty states may be centred).
- [ ] No table, horizontal scroll, accordion, tooltip, hamburger menu or nested sheet.
- [ ] A wizard has at most 7 steps and Back keeps the entered values.

## Forms
- [ ] Every field has a visible label above it, not only a placeholder.
- [ ] `inputmode`, `autocomplete` and `maxlength` are set where they apply.
- [ ] Errors appear under the field, in plain words that say how to fix them.
- [ ] The primary button is disabled until the step is valid.
- [ ] Verified or fetched data is shown locked with a Verified tag.

## Data and roles
- [ ] Money uses the `₹` sign with Indian grouping. Dates read `14 Mar 1991`. Phone reads `+91 98765 43210`.
- [ ] Aadhaar is masked everywhere. PAN, bank and card numbers show the last 4 only unless the role verifies them.
- [ ] Fields, stages and statuses come from `references/los-stages-spec.md`. None are invented.
- [ ] Actions a role may not use are hidden. Maker and checker are different people.
- [ ] Vendors see only the property block of their assigned task.

## States
- [ ] Default, loading, empty, field error, action failed, offline, success, not allowed and expired are defined or marked N/A with a reason.
- [ ] Success shows the ID, what happens next and who owns the case.
- [ ] Draft is saved on each step. Discarding asks first.

## Accessibility and device
- [ ] Touch targets are at least 48px high.
- [ ] Text contrast is readable in light and dark. Tested at 390px width in both.
- [ ] Focus is visible. Buttons and inputs are real `button` and `input` elements with labels or `aria-label`.
- [ ] Safe area is respected at the top and bottom.
- [ ] Reduced motion is respected.

## Copy
- [ ] Sentence case, no ALL CAPS, no exclamation marks, no filler.
- [ ] The same action has the same name on the button, toast and success page.
- [ ] No full sensitive number appears in text, toasts or errors.

## Final report must include
1. Screens built and the pattern used for each.
2. Components used, and any composed.
3. Checklist result with any N/A reasons.
4. Anything that could not be verified (for example, no way to run the app or take a screenshot).
