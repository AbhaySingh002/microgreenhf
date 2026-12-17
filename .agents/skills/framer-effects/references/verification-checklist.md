# Verification Checklist

Run across the **entire requested scope** and **every breakpoint**.

| Check | What to look for |
|---|---|
| Coverage | Every eligible group addressed, hero to footer for page-wide work |
| Overlap | No container animated together with its own children; no layered entrances |
| Exclusions | Nav, sticky controls, backgrounds, dividers, long-form text, footer legal links untouched |
| Clipping | Entrance offsets and hover/press scale don't clip against overflow |
| Layout | No layout shift; design unchanged at rest |
| Readability | Text legible at every animation state; nothing stuck at opacity 0 |
| Breakpoints | Correct travel (12px / 8px), stagger removed on phone, hidden alternatives not animated |
| Triggers | Hero on mount; others on scroll at 0.15 (0 for tall groups), no replay |
| Feedback | Buttons/clickable cards have 1.01/0.99 scale or 0.9/0.8 opacity fallback; inline links unscaled |
| Reduced motion | Content available without nonessential motion, or limitation reported |

## Preview

When playback is available, preview:
- page load (hero)
- scrolling through each section
- interrupted interactions (hover then leave, press then drag off)

Screenshots verify layout only, not timing. Anything you couldn't preview goes under "Unverified" in the final report.
