# set-state-in-effect Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove the 7 `react-hooks/set-state-in-effect` findings without changing what users see, then set the rule back to `error`.

**Architecture:** Each site gets one of three treatments, chosen by what the state really is:
- **Async data** (dashboard conversations and analytics, dashboard messages, ContentEditor, LogViewer): setState moves into promise callbacks. Loading flags start `true` or are set in the event handler that causes the load, not synchronously in the effect.
- **External state** (ThemeProvider): read through `useSyncExternalStore`.
- **Derived or reset state** (SkillsEditor drafts, LanguageCircle progress): the effect is deleted, or replaced by a `key` reset.

**Tech Stack:** React 19.3, Next.js 16.4, Vitest 5.1 (jsdom), @testing-library/react 16.3, eslint-plugin-react-hooks 7.1.1.

**Spec:** The user's request "refactor the 7 setState-in-effect sites with tests". The lint behaviour was verified by probes (see Global Constraints).

## Global Constraints

- Rule behaviour, verified by linting throwaway probes with eslint-plugin-react-hooks 7.1.1:
  - **Flagged:**
    - a setState call made synchronously in an effect body;
    - calling, from an effect, a `useCallback` that contains setState, even when the setState comes after `await`.
  - **Accepted:**
    - setState inside a `.then` callback, including when the `useCallback` the effect calls contains it inside its own `.then`;
    - setState after `await` inside an async function defined within the effect;
    - setState inside a `requestAnimationFrame` callback;
    - effects that only touch the DOM;
    - `useSyncExternalStore`.
- Visible behaviour stays the same, with one deliberate exception: stale responses for a previously selected conversation are ignored (race fix).
- Tests use `@testing-library/react`. Mock only what jsdom or the environment cannot provide (next-auth session, Pusher, `fetch`, `matchMedia`, IntersectionObserver-dependent `Reveal`).
- Commit text is in English and ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- A fast A→B conversation switch: B's messages must stay when A's response arrives late.
- Theme on first visit without saved preference: follows the OS, gets persisted, and the meta theme-color updates (as before).
- ContentEditor Reset after edits: refetches, clears dirty, notifies the parent `onDirtyChange(false)`.
- LogViewer Refresh after a failure: clears the error and shows "Loading…" while fetching.
- A LanguageCircle `pct` change: progress replays from 0 to the new value.

---

### Task 1: LanguageCircle replays progress via key reset
**Files:** Modify `components/portfolio/Skills.jsx`; Test `__tests__/skillsLanguageCircle.test.jsx`
- [ ] Test (characterisation; mocks `usePortfolioContent` and `Reveal`; rAF queued manually):
  - The offset starts at `CIRCUMFERENCE` and becomes `CIRCUMFERENCE*(1-pct/100)` after flushing rAF.
  - Re-rendering with a new pct shows `CIRCUMFERENCE` first, then the new value after a flush.
- [ ] Run it on the current code. Expected: PASS (behaviour pinned).
- [ ] Implement: the `LanguageCircle` body renders an inner `ProgressRing key={pct}`. Its effect only schedules rAF → `setProgress(pct)`.
- [ ] Test PASS; `npx eslint components/portfolio/Skills.jsx` reports no set-state-in-effect.

### Task 2: SkillsEditor drafts without sync effect
**Files:** Modify `components/dashboard/editors/SkillsEditor.jsx`; Test `__tests__/skillsEditor.test.jsx`
- [ ] Tests, using a controlled wrapper that holds `data`:
  - Renaming via blur updates the key.
  - Deleting a category and then re-adding the same name shows that name.
  - A duplicate rename is rejected and the key is kept.
- [ ] Run on the current code. Expected: PASS.
- [ ] Implement: delete the sync effect. The render fallback `categoryDrafts[cat] ?? cat` and the handlers already keep the drafts correct. Drop the `useEffect` import.
- [ ] Tests PASS; no lint warnings in the file.

### Task 3: LogViewer
**Files:** Modify `components/dashboard/LogViewer.jsx`; Test `__tests__/logViewer.test.jsx`
- [ ] Tests:
  - On mount it shows "Loading…", then the log rows.
  - On a failed fetch it shows "Gagal memuat log".
  - Refresh after a failure shows "Loading…" and then the rows.
- [ ] Run on the current code. Expected: PASS.
- [ ] Implement:
  - `loading` starts `true`.
  - `load = useCallback(() => fetch(...).then(...).catch(...).finally(...), [])`, called from the effect.
  - `handleRefresh` sets loading/failed, then calls `load()`.
- [ ] Tests PASS; file lint-clean.

### Task 4: ContentEditor
**Files:** Modify `components/dashboard/ContentEditor.jsx`; Test `__tests__/contentEditor.test.jsx`
- [ ] Tests (section `hero`):
  - It shows the spinner, then the fetched name in the input.
  - When the fetch fails, it falls back to the defaults.
  - Reset after an edit refetches and calls `onDirtyChange(false)`.
- [ ] Run on the current code. Expected: PASS.
- [ ] Implement:
  - `loading` starts `true`.
  - `load = useCallback(() => fetch(...).then(json → content ?? DEFAULTS).catch(() => DEFAULTS).then(d => { setData(d); setLoading(false); }), [apiSection])`.
  - The effect calls `load()`.
  - `handleReset` does the resets plus `onDirtyChange?.(false)`, then calls `load()`.
- [ ] Tests PASS; file lint-clean.

### Task 5: ThemeProvider via useSyncExternalStore
**Files:** Modify `components/ThemeProvider.jsx`; Test `__tests__/themeProvider.test.jsx`
- [ ] Tests:
  - A saved "light" gives theme light, the `<html>` class light and meta `#FCF8EE`.
  - With nothing saved and the OS preferring light, the theme is light and "light" gets persisted.
  - `toggle` flips the theme, persists it and swaps the class.
- [ ] Run on the current code. Expected: PASS.
- [ ] Implement:
  - A module-level store: `readTheme()` (saved value or the matchMedia fallback), a listener `Set`, `subscribe`, and `setStoredTheme(t)` (writes localStorage, then notifies).
  - `useSyncExternalStore(subscribe, readTheme, () => null)`.
  - Keep the DOM-apply effect; `toggle` calls `setStoredTheme`.
- [ ] Tests PASS; file lint-clean.

### Task 6: Dashboard loaders and the message race
**Files:** Modify `app/dashboard/page.jsx`; Test `__tests__/dashboardPage.test.jsx`
- [ ] Tests (mock `next-auth/react` as authenticated, `@/lib/pusherClient`, `fetch` by URL):
  - On mount, `/api/conversations` and `/api/analytics` are fetched and the conversation list renders.
  - Selecting a conversation shows its messages.
  - **Race:** select A (response held), then B (resolves); release A. B's messages stay and A's do not appear.
- [ ] Run on the current code. Expected: the first two PASS; the race test FAILS (A overwrites B).
- [ ] Implement:
  - `fetchConversations` and `fetchAnalytics` become `.then` chains, with no setState outside callbacks.
  - Replace `loadConversation` with an effect on `selectedId`: an inner async function with an `ignore` flag sets messages, merges the conversation and clears `loadingMessages`. `handleSelect` already sets `loadingMessages(true)`.
- [ ] Tests PASS; file lint-clean.

### Task 7: Restore the rule
**Files:** Modify `eslint.config.mjs`
- [ ] Remove the `"warn"` override block and its comment.
- [ ] `npm run lint`. Expected: 0 errors and no set-state-in-effect findings.
- [ ] `npm test`. Expected: all pass.
- [ ] `npm run build`, then `npx playwright test`. Expected: all pass.
