# Motion Spec

## Contents
1. Timing and easing
2. Initial states
3. Triggers
4. Grouping rules
5. Stagger
6. Interaction feedback
7. Phone adjustments
8. Reduced motion

## 1. Timing and easing

| Property | Hero entrance | Scroll reveal | Interaction feedback |
|---|---|---|---|
| Type | tween | tween | tween |
| Easing | cubic-bezier(0.22, 1, 0.36, 1) | same | same |
| Duration | 0.8s | 1s | 0.25s |
| Delay | 0 | 0.1s (from entering view, not page load) | 0 |
| Opacity | 0 → 1 | 0 → 1 | see section 6 |

## 2. Initial states

| Element kind | Start state |
|---|---|
| Copy, mixed-content groups, card collections | opacity 0, 12px below rest (8px on phone) |
| Standalone media | opacity 0, scale 0.98 → 1, no translation |

Never add blur, rotation, horizontal travel, bounce, or exit effects.

## 3. Triggers

- **Hero**: starts on mount.
- **Everything else**: triggers independently when 15% of the group is visible (threshold 0.15), replay disabled.
- **Group taller than the viewport**: threshold 0, so the reveal stays reachable.
- Never drive lower sections from page-load delays. Never reveal the whole page as one group.

## 4. Grouping rules

- Related heading, copy, and actions reveal **together** as one group.
- Media and card collections are **separate** groups.
- If one container holds several groups, animate either the container or its content groups, never both.
- Excluded from entrance groups: navigation, sticky controls, backgrounds, dividers, continuous long-form article text, footer utility/legal links. Footer promotional content is eligible.
- Keep existing effects that already meet these rules; replace conflicting ones rather than layering entrances.

## 5. Stagger

Only for **2-4 sibling visuals or cards that communicate steps or progression**:

- Animate the siblings instead of their parent.
- Same entrance treatment for every sibling.
- 0.1s between starts, in reading order, added to the base delay.

| Context | Sibling 1 | Sibling 2 | Sibling 3 | Sibling 4 |
|---|---|---|---|---|
| Hero | 0 | 0.1 | 0.2 | 0.3 |
| Scroll reveal | 0.1 | 0.2 | 0.3 | 0.4 |

Never stagger: long lists, individual words, or related copy and actions.

## 6. Interaction feedback

Separate from entrances. A button inside a revealing group may have feedback even though nested entrances are forbidden.

- Preserve any working hover/press feedback already present.
- On buttons and clickable cards without feedback: scale 1.01 on hover, 0.99 on press, 0.25s tween, same easing, no delay.
- If scale already drives the element's entrance or another effect: opacity 0.9 on hover, 0.8 on press instead.
- Inline links and non-interactive elements get no scale.
- Make sure scaled feedback doesn't clip against parent overflow and doesn't shift layout.

## 7. Phone adjustments

- Travel: 8px instead of 12px.
- Remove only the stagger offsets. Keep the 0.1s scroll-reveal delay.
- Same groups, duration, and easing.
- Media scale stays 0.98 → 1.
- Include each visible alternative only where it's shown; don't animate hidden copies.

## 8. Reduced motion

Reduced-motion preferences override every rule above. Content must stay available without nonessential movement or sequencing, using supported native Framer behavior. Don't introduce custom code. If the tools can't configure or verify this, report the limitation instead of claiming compliance.
