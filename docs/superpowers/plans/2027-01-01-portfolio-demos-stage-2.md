# Portfolio Demos, Stage 2: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Projects, Experience, and Certificates into full-width, colourful sections where each main project and each role has something true to try.

**Architecture:**
- Rules are plain functions in `lib/demos/` and `lib/desk.js`, with unit tests. Components in `components/portfolio/demos/` only hold state and draw.
- Panels, folders, and the desk read the same dashboard content as today. Demos attach to a project or role by name; content without one still renders.
- `Section` gets a `loud` mode: giant heading in the reveal, full-width children after it. The existing case-study dialog moves to its own file, so that Experience can open it too.

**Tech Stack:** Next.js 16.5, React 19, plain JS, Tailwind 3.4, Motion, Vitest + Testing Library, Playwright 1.66, axe-core 4.14. No new dependency.

**Spec:** docs/superpowers/specs/2027-01-01-portfolio-redesign-design.md (amended for stage 2). Look and copy: the mockup, private to the owner, https://claude.ai/artifact/R9uwTP66rLF7ajgd1hjihd. Its files are `style.css`, `projects.js`, `experience.js`, and `certificates.js`. Where this plan and the mockup differ, this plan wins.

## Global Constraints

- Text is at least 14px, with contrast of at least 4.5:1, in both themes. Works by keyboard, on a 320px screen, and with reduced motion. Controls are at least 44px high.
- Square corners (the magnifier is round), solid colours. No points, ranking, countdown, sound, or WebGL.
- Every demo says what is made up or simplified. Confidential products and clients stay unnamed.
- Section `id`s and navigation labels stay. `main > section` keeps its order; tapes are `<div>`s. No database change, no new dashboard fields, no new dependency.
- Content comes from `/api/portfolio`, with `lib/portfolioDefaults.js` until then. Every section must survive missing or `null` optional fields.
- No inline `<script>` and no outside hosts: the CSP forbids both.
- Dashboard, login, and privacy pages don't change.
- All work stays on `feat/portfolio-demos`, which starts from `feat/slip-and-stamp` (PR #71). Pushing, opening a PR, and merging each need the owner's yes. A merge to `main` deploys to production.
- Unit tests: `npm test -- <file>`. Browser tests: `npm run test:e2e -- <file> -g "<name>"`, which builds first. Playwright reuses a server already on port 3123, which may be an old build: make sure nothing listens there.
- New browser tests open the page with `openHome` and, unless they test motion, `page.emulateMedia({ reducedMotion: "reduce" })`, so that no demo plays by itself.

## Review Focus

- The live content has no featured project: the four with demos must be shown, not the first four. (Task 2)
- A visitor uses a demo just before it plays by itself: the demo must not take over. (Task 3)
- A project or role is renamed, added, or emptied in the dashboard: no crash, no wrong demo, no unbacked fact. (Task 2, Task 5)
- On a phone, a finger on a certificate scrolls the page, and a finger on the magnifier moves it. (Task 7)
- "Show me" and "Magnify" near the desk's edge: the whole glass is visible. (Task 7)

## File Map

| File | Responsibility |
|---|---|
| `components/shared/Section.jsx`, `app/globals.css` | `loud` mode, `ground-paper`, button, slider, folder, desk, tape styles |
| `lib/projectText.js` (new) | `linkLabel`, `originOf`, `caseStudyOf`, moved from `Projects.jsx` |
| `components/portfolio/ProjectDialog.jsx` (new) | The existing dialog, moved |
| `lib/projectDemos.js`, `lib/backedFacts.js`, `lib/projectKinds.js` (new) | Which demo and facts a project has; filters and tile widths |
| `components/portfolio/Projects.jsx`, `ProjectPanel.jsx`, `ProjectGrid.jsx` | Tiles and panels; the other projects |
| `components/portfolio/demos/kit.jsx`, `useAutoplay.js` (new) | Shared controls; play once on sight |
| `lib/contrast.js`, `lib/demos/*.js`, `components/portfolio/demos/*Demo.jsx` (new) | One rule file and one component per demo |
| `components/portfolio/Experience.jsx`, `lib/roleDemos.js` | Folders; which demo a role has |
| `lib/desk.js`, `components/portfolio/CertificateDesk.jsx` (new), `Certificates.jsx` | Desk geometry; desk; questions and list |
| `components/portfolio/Tape.jsx`, `lib/tapeFacts.js` (new) | Moving facts |
| `components/portfolio/Nav.jsx` | Section colours in the navigation |
| `e2e/demos.spec.js`, `e2e/experience.spec.js`, `e2e/certificates.spec.js`, `e2e/tape.spec.js` (new) | Browser checks |

---

### Task 1: Loud sections and a shared dialog

**Files:**
- Create: `lib/projectText.js`, `components/portfolio/ProjectDialog.jsx`
- Modify: `components/shared/Section.jsx`, `app/globals.css`, `components/portfolio/{Projects,Experience,Certificates}.jsx`, `lib/sectionTitles.js`, `__tests__/sectionTitles.test.js`, `e2e/portfolio.spec.js`

**Interfaces, produced:**
- `<Section loud>`: the heading has class `headline headline-huge`, inside the reveal, in `.site-wide`. `children` follow outside the reveal, without side padding. Without `loud`, nothing changes.
- CSS: `.site-wide` (`padding-inline: clamp(20px, 4vw, 72px)`, no maximum width), `.headline-huge` (`font-size: clamp(60px, 14vw, 264px)`, line height 0.88), `.ground-paper` (ground `255 253 248`; the other variables as `ground-cream`).
- `linkLabel(url)`, `originOf(project)`, `caseStudyOf(project)` from `lib/projectText.js`, unchanged.
- `<ProjectDialog active={{ project, opener } | null} onClose={fn} />`, which contains the `AnimatePresence`.
- `restTitle(count: number): string`. Number words now go from one to twelve.

- [ ] **Step 1: Record the speed baseline.** Build, and start the app on port 3123 with the `env` block from `playwright.config.mjs`. Run this five times, keep the median of `categories.performance.score` for Task 10, and stop the server.

```bash
npx lighthouse@13.9.1 http://127.0.0.1:3123/ --only-categories=performance --form-factor=mobile --output=json --output-path=<scratch>/before-N.json --chrome-flags=--headless=new
```

- [ ] **Step 2: Write the failing tests.** In `sectionTitles.test.js`, change the 12-role line to `expect(rolesTitle(Array(13).fill(1))).toBe("13 roles so far")`, and add:

```js
it("counts the other projects", () => {
  expect(restTitle(12)).toBe("Twelve more, in plain sight");
  expect(restTitle(1)).toBe("One more, in plain sight");
  expect(restTitle(13)).toBe("13 more, in plain sight");
});
```

In `e2e/portfolio.spec.js`, the heading test expects `["projects", "The real work. Go on, touch it."]` and `["certificates", "Every certificate. Read the small print."]`. Add:

```js
test("the three loud headings fit the screen", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 390, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ["projects", "experience", "certificates"]) {
      const right = await page.locator(`#${id} h2`).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().right;
      });
      expect(right, `${id} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
  await expect(page.locator("#projects h2")).toHaveCSS("font-size", "264px");
});
```

- [ ] **Step 3: Run them.** `npm test -- __tests__/sectionTitles.test.js` and `npm run test:e2e -- e2e/portfolio.spec.js -g "heading"`. Expected: FAIL, `restTitle` is not a function; old titles; font size 144px.

- [ ] **Step 4: Implement** the interfaces. Until Tasks 2, 5, and 7 rebuild them, the three sections wrap their old children in `<div className="site-wide">`. Moving the dialog must not change its behaviour.

- [ ] **Step 5: Run** `npm test`, and `npm run test:e2e -- e2e/portfolio.spec.js e2e/motion.spec.js`. Expected: PASS.

- [ ] **Step 6: Commit.** `feat(portfolio): give the three work sections full-width ground and giant headings`

---

### Task 2: Project panels and the other projects

**Files:**
- Create: `lib/backedFacts.js`, `lib/projectDemos.js`, `lib/projectKinds.js`, `components/portfolio/ProjectPanel.jsx`, `components/portfolio/ProjectGrid.jsx`, `__tests__/projectDemos.test.js`, `__tests__/projectKinds.test.js`
- Modify: `lib/featuredProjects.js`, `components/portfolio/Projects.jsx`, `__tests__/featuredProjects.test.js`, `e2e/{portfolio,motion,accessibility}.spec.js`

**Interfaces, produced:**
- `backedFacts(facts: { from: string }[], source: unknown): fact[]`: those whose `from` occurs in the text of `source`, ignoring case. `source` may be `null`.
- `PROJECT_DEMOS: Record<projectName, { id, prompt, facts: { value, text, from }[] }>` and `demoFor(project): entry | undefined`. Ids: `colour`, `claim`, `save`, `recall`.
- `splitProjects(projects)`: as today when a project is highlighted. Otherwise, projects with a demo in list order, then others in list order, up to four; `others` keeps list order.
- `KINDS: string[]` = All, At work, On my own, Live to try, Designed in Figma; `isKind(project, kind): boolean`; `tileSpans(projects, columns = 4): (1 | 2)[]`.
- `ProjectPanel` renders `<article id="panel-N">` and looks its demo up in a `DEMOS` map from id to component, which is empty until Task 3.

Facts, all checked against the default and the live content:

| Project | Value | Text | `from` |
|---|---|---|---|
| QA Automation Suite, "Break 8 sections with 1 colour" | 9 | confirmed bugs, each re-checked by hand | 9 confirmed bugs |
| | ~160 | tests across 13 files | About 160 tests across 13 files |
| | 8 | sections hit by one shared styling issue | one shared styling issue affecting 8 sections |
| Reimbursement & Budget System, "Let a receipt run late" | 2 | approval paths: ask first, or pay first | Two approval paths |
| | 1 | company sign-on, no extra password | single sign-on instead of a separate password |
| | All | changes to a request are logged | every change to a request is logged |
| Test Management Platform, "Lose results by saving" | Kept | step results survive a second save | saving again no longer erases them |
| | Go | new backend, moved one route at a time | moved to it one route at a time |
| | Same | validation messages before and after the move | keeping the same validation messages |
| Deutsch Lernen, "Learn a German word" | 4 | levels, from A1 to B2 | (A1, A2, B1, B2) |
| | 4 | exercise types mixed into the lessons | four exercise types |
| | 3 | AI providers: when one hits its limit, the next takes over | Gemini, Groq, and Claude |

- [ ] **Step 1: Write the failing unit tests.**

```js
// projectDemos.test.js
const { projects } = PORTFOLIO_DEFAULTS;
it("every fact is backed by the project's own text", () => {
  for (const [name, { facts }] of Object.entries(PROJECT_DEMOS)) {
    expect(facts).toHaveLength(3);
    expect(backedFacts(facts, projects.find((p) => p.name === name)), name).toEqual(facts);
  }
});
it("drops a fact when its phrase is gone", () => {
  const { facts } = PROJECT_DEMOS["QA Automation Suite"];
  expect(backedFacts(facts, { description: "has found 9 Confirmed Bugs" }).map((f) => f.value)).toEqual(["9"]);
  expect(backedFacts(facts, null)).toEqual([]);
});
it("has no demo for an unknown or nameless project", () => {
  for (const p of [{ name: "constructor" }, {}, null]) expect(demoFor(p)).toBeUndefined();
});

// featuredProjects.test.js
it("features the projects with a demo when none is highlighted", () => {
  const names = ["Reimbursement & Budget System", "b", "c", "Test Management Platform", "QA Automation Suite", "Deutsch Lernen"];
  const { featured, others } = splitProjects(names.map((n) => p(n)));
  expect(featured.map((x) => x.name)).toEqual([names[0], names[3], names[4], names[5]]);
  expect(others.map((x) => x.name)).toEqual(["b", "c"]);
});

// projectKinds.test.js
const { others } = splitProjects(PORTFOLIO_DEFAULTS.projects);
it("counts the default projects per filter", () =>
  expect(KINDS.map((k) => others.filter((p) => isKind(p, k)).length)).toEqual([12, 7, 3, 2, 4]));
it("survives missing fields", () => expect(KINDS.map((k) => isKind({ name: "x", type: null }, k))).toEqual([true, false, false, false, false]));
it("fills the last row", () => {
  const spans = tileSpans(others);
  expect(spans.reduce((a, b) => a + b) % 4).toBe(0);
  expect(spans.slice(-2)).toEqual([2, 2]);
  expect(tileSpans([])).toEqual([]);
});
```

- [ ] **Step 2: Run them.** `npm test -- __tests__/projectDemos.test.js __tests__/projectKinds.test.js __tests__/featuredProjects.test.js`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement the functions.** At work: `internal`, `client`, or `company` in the type or `metric`. On my own: `personal` in the type. Live to try: a link that is neither Figma nor GitHub. Designed in Figma: a Figma link. A tile with a screenshot spans 2; then the last tiles are widened from the end until the row is full. Run again. Expected: PASS.

- [ ] **Step 4: Update and add browser tests** in `e2e/portfolio.spec.js`. Panels no longer open by a click anywhere, because they hold a demo. So:
  - Every test that clicks a project `article`, or its only button, uses `getByRole("button", { name: /^(Read the case study|See the details): / })` for a panel and the tile's button for the grid. This also applies to two tests in `motion.spec.js`.
  - "every project card opens": names come from `h3, h4`. "long words are not cut off" also measures `main h4`.
  - Replace "four projects are featured…" with:

```js
test("four projects get a panel, the rest a tile, also when none is featured", async ({ page }) => {
  const projects = PORTFOLIO_DEFAULTS.projects.map((p) => ({ ...p, highlight: false }));
  for (const content of [{}, { projects }]) {
    await openHome(page, { content });
    const panels = page.locator("#projects article[id^=panel-]");
    await expect(panels).toHaveCount(4);
    await expect(page.locator("#projects article")).toHaveCount(16);
    for (const name of Object.keys(PROJECT_DEMOS)) await expect(panels.filter({ hasText: name })).toHaveCount(1);
    await expect(page.locator("#projects")).toContainText("Twelve more, in plain sight");
  }
});
test("the filters show matching projects and say how many", async ({ page }) => {
  await openHome(page);
  const grid = page.getByTestId("project-grid");
  await page.getByRole("button", { name: "At work", exact: true }).click();
  await expect(grid.getByRole("article")).toHaveCount(7);
  await expect(page.locator("#projects")).toContainText("Showing 7 of 12. Open one for the whole story.");
});
test("a fact that the dashboard text no longer backs is not shown", async ({ page }) => {
  await openHome(page, { content: { projects: [{ name: "QA Automation Suite", description: "Has found 9 confirmed bugs." }] } });
  const panel = page.locator("#panel-0");
  await expect(panel).toContainText("each re-checked by hand");
  await expect(panel).not.toContainText("13 files");
});
test("a panel's heading never runs under its demo", async ({ page }) => {
  await openHome(page);
  for (const width of [1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const clash = await page.locator("#projects article[id^=panel-]").evaluateAll((els) => els.filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector("h3"));
      const text = range.getBoundingClientRect();
      const side = el.querySelector("[data-panel-side]").getBoundingClientRect();
      return text.right > side.left && text.bottom > side.top;
    }).length);
    expect(clash, `${width}px`).toBe(0);
  }
});
```

- [ ] **Step 5: Run them.** `npm run test:e2e -- e2e/portfolio.spec.js`. Expected: FAIL, no `panel-`.

- [ ] **Step 6: Build it.**
  - Tiles: `<nav aria-label="Projects with a demo">` with one link per featured project that has a demo, name above and prompt below, to `#panel-N`. Left out when fewer than two. They appear once Task 3 registers a demo.
  - Panel N has ground tomato, green, yellow, or pink, in turn. From 1001px: text 5 parts, `data-panel-side` 7 parts, at least the screen's height; below that, one column. `h3` is `clamp(50px, 6.5vw, 134px)`, below 1001px `clamp(46px, 15vw, 140px)`. Panels need `scroll-margin-top: var(--nav-height)`.
  - Order in the text column: name, `metric` as a turned black label, `originOf` with "Proprietary, no public link" when there is no link, description, backed facts as a list, then the case-study button (`aria-label` "Read the case study: NAME" or "See the details: NAME") and the link.
  - `data-panel-side` holds the demo; else screenshots; else the result; else it is left out, and the text takes the full width.
  - Grid: `ground-ink`, `h3` from `restTitle`, filter buttons with `aria-pressed` (kinds without a match are left out), the count in `aria-live="polite"`, `data-testid="project-grid"`. Tiles are `<article>`s with an `h4` button whose click area is the whole tile. Spans apply from 1001px; two columns from 641px; one below.

- [ ] **Step 7: Run** `npm test` and `npm run test:e2e -- e2e/portfolio.spec.js e2e/motion.spec.js e2e/accessibility.spec.js`. Expected: PASS.

- [ ] **Step 8: Commit.** `feat(portfolio): show main projects as panels and the rest as a colour grid`

---

### Task 3: Demos for the first two projects

**Files:**
- Create: `lib/contrast.js`, `lib/demos/{colour,claim}.js`, `components/portfolio/demos/{kit,ColourDemo,ClaimDemo}.jsx`, `components/portfolio/demos/useAutoplay.js`, `__tests__/demoRules.test.js`, `e2e/demos.spec.js`
- Modify: `lib/shopScanner.js` (uses `contrast.js`), `components/portfolio/ProjectPanel.jsx`, `app/globals.css`, `e2e/helpers.js`

**Interfaces, produced:**
- `contrast(a, b): number` and `luminance(rgb)`, channels 0–255; `hslToRgb(h, s, l)`, with `s` and `l` from 0 to 1.
- `SAMPLES: { name, ground }[]`: Contacts `#FFFDF8`, Deals `#FFE08A`, Tasks `#D7F5E6`, Calendar `#FFD3E8`, Reports `#E4DCFF`, Inbox `#FFFFFF`, Notes `#FFD1C7`, Settings `#F4ECDD`. `HUES`: Green 155, Blue 225, Red 8, Violet 262. `checkSamples(hue, lightness): { name, ground, ratio: string, passes: boolean }[]`, with saturation 0.75 and the ratio rounded down to one decimal.
- `newClaim(path: "ask" | "pay")`, `setDay(claim, day)`, `decide(claim, "approve" | "reject" | "receipt")`, `claimView(claim): { status, log: [day, text][], can: { approve, reject, receipt } }`.
- `kit.jsx`: `PushButton({ solid, ...buttonProps })`, `Choice({ label, options: { value, label }[], value, onChange })` (a group of `aria-pressed` buttons), `Slider({ label, value, min, max, step, onChange, valueText })`, `Note({ children })` (mono, 14px).
- `useAutoplay(ref, play: () => stopFn): stop`. Runs `play` once when half of `ref` is on screen. `stop` ends it, or prevents it if it hasn't started. Never runs with reduced motion.

- [ ] **Step 1: Write the failing unit tests.**

```js
const ratios = (hue, l) => checkSamples(hue, l).map((s) => s.ratio).join(" ");
it("calculates the contrast of each sample", () => {
  expect(ratios(155, 0.56)).toBe("1.6 1.2 1.4 1.2 1.2 1.6 1.2 1.4");
  expect(ratios(155, 0.18)).toBe("9.3 7.3 8.1 7.0 7.1 9.4 6.8 8.0");
  expect(checkSamples(155, 0.25).filter((s) => !s.passes).map((s) => s.name)).toEqual(["Notes"]);
});

const at = (claim, day) => claimView(setDay(claim, day));
it("reminds, then marks a forgotten request overdue", () => {
  expect(at(newClaim("ask"), 7).status).toBe("Submitted");
  const late = at(newClaim("ask"), 8);
  expect(late.status).toBe("Overdue");
  expect(late.log.map(([d]) => d)).toEqual([0, 3, 6, 8, 8]);
  expect(late.can).toEqual({ approve: false, reject: false, receipt: false });
});
it("chases a missing receipt after an approval", () => {
  const ok = decide(setDay(newClaim("ask"), 2), "approve");
  expect(claimView(ok)).toMatchObject({ status: "Approved", log: [[0, "Submitted, before the event"], [2, "Approved, funds released"]] });
  expect(at(ok, 16).status).toBe("Overdue");
  const paid = decide(setDay(ok, 12), "receipt");
  expect(at(paid, 20)).toMatchObject({ status: "Completed", log: [[0, expect.any(String)], [2, expect.any(String)], [8, "The event takes place"], [11, "Reminder: the receipt is missing"], [12, "Receipt added"]] });
});
it("pays back a request made after the event", () => {
  const paid = decide(setDay(newClaim("pay"), 1), "approve");
  expect(claimView(paid)).toMatchObject({ status: "Completed", log: [[0, "Submitted, with the receipt"], [1, "Approved, paid back"]] });
  expect(at(newClaim("pay"), 14).status).toBe("Overdue");
});
it("going back in time undoes later decisions", () => {
  const rejected = decide(setDay(newClaim("ask"), 5), "reject");
  expect(at(rejected, 20).log.at(-1)).toEqual([5, "Rejected"]);
  expect(at(rejected, 4).status).toBe("Submitted");
});
```

- [ ] **Step 2: Run them.** `npm test -- __tests__/demoRules.test.js`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement the rules.** Reminders to the approver on days 3 and 6 while undecided. No decision by day 8 (ask) or 14 (pay): "No decision in time: marked overdue", and no decision is possible from then on. On the ask path the event is on day 8, unless the request was rejected. Receipt reminders on days 11 and 14, overdue on 16; a receipt can be added from day 8, once approved. Entries on the same day keep that order. Run `npm test -- __tests__/demoRules.test.js __tests__/shopScanner.test.js`. Expected: PASS.

- [ ] **Step 4: Write the failing browser tests** in `e2e/demos.spec.js`:

Add two helpers to `e2e/helpers.js`, which Tasks 4 to 8 use too: `calmHome(page, options)` (reduced motion, then `openHome`) and `demo(page, id)` (`page.getByTestId("demo-" + id)`).

```js
test("one colour breaks and repairs eight sections", async ({ page }) => {
  await calmHome(page);
  const colour = demo(page, "colour");
  await expect(colour).toContainText("One colour. All 8 sections pass.");
  await colour.getByRole("button", { name: "Break it again" }).click();
  await expect(colour).toContainText("One colour. 8 of 8 sections fail.");
  await colour.getByRole("button", { name: "Fix it once" }).click();
  await expect(colour).toContainText("One colour. All 8 sections pass.");
  await colour.getByRole("slider").fill("25");
  await expect(colour).toContainText("One colour. 1 of 8 sections fails.");
});
test("a request moves through its days", async ({ page }) => {
  await calmHome(page);
  const claim = demo(page, "claim");
  const day = claim.getByRole("slider", { name: "Day" });
  await day.fill("2");
  await claim.getByRole("button", { name: "Approve", exact: true }).click();
  await day.fill("16");
  await expect(claim.getByRole("heading")).toHaveText("Day 16: overdue");
  await expect(day).toHaveAttribute("aria-valuetext", "Day 16: overdue");
  await claim.getByRole("button", { name: "Pay first, claim later" }).click();
  await expect(claim.getByRole("heading")).toHaveText("Day 0: submitted");
});
test("the first two demos play once by themselves", async ({ page }) => {
  await openHome(page);
  await demo(page, "colour").getByRole("list").scrollIntoViewIfNeeded();
  await expect(demo(page, "colour")).toContainText("8 of 8 sections fail", { timeout: 5000 });
  await demo(page, "claim").getByRole("slider").scrollIntoViewIfNeeded();
  await expect(demo(page, "claim").getByRole("heading")).toHaveText("Day 6: submitted", { timeout: 5000 });
});
test("a visitor's choice stops a demo from playing", async ({ page }) => {
  await openHome(page);
  const claim = demo(page, "claim");
  await claim.getByRole("button", { name: "Pay first, claim later" }).dispatchEvent("click");
  await claim.getByRole("slider").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await expect(claim.getByRole("heading")).toHaveText("Day 0: submitted");
});
test("each tile goes to its demo", async ({ page }) => {
  await calmHome(page);
  await page.getByRole("navigation", { name: "Projects with a demo" }).getByRole("link", { name: /Let a receipt run late/ }).click();
  await expect(demo(page, "claim").getByRole("heading")).toBeInViewport();
});
```

- [ ] **Step 5: Run them.** `npm run test:e2e -- e2e/demos.spec.js`. Expected: FAIL, no `demo-colour`.

- [ ] **Step 6: Build the demos,** with the mockup's copy and look.
  - Demo box: `ground-paper`, 5px black border, 12px hard shadow (6px on phones), `data-testid="demo-<id>"`, the result as an `h4`.
  - Colour: starts at lightness 20. Autoplay and "Break it again" glide to 56, "Fix it once" to 18; with reduced motion they jump. The sample list has `data-testid="colour-samples"`, and `axeViolations` leaves it out.
  - Claim: request 2051, "Team dinner", Rp 1,800,000. Autoplay goes from day 0 to 6, 450 ms per day. The stamp reuses `.slip-stamp`: Submitted in violet, Approved and Completed in `#006B42`, Rejected and Overdue in `#A32E16`. The log is a focusable, labelled, scrolling list that stays at its newest line.

- [ ] **Step 7: Run** `npm run test:e2e -- e2e/demos.spec.js e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: PASS.

- [ ] **Step 8: Commit.** `feat(portfolio): add the shared-colour and request demos`

---

### Task 4: Demos for the other two projects

**Files:**
- Create: `lib/demos/{testRun,recall}.js`, `components/portfolio/demos/{SaveDemo,RecallDemo}.jsx`
- Modify: `components/portfolio/ProjectPanel.jsx`, `app/globals.css`, `__tests__/demoRules.test.js`, `e2e/demos.spec.js`

**Interfaces:**
- Consumes: `kit.jsx` and the demo box (Task 3).
- Produces: `STEPS` = Open the sign-in page, Sign in, Add an item, Pay, Check the receipt. `newRun(): { marks, saved, changed: number[], lost: number[] }` with marks pass, pass, fail, null, null, all saved. `mark(run, index, "pass" | "fail")`. `save(run, "before" | "after")`. `newCard(): { reviews, ease, gap, past: { gap, quality }[] }`, `rate(card, quality)`, where `past` keeps the last seven.

- [ ] **Step 1: Write the failing unit tests.**

```js
it("before the fix, saving again erases what wasn't touched", () => {
  const run = save(mark(newRun(), 3, "pass"), "before");
  expect(run.saved).toEqual([null, null, null, "pass", null]);
  expect(run.lost).toEqual([0, 1, 2]);
});
it("after the fix, saving again keeps everything", () => {
  const run = save(mark(newRun(), 3, "pass"), "after");
  expect(run.saved).toEqual(["pass", "pass", "fail", "pass", null]);
  expect(run).toMatchObject({ lost: [], changed: [] });
});
const gaps = (...answers) => answers.reduce(rate, newCard()).past.map((p) => p.gap);
it("schedules words with SM-2", () => {
  expect(gaps(4, 4, 4, 4)).toEqual([1, 6, 15, 38]);
  expect(gaps(3, 3, 3, 3)).toEqual([1, 6, 13, 27]);
  expect(gaps(5, 5, 5, 5)).toEqual([1, 6, 16, 45]);
  expect(gaps(4, 4, 4, 1, 4, 4, 4)).toEqual([1, 6, 15, 1, 1, 6, 12]);
});
```

- [ ] **Step 2: Run them.** `npm test -- __tests__/demoRules.test.js`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement.** SM-2, in this order: an answer below 3 sets `reviews` to 0 and the gap to 1; otherwise the gap is 1, then 6, then `round(gap × ease)` with the ease from before this answer, and `reviews` rises by one. Then `ease = max(1.3, ease + 0.1 − (5 − q)(0.08 + (5 − q) × 0.02))`. It starts at 2.5. Run again. Expected: PASS.

- [ ] **Step 4: Write the failing browser tests:**

```js
test("saving again loses results before the fix and keeps them after", async ({ page }) => {
  await calmHome(page);
  const run = demo(page, "save");
  const again = run.getByRole("button", { name: "Save again" });
  await expect(run.getByRole("heading").first()).toHaveText("3 of 5 results safe");
  await expect(again).toBeDisabled();
  await run.getByRole("button", { name: "Pay: pass" }).click();
  await again.click();
  await expect(run.getByRole("heading").first()).toHaveText("Saved again. 3 results gone.");
  await run.getByRole("button", { name: "After the fix" }).click();
  await run.getByRole("button", { name: "Pay: pass" }).click();
  await again.click();
  await expect(run.getByRole("heading").first()).toHaveText("4 of 5 results safe");
});
test("a German word comes back later each time", async ({ page }) => {
  await calmHome(page);
  const word = demo(page, "recall");
  await expect(word.getByRole("button", { name: "Good" })).toBeDisabled();
  for (const days of ["1 day", "6 days", "15 days"]) {
    await word.getByRole("button", { name: "Show the answer" }).click();
    await expect(word).toContainText("kunci");
    await expect(word.getByRole("button", { name: "Good" })).toBeFocused();
    await word.getByRole("button", { name: "Good" }).click();
    await expect(word.getByRole("heading")).toHaveText(`Back in ${days}`);
    await expect(word.getByRole("button", { name: "Show the answer" })).toBeFocused();
  }
});
```

- [ ] **Step 5: Run them, then build both,** with the mockup's copy and look. Words: der Schlüssel, kunci; die Brücke, jembatan; das Fenster, jendela; der Regenschirm, payung; die Erdbeere, stroberi, with `lang="de"` and `lang="id"`. Answers: Forgot 1, Hard 3, Good 4, Easy 5. Expected: FAIL before, PASS after, for `e2e/demos.spec.js` and `e2e/accessibility.spec.js`.

- [ ] **Step 6: Commit.** `feat(portfolio): add the lost-results and flashcard demos`

---

### Task 5: Experience as folders

**Files:**
- Create: `lib/roleDemos.js`, `__tests__/roleDemos.test.js`, `e2e/experience.spec.js`
- Modify: `components/portfolio/Experience.jsx`, `app/globals.css`, `e2e/accessibility.spec.js`

**Interfaces, produced:** `roleDemoFor(exp): "systems" | "staff" | "compare" | "schedule" | "scores" | null`. It matches company and a part of the role, ignoring case, like `certificatesForExperience`: SoftwareSeni + "developer"; SoftwareSeni + "bootcamp"; RSU Mitra Paramedika + "designer"; Lazismu Yogyakarta + "project manager"; Ahmad Dahlan University + "lab assistant". `Experience.jsx` holds a `ROLE_DEMOS` map from id to component, empty until Task 6.

- [ ] **Step 1: Write the failing tests.**

```js
// roleDemos.test.js
it("gives each default role its demo", () =>
  expect(PORTFOLIO_DEFAULTS.experience.map(roleDemoFor)).toEqual(["systems", "staff", "compare", "schedule", "scores"]));
it("gives an unknown or empty role none", () => {
  for (const exp of [{ company: "Other", role: "Developer" }, { company: null, role: null }, {}]) expect(roleDemoFor(exp)).toBeNull();
});

// experience.spec.js
const folders = (page) => page.locator("#experience details");
test("every folder shows its role, and only the first is open", async ({ page }) => {
  await calmHome(page);
  await expect(folders(page)).toHaveCount(5);
  await expect(page.locator("#experience details[open]")).toHaveCount(1);
  for (const { role, company, period } of PORTFOLIO_DEFAULTS.experience) {
    const front = folders(page).filter({ hasText: role }).locator("summary");
    for (const text of [role, company, period]) await expect(front).toContainText(text);
  }
});
test("all folders open and close with one button", async ({ page }) => {
  await calmHome(page);
  const all = (name) => page.getByRole("button", { name });
  await all("Open all folders").click();
  await expect(page.locator("#experience details[open]")).toHaveCount(5);
  await folders(page).first().locator("summary").click();
  await all("Open all folders").click();
  await all("Close all folders").click();
  await expect(page.locator("#experience details[open]")).toHaveCount(0);
});
test("a folder opens by keyboard and its certificate opens in the viewer", async ({ page }) => {
  await calmHome(page);
  const bootcamp = folders(page).filter({ hasText: "Bootcamp" });
  await bootcamp.locator("summary").focus();
  await page.keyboard.press("Enter");
  const button = bootcamp.getByRole("button", { name: "See the certificate" });
  await button.click();
  await page.getByRole("button", { name: "Close certificate" }).click();
  await expect(button).toBeFocused();
});
test("a role with only a name works, and content arriving late keeps the first folder open", async ({ page }) => {
  await openHome(page, { content: { experience: [{ role: "Helper" }, { role: "Cook", company: "Other", tags: null, description: null }] } });
  await expect(folders(page)).toHaveCount(2);
  await expect(page.locator("#experience details[open]")).toContainText("Helper");
});
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("a folder still opens", async ({ page }) => {
    await page.goto("/");
    await folders(page).nth(3).locator("summary").click();
    await expect(page.getByText("Coordinated programmes for a non-profit")).toBeVisible();
  });
});
```

In `accessibility.spec.js`, add for both themes "Experience stays readable with every folder open", and open all folders in the whole-page test.

- [ ] **Step 2: Run them.** `npm test -- __tests__/roleDemos.test.js` and `npm run test:e2e -- e2e/experience.spec.js`. Expected: FAIL.

- [ ] **Step 3: Build it.**
  - Each role is a `<details>`. It opens without JavaScript, and the browser's find-in-page can look inside. `open` is React state, kept in step through `onToggle`. Folders are identified by position, so late content doesn't close the first one.
  - `summary`: a tab with the period, moved 14% further right for each role (7% on phones); then `h3` at `clamp(38px, 7.2vw, 128px)`, company, and a + sign that turns 45° when open. Grounds: yellow, pink, green, tomato, cream, in turn. Each folder overlaps the one before by 46px.
  - Inside: a `ground-paper` sheet, turned −0.4°. Text 5 parts, demo 7 parts from 1001px; text only, at most 42em wide, when there is no demo.
  - Opening slides with `::details-content` and `interpolate-size`. Browsers without them open at once. No movement with reduced motion.
  - Certificate button: "See the certificate", or "See the certificates (3)". It opens the existing viewer, so the visitor keeps their place. In the mockup it jumped to the desk.

- [ ] **Step 4: Run** `npm test` and `npm run test:e2e -- e2e/experience.spec.js e2e/portfolio.spec.js e2e/motion.spec.js e2e/accessibility.spec.js`. Expected: PASS.

- [ ] **Step 5: Commit.** `feat(portfolio): keep each role in a folder`

---

### Task 6: One thing to try in each folder

**Files:**
- Create: `lib/demos/{systems,staff,schedule,scores}.js`, `components/portfolio/demos/{SystemsDemo,StaffDemo,CompareDemo,ScheduleDemo,ScoresDemo}.jsx`
- Modify: `components/portfolio/Experience.jsx`, `app/globals.css`, `__tests__/demoRules.test.js`, `e2e/experience.spec.js`

**Interfaces:**
- Consumes: `kit.jsx` (Task 3), `ROLE_DEMOS` (Task 5), `ProjectDialog` (Task 1).
- Produces:
  - `workedOn(projects): project[]`: those that exist, in this order: Reimbursement & Budget System, Test Management Platform, QA Automation Suite, Company Website, Internal AI Prompt Library, AI Meeting Brief Generator, Client Marketing Site. `systemsTitle(count)`: "Seven things I worked on. Pick one.", "One thing I worked on.".
  - `PEOPLE: { name, skills }[]`: Ayu: Laravel, Vue, Figma. Bagas: Laravel, MySQL. Citra: Figma, Research. Dimas: Vue, MySQL. Eka: Laravel, Research. Fajar: MySQL, Figma. Gita: Vue, Research. Hadi: Laravel, Vue, MySQL. `peopleWith(skills: string[], deleted: string[]): person[]`.
  - `planFor(weeksLate): { funding, prepare, event, spare }`, the first three as `{ start, length }` in weeks; `planMessage(spare): string`.
  - `SCORES` (29): 52 55 58 60 61 63 64 66 67 68 68 70 71 72 72 73 74 75 75 76 77 78 79 80 81 83 85 88 91. `summary(own): { mean, median }`.

- [ ] **Step 1: Write the failing unit tests.**

```js
it("lists the systems that are in the content", () => {
  expect(workedOn(PORTFOLIO_DEFAULTS.projects)).toHaveLength(7);
  expect(workedOn([{ name: "Company Website" }, { name: "x" }]).map((p) => p.name)).toEqual(["Company Website"]);
  expect(workedOn(undefined)).toEqual([]);
});
it("finds people with every chosen skill", () => {
  const names = (...args) => peopleWith(...args).map((p) => p.name);
  expect(names(["Laravel"], [])).toEqual(["Ayu", "Bagas", "Eka", "Hadi"]);
  expect(names(["Laravel", "Vue"], ["Ayu"])).toEqual(["Hadi"]);
  expect(names([], [])).toHaveLength(8);
});
it("says when late funding must be raised", () => {
  expect([0, 1, 2, 3, 4, 5].map((w) => planMessage(planFor(w).spare))).toEqual([
    "On track, with 2 weeks to spare", "On track, with 2 weeks to spare", "Flag it now: only 1 week to spare",
    "Flag it now: no room left", "Too late by 1 week. This needed a flag earlier.", "Too late by 2 weeks. This needed a flag earlier.",
  ]);
});
it("one score moves the mean more than the median", () => {
  const shown = (own) => Object.values(summary(own)).map((n) => n.toFixed(1));
  expect(shown(0)).toEqual(["69.4", "72.0"]);
  expect(shown(74)).toEqual(["71.9", "72.5"]);
  expect(shown(100)).toEqual(["72.7", "72.5"]);
});
```

- [ ] **Step 2: Run them, then implement.** `npm test -- __tests__/demoRules.test.js`. Expected: FAIL, then PASS. The plan: funding starts in week 2 and takes 3 weeks plus the delay; preparing starts when the funds are in and takes 3; the event is in week 9 or after preparing; the agreed date is week 11, and `spare` is 11 minus the event's start.

- [ ] **Step 3: Write the failing browser tests** in `e2e/experience.spec.js`, in a group whose `beforeEach` calls `calmHome` and presses "Open all folders":

```js
test("a system opens its project and gives the focus back", async ({ page }) => {
  const button = demo(page, "systems").getByRole("button", { name: "Company Website" });
  await button.click();
  await expect(page.getByRole("dialog", { name: /^Company Website/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});
test("people can be deleted together and restored, but not in view only", async ({ page }) => {
  const staff = demo(page, "staff");
  await expect(staff).toContainText("4 of 8 people know Laravel");
  await staff.getByRole("checkbox", { name: /Ayu/ }).check();
  await staff.getByRole("checkbox", { name: /Eka/ }).check();
  await staff.getByRole("button", { name: "Delete 2" }).click();
  await expect(staff).toContainText("2 deleted. Nothing is lost: restore brings them back.");
  await staff.getByRole("button", { name: "View only" }).click();
  await expect(staff.getByRole("button", { name: "Restore 2" })).toBeDisabled();
  await expect(staff.getByRole("checkbox").first()).toBeDisabled();
  await staff.getByRole("button", { name: "View only" }).click();
  await staff.getByRole("button", { name: "Restore 2" }).click();
  await expect(staff.getByRole("checkbox")).toHaveCount(4);
});
test("the sliders change what they stand beside", async ({ page }) => {
  await demo(page, "schedule").getByRole("slider").fill("4");
  await expect(demo(page, "schedule")).toContainText("Too late by 1 week.");
  await demo(page, "scores").getByRole("slider").fill("0");
  await expect(demo(page, "scores")).toContainText("Mean 69.4, median 72.0");
  await demo(page, "compare").getByRole("slider").fill("80");
  await expect(demo(page, "compare").getByTestId("compare-line")).toHaveAttribute("style", /80%/);
});
```

- [ ] **Step 4: Build them,** with the mockup's copy and look, and two differences. Schedule labels stand beside their bars, because inside they don't fit on a phone. After deleting, the focus goes to "Restore"; after restoring, to "View only"; it is never lost on a disabled button. The screens in Compare are inline SVG, `aria-hidden`, with the mockup's note that they aren't the hospital's real screen. `SystemsDemo` gets the dialog's `onOpen({ project, opener })` from `Experience`, and is left out when `workedOn` is empty.

- [ ] **Step 5: Run** `npm test` and `npm run test:e2e -- e2e/experience.spec.js e2e/accessibility.spec.js e2e/portfolio.spec.js`. Expected: PASS.

- [ ] **Step 6: Commit.** `feat(portfolio): add something to try to each role`

---

### Task 7: The certificate desk

**Files:**
- Create: `lib/desk.js`, `__tests__/desk.test.js`, `components/portfolio/CertificateDesk.jsx`, `e2e/certificates.spec.js`
- Modify: `components/portfolio/Certificates.jsx`, `app/globals.css`, `e2e/{portfolio,accessibility}.spec.js`

**Interfaces, produced, in `lib/desk.js`:**
- `SHEETS: { certificate, page, name }[]`, one per page in `CERTIFICATES` (8). The name is the title, plus ", CAPTION" when a certificate has several pages.
- A place is `{ x, y, turn, z }`: the centre as a share of the desk, degrees, and order. `scattered(slim: boolean): place[]` and `piles(slim): place[]`. Sizes are `{ width, height }` in px.
- `pointOn(place, u, v, desk, card): { x, y }`, `hit(point, places, desk, cards): { index, u, v } | null` (the topmost sheet), `fitLens(point, radius, desk): { x, y }` (the nearest point where the whole lens is on the desk).
- `QUESTIONS: { question, answer, sheet: index, areas: [left, top, right, bottom][] }[]` and `answered(hit): index | -1`.

| Values | |
|---|---|
| Wide desk: x, y, turn | .13 .26 −6; .38 .22 4; .63 .28 −4; .87 .25 6; .14 .72 5; .39 .76 −4; .62 .71 3; .86 .75 −5 |
| Slim desk (under 700px) | .27 .12 −5; .74 .14 4; .27 .33 3; .73 .36 −4; .28 .56 −3; .74 .59 4; .27 .78 3; .72 .82 −3 |
| Piles, `k` counting within a pile | wide: x `(work ? .16 : .63) + .07k`, y `.32 + .12k`; slim: x `.3 + .13k`, y `(work ? .2 : .64) + .045k`; turn −3 or 3, in turn |
| "On what day did the bootcamp end?" 18 August 2025 | `softwareseni-start`, page 1: .27 .53 .42 .61; .07 .65 .23 .73 |
| "Who signed as AIESEC in UGM's president?" Dhita Chandra | `aiesec-future-leaders`, page 1: .12 .83 .37 .96 |
| "When was the last lab certificate signed?" 30 August 2024 | `lab-assistant`, page 3: .61 .65 .87 .74 |

- [ ] **Step 1: Write the failing unit tests.**

```js
const desk = { width: 1440, height: 800 };
const cards = SHEETS.map(({ page }) => ({ width: 346, height: (346 * page.height) / page.width }));
it("finds the same spot on a turned sheet again", () => {
  const places = scattered(false);
  places.forEach((place, i) => {
    const found = hit(pointOn(place, 0.3, 0.8, desk, cards[i]), [place], desk, [cards[i]]);
    expect(found.u).toBeCloseTo(0.3);
    expect(found.v).toBeCloseTo(0.8);
  });
});
it("takes the topmost sheet, and nothing beside the sheets", () => {
  const pile = [1, 3, 2].map((z) => ({ x: 0.5, y: 0.5, turn: 0, z }));
  expect(hit({ x: 0.5, y: 0.5 }, pile, desk, cards).index).toBe(1);
  expect(hit({ x: 0.01, y: 0.01 }, pile, desk, cards)).toBeNull();
});
it("keeps the whole glass on the desk", () => {
  expect(fitLens({ x: 0.99, y: 0.5 }, 160, desk)).toEqual({ x: 1 - 160 / 1440, y: 0.5 });
  expect(fitLens({ x: 0.5, y: 0.5 }, 160, desk)).toEqual({ x: 0.5, y: 0.5 });
});
it("knows each answer and has a place for every sheet", () => {
  expect(SHEETS).toHaveLength(8);
  for (const slim of [true, false]) for (const places of [scattered(slim), piles(slim)]) expect(places).toHaveLength(8);
  QUESTIONS.forEach(({ sheet, areas: [[l, t, r, b]] }, i) =>
    expect(answered({ index: sheet, u: (l + r) / 2, v: (t + b) / 2 })).toBe(i));
  expect(answered({ index: 0, u: 0.99, v: 0.01 })).toBe(-1);
  expect(answered(null)).toBe(-1);
});
```

- [ ] **Step 2: Run them, then implement.** `npm test -- __tests__/desk.test.js`. Expected: FAIL, then PASS. If `CERTIFICATES` later has more pages than the tables, `scattered` reuses the places from the start.

- [ ] **Step 3: Write the failing browser tests** in `e2e/certificates.spec.js`. `status(page)` is `getByTestId("desk-status")`, `deskOf(page)` is `getByTestId("desk")`, and `lensOf(page)` is the button named /^Magnifier/.

```js
test("Show me finds every answer, with the whole glass on the desk", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await calmHome(page);
    for (const [question, answer] of [[/bootcamp end/, "18 August 2025"], [/AIESEC in UGM/, "Dhita Chandra"], [/last lab certificate/, "30 August 2024"]]) {
      await page.getByTestId("questions").getByRole("listitem").filter({ hasText: question }).getByRole("button", { name: "Show me" }).click();
      await expect(status(page)).toHaveText(`Found it: ${answer}`);
      const [lens, desk] = [await lensOf(page).boundingBox(), await deskOf(page).boundingBox()];
      expect(lens.x).toBeGreaterThanOrEqual(desk.x - 1);
      expect(lens.x + lens.width).toBeLessThanOrEqual(desk.x + desk.width + 1);
      expect(lens.y + lens.height).toBeLessThanOrEqual(desk.y + desk.height + 1);
    }
  }
});
test("the magnifier and a certificate move by mouse and by arrow keys", async ({ page, isMobile }) => {
  test.skip(isMobile, "fingers are tested below");
  await calmHome(page);
  await deskOf(page).scrollIntoViewIfNeeded();
  for (const thing of [lensOf(page), deskOf(page).getByRole("button", { name: /^START Bootcamp/ })]) {
    const start = await thing.boundingBox();
    await thing.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => Math.round((await thing.boundingBox()).x - start.x)).toBe(16);
  }
  const box = await lensOf(page).boundingBox();
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 120, y + 40, { steps: 5 });
  await page.mouse.up();
  const moved = await lensOf(page).boundingBox();
  expect(Math.round(moved.x - box.x)).toBe(-120);
});
test("a finger scrolls on a certificate and drags only the magnifier", async ({ page, isMobile }) => {
  test.skip(!isMobile, "touch only");
  await calmHome(page);
  await expect(lensOf(page)).toHaveCSS("touch-action", "none");
  const sheet = deskOf(page).getByRole("button", { name: /^START Bootcamp/ });
  await expect(sheet).toHaveCSS("touch-action", "auto");
  const before = await sheet.evaluate((el) => el.style.cssText);
  await sheet.dispatchEvent("pointerdown", { pointerType: "touch", button: 0, clientX: 50, clientY: 50 });
  await sheet.dispatchEvent("pointermove", { pointerType: "touch", clientX: 120, clientY: 90 });
  expect(await sheet.evaluate((el) => el.style.cssText)).toBe(before);
  await sheet.tap();
  await expect(status(page)).toContainText("START Bootcamp");
});
test("sorting says which pile is which, and everything goes back", async ({ page }) => {
  await calmHome(page);
  await page.getByRole("button", { name: "Sort into two piles" }).click();
  await expect(page.locator("#certificates")).toContainText("Work & teaching");
  await page.getByRole("button", { name: "Put it all back" }).click();
  await expect(page.getByRole("button", { name: "Sort into two piles" })).toBeVisible();
});
test("the list has every certificate, its viewer, and a way to magnify each page", async ({ page }) => {
  await calmHome(page);
  const list = page.getByTestId("certificate-list");
  await expect(list.getByRole("listitem")).toHaveCount(6);
  await expect(list.getByRole("button", { name: /^Magnify/ })).toHaveCount(8);
  await list.getByRole("button", { name: /^Open full size: Lab Assistant/ }).click();
  await expect(page.locator("dialog[open]")).toContainText("1 / 3");
});
```

Existing tests that open a viewer by `/^View certificate:/` now use `/^Open full size:/`: two in `portfolio.spec.js`, one in `accessibility.spec.js`.

- [ ] **Step 4: Run them.** `npm run test:e2e -- e2e/certificates.spec.js`. Expected: FAIL, no `questions`.

- [ ] **Step 5: Build it.**
  - Sheets are placed with `left`, `top`, and a transform in percentages, so the server's HTML is already right. Only the magnified copy needs the desk's size in px, from a `ResizeObserver`. Crossing 700px puts everything back.
  - Each sheet and the lens is a `<button>`. The lens is called "Magnifier. The arrow keys move it.", and its copy of the desk is `aria-hidden`. Arrows move 16px, with Shift 60px. Centres stay between 2% and 98%. A move under 5px counts as a click, which puts the lens on that sheet.
  - Images are plain `<img loading="lazy">` with the original file, 605 kB for all eight. The sheet and its copy then share one download, which `next/image` with two sizes would not.
  - "Show me" and "Magnify": bring the sheet to the top, take `pointOn`, and if `fitLens` differs, shift the sheet by that difference. Then the spot stays under the glass and the glass stays on the desk. Scroll the desk to the middle of the screen, and focus the lens.
  - Status (`data-testid="desk-status"`, `aria-live="polite"`): "Found it: ANSWER", "Under the magnifier: NAME", or "Nothing under the magnifier". After sorting: "Left: Work & teaching. Right: Organisations & activities.", on a slim desk "Top" and "Bottom", from `CERTIFICATE_GROUPS`.
  - Questions (`data-testid="questions"`): before, "Find it under the magnifier." and "Show me"; after, the answer, "Look again", and a "Found" stamp. Strength: a slider from 2 to 5 in steps of 0.5, starting at 3.
  - List (`data-testid="certificate-list"`): date, title, issuer, summary, one "Open full size", and one "Magnify" per page, which names the page when there are several.

- [ ] **Step 6: Run** `npm test` and `npm run test:e2e -- e2e/certificates.spec.js e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: PASS.

- [ ] **Step 7: Commit.** `feat(portfolio): lay the certificates on a desk with a magnifier`

---

### Task 8: Tapes, and the page without JavaScript

**Files:**
- Create: `lib/tapeFacts.js`, `components/portfolio/Tape.jsx`, `__tests__/tapeFacts.test.js`, `e2e/tape.spec.js`
- Modify: `app/page.jsx`, `app/layout.jsx` (the `noscript` style), `app/globals.css`, components with `data-needs-js`

**Interfaces:**
- Consumes: `backedFacts` (Task 2), `isKind` (Task 2).
- Produces: `projectTape(projects): string[]`, `experienceTape(experience): string[]`, `<Tape section="projects" | "experience" />`.

| Tape | Text | `from` |
|---|---|---|
| projects | 9 confirmed bugs | 9 confirmed bugs |
| | about 160 tests in 13 files | About 160 tests across 13 files |
| | two approval paths | Two approval paths |
| | a Go backend, one route at a time | moved to it one route at a time |
| | German from A1 to B2 | from A1 to B2 |
| | 16 projects; 3 apps live to try | counted; each left out below 2 |
| experience | user research with 50 people at a hospital | user research with 50 participants |
| | around 30 students per class | around 30 students per class |
| | teams of three to six | teams of three to six |
| | lab sessions for five courses | Five courses over three semesters (in `CERTIFICATES`) |
| | an admin system built with a team of about ten | team of about ten |
| | planning schedules and budgets | planning schedules and budgets |

- [ ] **Step 1: Write the failing tests.**

```js
// tapeFacts.test.js
it("the default content backs every fact", () => {
  expect(projectTape(PORTFOLIO_DEFAULTS.projects)).toHaveLength(7);
  expect(projectTape(PORTFOLIO_DEFAULTS.projects).slice(-2)).toEqual(["16 projects", "3 apps live to try"]);
  expect(experienceTape(PORTFOLIO_DEFAULTS.experience)).toHaveLength(6);
});
it("leaves out what the content doesn't say", () => {
  expect(projectTape([{ name: "x" }])).toEqual([]);
  expect(projectTape(undefined)).toEqual([]);
  expect(experienceTape([])).toEqual(["lab sessions for five courses"]);
});

// tape.spec.js
const tape = (page) => page.getByTestId("tape-projects");
const offset = (page) => tape(page).locator(".tape-track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
test("a tape moves until it is paused", async ({ page }) => {
  await openHome(page);
  await tape(page).scrollIntoViewIfNeeded();
  const start = await offset(page);
  await expect.poll(() => offset(page)).not.toBe(start);
  await tape(page).getByRole("button", { name: "Pause the moving facts" }).click();
  const stopped = await offset(page);
  await page.waitForTimeout(500);
  expect(await offset(page)).toBe(stopped);
});
test("with reduced motion the tapes stand still and have no button", async ({ page }) => {
  await calmHome(page);
  await expect(tape(page).locator(".tape-track")).toHaveCSS("animation-name", "none");
  await expect(tape(page).getByRole("button", { includeHidden: true })).toBeHidden();
});
test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the work is readable and nothing dead is shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#panel-0")).toContainText("each re-checked by hand");
    await expect(page.getByTestId("certificate-list")).toBeVisible();
    for (const el of await page.locator("[data-needs-js]").all()) await expect(el).toBeHidden();
    expect(await page.locator("[data-needs-js]").count()).toBeGreaterThan(8);
  });
});
```

- [ ] **Step 2: Run them.** `npm test -- __tests__/tapeFacts.test.js` and `npm run test:e2e -- e2e/tape.spec.js`. Expected: FAIL.

- [ ] **Step 3: Build it.**
  - Tape: a `<div>` between Projects and Experience (`ground-yellow`, −1.4°) and between Experience and About (`ground-pink`, 1.2°, since About is green). It is wider than the screen, inside a box that clips only sideways, and overlaps both neighbours by 26px. The track holds enough equal copies to fill 3440px, at least two, moves by one copy in 60 s, and is `aria-hidden`: every fact is also in the text. The button stays at the right, outside the track, and says "Move the facts" when paused. No facts: no tape.
  - `noscript`: add `[data-needs-js]{display:none!important}` and stop `.tape-track`. Put `data-needs-js` on the demo tiles, every demo box in panels and folders, the filters, the case-study and certificate buttons, "Open all folders", the questions, the desk with its tools, and the tape buttons.

- [ ] **Step 4: Run** `npm test` and `npm run test:e2e -- e2e/tape.spec.js e2e/portfolio.spec.js e2e/motion.spec.js`. Expected: PASS, including "home renders every section in order".

- [ ] **Step 5: Commit.** `feat(portfolio): add moving facts, and hide what needs JavaScript without it`

---

### Task 9: Section colours in the navigation

**Files:**
- Modify: `components/portfolio/Nav.jsx`, `e2e/portfolio.spec.js`

- [ ] **Step 1: Write the failing test.**

```js
for (const theme of ["dark", "light"]) {
  test(`each navigation link carries its section's colour (${theme})`, async ({ page, isMobile }) => {
    await openHome(page, { theme });
    if (isMobile) await page.getByRole("button", { name: "Toggle menu" }).click();
    for (const [label, id] of [["Play", "approve"], ["Experience", "experience"], ["About", "about"], ["Skills", "skills"], ["Education", "education"], ["Certificates", "certificates"]]) {
      const link = page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: label, exact: true }).filter({ visible: true });
      const ground = await page.locator(`#${id}`).evaluate((el) => getComputedStyle(el).backgroundColor);
      await expect(link.locator("[data-swatch]"), label).toHaveCSS("background-color", ground);
    }
  });
}
```

- [ ] **Step 2: Run it.** `npm run test:e2e -- e2e/portfolio.spec.js -g "section's colour"`. Expected: FAIL, no `data-swatch`.

- [ ] **Step 3: Build it.** An `aria-hidden` bar with `data-swatch`, the section's `ground-*` class, and a 1px outline in the navigation's text colour. From 1024px it is 6px high, above the label and as wide; for the current link 10px. In the menu it is a 20px square before the label. Projects shows tomato, green, yellow, and pink as four equal hard-edged parts. Links stay at least 44px high, and all seven still fit at 1024px.

- [ ] **Step 4: Run** `npm run test:e2e -- e2e/portfolio.spec.js e2e/accessibility.spec.js -g "navigation|nav |menu|Play"`. Expected: PASS.

- [ ] **Step 5: Commit.** `feat(portfolio): show each section's colour in the navigation`

---

### Task 10: Whole-page check

**Files:** Modify only what a check finds.

- [ ] **Step 1: Run everything.** `npm run lint`, `npm test`, `npm run test:e2e`, `npm audit --omit=dev --audit-level=high`. Expected: 0 lint problems, all tests pass, 0 vulnerabilities.
- [ ] **Step 2: Speed.** Repeat Task 1's five Lighthouse runs. Expected: the median is not lower than the baseline. If it is, first load the demos with `next/dynamic`, keeping their server HTML.
- [ ] **Step 3: Live content.** Save `https://portfolio-nara.vercel.app/api/portfolio` to the scratch folder, and open the page with it as the stubbed response. Expected: the same four panels with demos, three facts each, five folders with their demos, and both tapes.
- [ ] **Step 4: Look at it.** Screenshots of the three sections at 390, 1024, 1440, and 1920px, with all folders open and every demo in a second state. Compare with the mockup. Check that the chat button covers no control at rest, and that no text runs out of its box.
- [ ] **Step 5: Commit** any fix with its test, then run the final review from the executing skill. Ask the owner before pushing.
