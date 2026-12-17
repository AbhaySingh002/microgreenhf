---
name: framer-effects
description: Add smooth, restrained, native Framer motion to a Framer site without changing its design, covering hero entrances, scroll reveals, staggered step/card groups, and hover/press feedback on buttons and clickable cards. Use whenever the user asks to animate a Framer page, section or element, add effects, scroll animations, entrance animations, hover effects, micro-interactions, or to make a Framer page feel polished or alive, even if they never say "effects" or "motion".
---

# Framer Effects

Apply subtle, consistent motion using Framer's native effects only. The design stays exactly as it is; motion is a thin layer on top. Restraint is the point: one easing curve, one fade-up treatment, no decoration, so the page feels cohesive instead of busy.

## Scope

- **Page-wide request** ("animate my site", "add effects to the page"): cover every eligible section from hero to footer, not just the first viewport.
- **Targeted request** ("this", "here", a named element): stay inside that target and touch nothing else.

## Workflow

1. **Inspect** the full requested scope, existing effects, and every breakpoint (desktop, tablet, phone). Keep existing effects that already meet the rules below; replace ones that conflict instead of stacking entrances on top.
2. **Choose entrance groups** using `references/motion-spec.md` (grouping rules). A group is a set of elements that reveals together: heading + copy + actions is one group; a media block is its own group; a card collection is its own group. Never animate a container and its children both. Pick one level.
3. **Apply the spec** from `references/motion-spec.md` (easing, duration, delay, offsets, triggers, stagger).
4. **Add interaction feedback** to buttons and clickable cards that lack it (separate from entrances; see spec).
5. **Handle breakpoints**: check each group's parent and visible siblings per breakpoint. Only configure the alternative that is actually shown; never animate hidden copies. Apply phone adjustments.
6. **Reduced motion**: honor it through native Framer behavior only. No custom code. If the available tools can't configure or verify it, say so rather than claiming compliance.
7. **Verify** with `references/verification-checklist.md`, then report using the format at the bottom.

## Core spec at a glance

| | Hero | Scroll reveal |
|---|---|---|
| Trigger | On mount | 15% visible, once (threshold 0 if taller than viewport) |
| Duration | 0.8s | 1s |
| Delay | 0 | 0.1s from entering view |
| Easing | tween, cubic-bezier(0.22, 1, 0.36, 1) | same |
| Opacity | 0 → 1 | 0 → 1 |
| Copy / mixed groups / card collections | start 12px below rest | start 12px below rest |
| Standalone media | scale 0.98 → 1, no translation | scale 0.98 → 1, no translation |

Phone: 8px travel instead of 12px, stagger offsets removed, everything else unchanged (including the 0.1s scroll-reveal delay).

## Hard no's

No blur, rotation, horizontal travel, bounce, or exit effects. Never schedule lower sections from page-load delays. Never reveal the whole page as a single group. Never stagger long lists, individual words, or related copy and actions.

## Never put these in entrance groups

Navigation, sticky controls, backgrounds, dividers, continuous long-form article text, and footer utility/legal links. Footer promotional content (CTAs, newsletter blocks) is eligible.

## Why these rules exist

- **Non-overlapping groups**: nested entrances multiply opacity and offset, producing jitter and double fades.
- **Threshold + once**: reveals fire when content is meaningfully visible and never replay, so scrolling back up never feels jumpy. Tall groups use threshold 0 so a 15% threshold can't become unreachable.
- **Scroll delay measured from entering view**: delays tied to page load would make lower sections animate before anyone sees them.
- **Opacity feedback when scale is taken**: stacking a hover scale on an entrance scale fights itself, so the feedback switches property.

## Final report format

Keep it short:

| Item | Result |
|---|---|
| Groups animated | list by section |
| Skipped (and why) | nav, backgrounds, long-form text, etc. |
| Breakpoints checked | desktop / tablet / phone |
| Reduced motion | configured / limitation |
| Unverified | anything not previewed (timing, interruptions) |

Completion means every eligible group was addressed, not that every element moves.
