# Motion + Anime.js Animation Pass Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace hand-rolled reveal/entrance code on the public portfolio with Motion, add an Anime.js split-text headline, and respect reduced motion.

**Architecture:** One shared `Reveal` client component (Motion `whileInView`) wraps each section's content. `app/page.jsx` wraps the page in `MotionConfig reducedMotion="user"`. Hero uses Motion variants for its staggered entrance and Anime.js (`createScope` → `splitText` → `animate` + `stagger`, cleaned up with `revert()`) for the name letters. The project modal is wrapped in `AnimatePresence`.

**Tech Stack:** Next.js 16, React 19.3, Tailwind 3.4, `motion` 15.0.3, `animejs` 5.1.0, Vitest 5, Playwright 1.65.

**Spec:** `docs/superpowers/specs/2026-12-22-motion-animejs-design.md`

## Global Constraints

- Import Motion from `"motion/react"` only. Every file using it keeps `"use client"`.
- Import Anime.js named exports from `"animejs"` (no default export since v4).
- No API may be used from memory: before using any Motion/Anime.js option not quoted in the spec, confirm it in `node_modules/motion/dist/**/*.d.ts` / `node_modules/animejs/**/*.d.ts` (or the docs page). If it isn't there, don't use it.
- Keep today's timings: reveal 0.65s, rise 20px (sections) / 14px (hero), ease `[0.22,1,0.36,1]` (sections) / `[0.16,1,0.3,1]` (hero), hero stagger 150ms start + 100ms step.
- No shadcn/ui, no Tailwind upgrade, no dashboard/chat changes.
- Commit messages in English, ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Visitor with OS reduced motion: all content visible, nothing stuck at opacity 0, no letter animation. → e2e test in Task 1 and Task 3.
2. CMS name arrives after the split ran (hero `name` changes post-mount): no React DOM error, h1 shows the new name. → e2e test in Task 3.
3. Screen readers: h1 accessible name is the full name, not letters or doubled text. → e2e test in Task 3.
4. Gradient on the second name (`em.gradient-text`, background-clip: text) still renders after splitting. → visual check in Task 3.
5. Jumping straight to the bottom (nav link / fast scroll): sections further down still end fully visible. → e2e test in Task 1.

---

### Task 1: Motion install, `MotionConfig`, shared `Reveal`, section reveals

**Files:**
- Modify: `package.json` / `package-lock.json` (`npm install motion@15.0.3 animejs@5.1.0`)
- Create: `components/shared/Reveal.jsx`
- Modify: `app/page.jsx`, `components/portfolio/{About,Experience,Projects,Skills,Education,Certificates,Contact}.jsx`, `app/globals.css`
- Delete: `lib/useRevealOnScroll.js`
- Test: `e2e/motion.spec.js`

**Interfaces:**
- Produces: `export default function Reveal({ children, className, amount = 0.1 })` — renders `motion.div` with `initial={{ opacity: 0, y: 20 }}`, `whileInView={{ opacity: 1, y: 0 }}`, `viewport={{ once: true, amount }}`, `transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}`, plus a `data-reveal-section` attribute for tests.

- [ ] **Step 1: Write failing e2e tests** in `e2e/motion.spec.js` (same `beforeEach` route stub as `portfolio.spec.js`):
  - `"sections end fully visible after jumping to the bottom"`: goto `/`, `window.scrollTo(0, document.body.scrollHeight)`, then for `#contact [data-reveal-section]` poll `getComputedStyle(el).opacity` → `"1"`.
  - `"reduced motion: every section is visible"`: `page.emulateMedia({ reducedMotion: "reduce" })`, goto `/`, scroll each of `#about … #contact` into view, assert each `[data-reveal-section]` opacity polls to `"1"`.
- [ ] **Step 2: Run** `npx playwright test e2e/motion.spec.js --project=desktop` → FAIL (no `[data-reveal-section]` yet).
- [ ] **Step 3:** `npm install motion@15.0.3 animejs@5.1.0`; confirm in `node_modules/motion` types that `transition.ease` accepts a 4-number array and that `viewport.amount` accepts a number.
- [ ] **Step 4:** Create `Reveal.jsx` per Interfaces. In `app/page.jsx` wrap the returned fragment in `<MotionConfig reducedMotion="user">`.
- [ ] **Step 5:** In each of the 7 sections replace `<div ref={sectionRef} className="section-reveal">` with `<Reveal amount={X}>` using that section's current threshold (About 0.12, Certificates 0.08, Contact 0.1, Education 0.1, Experience 0.08, Projects 0.06, Skills 0.1); drop the `useRevealOnScroll` import/call and the now-unused `sectionRef`/`useRef` import. Delete `lib/useRevealOnScroll.js` and the `.section-reveal` rules in `app/globals.css`.
- [ ] **Step 6: Run** `npx playwright test e2e/motion.spec.js` (both projects) → PASS; `npx vitest run` → same results as on `main` (the known `usePortfolioContent` cache failures in ALIGNMENT.md excepted).
- [ ] **Step 7: Commit** `feat: section reveals with Motion whileInView`.

### Task 2: Hero entrance with Motion variants

**Files:**
- Modify: `components/portfolio/Hero.jsx`
- Test: `e2e/motion.spec.js`

**Interfaces:**
- Consumes: `MotionConfig` from Task 1 (already wraps the page).

- [ ] **Step 1: Write failing test** `"hero entrance finishes visible"`: goto `/`, for every `#hero [data-hero-item]` poll computed opacity → `"1"`, and count of those elements is `7`.
- [ ] **Step 2: Run** → FAIL (no `data-hero-item`).
- [ ] **Step 3:** Turn the `containerRef` div into a `motion.div` with `initial="hidden" animate="visible"` and variants whose `visible.transition` staggers children 100ms after 150ms; confirm the stagger form in the installed types (the docs show `delayChildren: stagger(0.3)` — check `stagger` is exported from `motion/react` and how to add a 0.15s start offset). Each of the 7 `data-reveal` elements becomes a `motion.*` element with `data-hero-item` and child variants `hidden: { opacity: 0, y: 14 }`, `visible: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } }`. Remove the inline `opacity/transform/transition` styles, the `setTimeout` effect, and `data-reveal`.
- [ ] **Step 4: Run** the motion spec + `portfolio.spec.js` → PASS.
- [ ] **Step 5: Commit** `feat: hero entrance with Motion variants`.

### Task 3: Anime.js split-text hero name

**Files:**
- Create: `components/portfolio/useSplitTextIntro.js`
- Modify: `components/portfolio/Hero.jsx`
- Test: `e2e/motion.spec.js`

**Interfaces:**
- Produces: `export function useSplitTextIntro(ref, deps)` — `useEffect` that creates `createScope({ root: ref, mediaQueries: { reduceMotion: "(prefers-reduced-motion)" } })`, inside `.add(self => …)`: if `self.matches.reduceMotion` do nothing; else `const { chars } = splitText(<h1>, { chars: { wrap: "clip" } })` and `animate(chars, { y: ["100%", "0%"], duration: 750, ease: "out(3)", delay: stagger(30) })`. Cleanup returns `scope.revert()`. Confirm before use: `createScope` accepts a ref for `root`, and `scope.revert()` also reverts a `splitText` made inside `.add()` — if not, call `split.revert()` in the cleanup too.

- [ ] **Step 1: Write failing tests:**
  - `"hero name survives CMS content arriving late"`: route `**/api/portfolio` with a 500 ms delay returning `{ content: { hero: { name: "Ada King Lovelace", tagline: "Test tagline" } } }`; collect `pageerror`; goto `/`; expect `getByRole("heading", { level: 1 })` to have accessible name `"Ada King Lovelace"`; errors `[]`.
  - `"hero name is read as one name"`: default content; h1 accessible name is `"Mohammad Amirul Kurniawan Putranto"`; `#hero [data-char]` count > 0.
  - `"reduced motion: hero name is not split"`: `emulateMedia({ reducedMotion: "reduce" })`; `#hero [data-char]` count is 0; h1 visible.
- [ ] **Step 2: Run** → FAIL (no `data-char`).
- [ ] **Step 3:** Implement the hook. In `Hero.jsx` give the `<h1>` `key={data.name}` (so React remounts it instead of patching text nodes that `splitText` replaced) and call `useSplitTextIntro(h1Ref, [data.name])`.
- [ ] **Step 4: Run** the motion spec + `portfolio.spec.js` → PASS.
- [ ] **Step 5: Visual check** (`npm run dev`, Chrome, dark and light theme, 390px and 1440px): second name still shows the amber→copper gradient. If the gradient is lost, add `gradient-text` to each `[data-char]` inside the `<em>` after splitting and recheck.
- [ ] **Step 6: Commit** `feat: Anime.js split-text hero name`.

### Task 4: Project modal with `AnimatePresence`

**Files:**
- Modify: `components/portfolio/Projects.jsx`

- [ ] **Step 1:** Existing tests already pin behavior: `"every project card opens its details…"` and `"a project card opens with the keyboard"` (open, Escape, `toBeHidden`). Run them first → PASS on the current code.
- [ ] **Step 2:** Wrap the modal conditional in `<AnimatePresence>` (conditional *inside* it, child `key="project-modal"`). In `ProjectModal`, backdrop → `motion.div` fading `opacity 0→1→0`; panel → `motion.div` with `initial={{ opacity: 0, y: 16, scale: 0.98 }}`, `animate={{ opacity: 1, y: 0, scale: 1 }}`, `exit` back to initial, `transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}`. The outer `role="dialog"` wrapper also needs `motion.div` with `exit={{ opacity: 1 }}` only if AnimatePresence requires the direct child to be a motion component — check the docs page before adding.
- [ ] **Step 3: Run** both tests → PASS (Playwright's `toBeHidden` waits for the exit).
- [ ] **Step 4: Commit** `feat: animate project modal with AnimatePresence`.

### Task 5: Full verification

- [ ] `npx vitest run`, `npm run lint`, `npm run build` → no new failures vs `main`.
- [ ] `npx playwright test` (both projects) → all pass.
- [ ] Browser pass with console open: no errors/warnings from motion or animejs; reduced-motion emulation shows static content.
- [ ] Commit any fixes; hand off for review.
