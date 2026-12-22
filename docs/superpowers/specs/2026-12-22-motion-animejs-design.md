# Motion + Anime.js animation pass — short design

## Intent
Replace the hand-rolled animation code on the public portfolio with documented libraries, and add one headline effect. Approved by the owner on 2026-12-22.

## Goals
- Section scroll reveals use Motion `whileInView` with `viewport={{ once: true }}` instead of `lib/useRevealOnScroll.js` + the `.section-reveal` CSS.
- Hero entrance uses Motion variants with a staggered delay instead of the `setTimeout` loop over `[data-reveal]`.
- Project case-study modal animates in and out with Motion `AnimatePresence`.
- The whole public page respects the OS reduced-motion setting (`MotionConfig reducedMotion="user"`).
- Hero headline letters animate in with Anime.js `splitText` + `animate` + `stagger`, wired through `createScope` and cleaned up with `revert()` (the documented React pattern).

## Non-goals
- shadcn/ui. Its current CLI (4.24.1) documents Tailwind v4 setup only; this repo is on Tailwind 3.4. Deferred to a separate Tailwind v4 upgrade.
- Dashboard, login, chat widget animations: untouched.
- New visual design: same timings/offsets as today (≈0.65s, 14–20px rise, cubic-bezier(0.16,1,0.3,1) / (0.22,1,0.36,1)).

## Anti-goals
- Content hidden for crawlers, tests or reduced-motion users. Nothing may stay at opacity 0 if JS animation never runs.
- Regressions in the existing Vitest and Playwright suites.

## Constraints (verified against docs / registry / repo)
- `motion` 15.0.3, peer React ^18 || ^19; import from `motion/react`; components using it need `"use client"` (all portfolio sections already have it).
- `animejs` 5.1.0. animejs.com documents the v4 API; v4→v5 breaking changes are in the GitHub wiki. None listed touch `splitText`, `createScope`; `stagger` range `start` semantics changed (not used here).
- CSP (`proxy.js`) allows `'unsafe-inline'` styles, so inline style attributes from both libraries are permitted.
- Hero name `<h1>` contains a nested `<em class="gradient-text">` (background-clip: text). Splitting must not break that gradient.

## Approaches
1. **Motion for everything + Anime.js only for the split-text headline** (picked). Motion covers reveal/presence/reduced motion natively; Anime.js adds the one thing Motion does not ship (text splitting).
2. Anime.js for everything (`onScroll` reveals). Rejected: more manual React cleanup per section, no presence/exit handling.
3. Motion only. Rejected: owner asked to use Anime.js.

## Left to the builder
- Exact file for a shared `Reveal` wrapper (proposed: `components/shared/Reveal.jsx`).
- How to keep the `gradient-text` effect while splitting (verify in the browser; fall back to splitting only non-gradient text if the gradient breaks).
