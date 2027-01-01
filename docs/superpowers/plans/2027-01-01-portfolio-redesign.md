# Portfolio Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the public page in the approved full-colour style, with two small toys near the top: an approval race and a bug hunt.

**Architecture:**
- Existing sections are reworked in place. A shared `Section` sets each section's ground colour by redefining the CSS colour variables, so existing classes such as `text-text-muted` work on every ground.
- Each toy is a plain reducer or function in `lib/`, tested alone, plus a component that draws it and owns the timers.
- Every restyled section is added to one accessibility spec, which checks contrast, WCAG rules, and text size in both themes.

**Tech Stack:** Next.js 16.5 (App Router), React 19, plain JS, Tailwind 3.4, Motion, Anime.js, Vitest + Testing Library, Playwright 1.66, axe-core 4.14.

**Spec:** docs/superpowers/specs/2027-01-01-portfolio-redesign-design.md

## Global Constraints

- Text is at least 14px, with contrast of at least 4.5:1, in both themes. Works by keyboard, on a 320px screen, and with reduced motion.
- Never use these for text: amber on cream (1.89), brown on amber (3.05), muted on green (3.48).
- Square corners and solid colours. No glass, glow, gradient text, grain, or decorative numbers. No scores, countdown, sound, or WebGL.
- Existing section `id`s stay. No database schema change, no new dashboard fields, no Tailwind v4, no new UI library. The only new direct dependency is `axe-core` (dev).
- Content comes from `/api/portfolio`, with `lib/portfolioDefaults.js` until then. Every section must survive missing optional fields.
- Dashboard, login, and privacy pages change only in font and muted colour.
- Confidential products and clients stay unnamed. Both toys say what is made up.
- With reduced motion, toy results arrive after 120 ms and nothing slides.
- All work stays on `feat/portfolio-redesign`. Pushing, opening a PR, and merging each need the owner's yes. A merge to `main` deploys to production.
- Playwright reuses a server already on port 3123, which may be an old build. Make sure nothing listens there before each e2e run.

## Review Focus

- "Break something" on a phone: the result must be visible without more scrolling. The heading, text, and buttons alone can fill the screen. (Task 5)
- "Break something" pressed twice, or during a round: one fresh round and one result, with no late arrival from the old round. (Tasks 2 and 5)
- "Start over" pressed while the scanner runs: the late result must not appear on the cleaned page. (Task 3)
- Dashboard content with one project, no featured project, or no case-study result: no crash and no empty "Result" label. (Task 7)
- A long or descending name from the dashboard ("Peggy Quigley", or one 20-letter word at 320px): letters aren't clipped and the page doesn't scroll sideways. (Task 5)

## File Map

| File | Responsibility |
|---|---|
| `components/shared/Section.jsx` (new) | Ground, width, heading, reveal |
| `lib/resultDelay.js` (new) | 120 ms under reduced motion, else the given delay |
| `lib/approvalRace.js`, `components/portfolio/ApprovalRace.jsx` (new) | Toy 1: rule, display |
| `lib/bugHunt.js`, `lib/shopScanner.js`, `components/portfolio/BugHunt.jsx`, `components/portfolio/SampleShop.jsx` (new) | Toy 2: state, scanner, display, sample page |
| `lib/shopTests.js` (new) | The seven tests as text |
| `lib/testResults.js` (new) | Dated CI numbers |
| `lib/featuredProjects.js` (new) | Featured and other projects |
| `e2e/helpers.js`, `e2e/accessibility.spec.js`, `e2e/toys.spec.js`, `e2e/shop-bugs.spec.js` (new) | Browser checks |
| `app/layout.jsx`, `app/globals.css`, `tailwind.config.js`, `app/page.jsx` | Font, colours, page order |
| `components/portfolio/*`, `components/chat/*` | Restyle in place |

---

### Task 1: Foundation, with Experience as the first section

**Files:**
- Create: `components/shared/Section.jsx`, `e2e/helpers.js`, `e2e/accessibility.spec.js`
- Modify: `app/layout.jsx`, `app/globals.css`, `tailwind.config.js`, `app/page.jsx`, `components/portfolio/Experience.jsx`, `e2e/fonts.spec.js`, `package.json`

**Interfaces, produced:**
- `<Section id ground title={ReactNode} className? children>`. `ground` is `"night" | "cream" | "green" | "rust" | "amber"`. Renders `<section id className={"ground-" + ground}>`, an `<h2 className="headline">`, and exactly one `Reveal` (`amount={0.05}`) around the heading and children.
- CSS classes `.site`, `.ground-*`, `.headline`.
- `e2e/helpers.js`:
  - `openHome(page, { theme = "dark", content = {} } = {})`: stubs `/api/portfolio` with `{ content }`, sets `nara-theme`, opens `/`.
  - `showSection(page, id)`: scrolls to `#id` and waits until its `[data-reveal-section]` and `[data-hero-item]` elements have opacity 1.
  - `smallText(page, selector)`: `[{ text, px }]` for visible text under 14px.
  - `axeViolations(page, selector)`: `[{ id, targets }]` for tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, excluding `[data-testid="sample-shop"]`.

- [ ] **Step 1: Record the speed baseline before any change.** Build and start the app on port 3123 with the `env` block from `playwright.config.mjs`. Run this five times and keep the median score:

```bash
npx lighthouse@13.9.1 http://127.0.0.1:3123/ --only-categories=performance --form-factor=mobile --output=json --output-path=<scratch>/before-N.json --chrome-flags=--headless=new
```

Expected: five JSON files with `categories.performance.score`. Keep the numbers for Task 12, then stop that server.

- [ ] **Step 2: Add the dev dependency.** Run `npm install --save-dev axe-core@^4.14.0`. Expected: `axe-core` under `devDependencies`, no other version changed in `package.json`.

- [ ] **Step 3: Write the helpers and failing tests.** Load axe with `page.evaluate(source of node_modules/axe-core/axe.min.js)`. `addScriptTag` is blocked by the site's CSP; `evaluate` works (both tried).

```js
// e2e/accessibility.spec.js
const FINISHED = ["experience"]; // each task adds the sections it restyles
for (const theme of ["dark", "light"]) {
  for (const id of FINISHED) {
    test(`${id} is readable and accessible (${theme})`, async ({ page }) => {
      await openHome(page, { theme });
      await showSection(page, id);
      expect(await smallText(page, `#${id}`)).toEqual([]);
      expect(await axeViolations(page, `#${id}`)).toEqual([]);
    });
  }
}
```

In `e2e/fonts.spec.js`, expect `Archivo` for `.font-display` and `body`, and add:

```js
test("the narrow width of Archivo is really loaded", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const [narrow, normal] = await page.evaluate(() =>
    ["62%", "100%"].map((stretch) => {
      const el = document.createElement("span");
      el.textContent = "Mohammad Amirul";
      el.style.cssText = `position:absolute;font:800 100px var(--font-archivo);font-stretch:${stretch}`;
      document.body.append(el);
      return el.getBoundingClientRect().width;
    })
  );
  expect(narrow).toBeLessThan(normal * 0.85);
});
```

- [ ] **Step 4: Run them.** `npx playwright test e2e/fonts.spec.js e2e/accessibility.spec.js --project=desktop`. Expected: FAIL on the font name, the width, and Experience's small text.

- [ ] **Step 5: Fonts.** In `app/layout.jsx`, replace Fraunces and Inter with `Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" })`. Point Tailwind's `display` and `sans`, and `body`, at `--font-archivo`, with `"Arial Narrow", Arial, sans-serif` as fallback for `display`. Remove `font-feature-settings`, which was for Inter.

- [ ] **Step 6: Colours.** In `:root, .dark`, `--color-muted` becomes `168 149 127`. In `.light`, it becomes `107 88 66`. Everything else at root stays, for the dashboard. Add a `<div className="site">` inside `MotionConfig` in `app/page.jsx`, around everything. It has a solid background, which hides the body's grain. Public values:

| Variable | `.site` | `.light .site` | cream | green | rust | amber |
|---|---|---|---|---|---|---|
| bg | `11 9 7` | `255 253 248` | `244 236 221` | `14 75 58` | `163 46 22` | `224 163 46` |
| text | `244 236 221` | `11 9 7` | `11 9 7` | `244 236 221` | `244 236 221` | `11 9 7` |
| muted | `168 149 127` | `107 88 66` | `107 88 66` | `244 236 221` | `244 236 221` | `11 9 7` |
| accent, accent-2 | `224 163 46` | `163 46 22` | `163 46 22` | `255 217 138` | `255 217 138` | `11 9 7` |
| accent-hover | `255 217 138` | `11 9 7` | `11 9 7` | `244 236 221` | `244 236 221` | `11 9 7` |
| border | `58 49 40` | `11 9 7` | `11 9 7` | `244 236 221` | `244 236 221` | `11 9 7` |
| surface | `18 15 11` | `255 253 248` | `255 253 248` | `14 75 58` | `163 46 22` | `255 253 248` |
| surface-2 | `28 23 17` | `244 236 221` | `255 253 248` | `14 75 58` | `163 46 22` | `255 253 248` |
| success | unchanged | `14 75 58` | `14 75 58` | `244 236 221` | `244 236 221` | `11 9 7` |

`.ground-night` only sets background and text from the variables, so it follows the theme. The other grounds are the same in both themes. The light `success` changes because the current green is 4.33:1 on paper.

`.headline`: `font-stretch: 62%`, weight 800, `letter-spacing: -0.01em`, `word-spacing: 0.06em`, `line-height: 0.88`, `text-wrap: balance`, `font-size: clamp(50px, 10vw, 144px)`.

- [ ] **Step 7: Scrolling.** Move smooth scrolling to one rule on `html` in `globals.css`, with `scroll-behavior: auto` under `prefers-reduced-motion: reduce`, and drop the `scroll-smooth` class. Give `section[id]` a `scroll-margin-top` equal to the nav's height.

- [ ] **Step 8: Build `Section` and restyle Experience** (`night`, title "Experience"). Each role is a ruled row: period in mono, role as `h3`, company, full description, tags, and the existing certificate buttons. Remove the timeline, the cards, "Read more", and "● Now". Content width is 1280px at most, with side padding `clamp(20px, 5.5vw, 80px)`.

- [ ] **Step 9: Run and commit.** Repeat Step 4's command, then `npm test`, `npm run lint`, and `npx playwright test e2e/portfolio.spec.js`. Expected: PASS. Commit: `feat(portfolio): add redesign foundation and restyle Experience`.

---

### Task 2: Toy 1, "Try to approve this twice"

**Files:**
- Create: `lib/resultDelay.js`, `lib/approvalRace.js`, `components/portfolio/ApprovalRace.jsx`, `__tests__/approvalRace.test.js`, `e2e/toys.spec.js`
- Modify: `app/page.jsx`, `app/globals.css`, `e2e/accessibility.spec.js`

**Interfaces:**
- Consumes: `Section`, e2e helpers.
- Produces:
  - `resultDelay(ms: number): number`
  - `ARRIVAL_MS = { 1: 900, 2: 1500 }`
  - `initialRace(): Race`, where `Race = { round, checkOn, request: { stage: "waiting" | "approved" | "rejected", by: 0 | 1 | 2, lost: 0 | 1 }, people: { 1: Person, 2: Person }, log: string[] }` and `Person = { phase: "idle" | "sent" | "done", action?: "approve" | "reject", accepted?: boolean }`
  - `raceReducer(race, event)`, with events `{ type: "send", id, action }`, `{ type: "sendBoth" }`, `{ type: "arrive", id, round }`, `{ type: "newRequest" }`, `{ type: "toggleCheck" }`
  - `resultWord(race): "" | "Refused." | "Lost."`
  - `screenFor(race, id): { title: string, note: string }`

- [ ] **Step 1: Write the failing unit tests.** Use a `play(...events)` helper that reduces from `initialRace()`.

```js
const both = [{ type: "sendBoth" }, { type: "arrive", id: 1, round: 1 }, { type: "arrive", id: 2, round: 1 }];

it("check on: refuses the second decision", () => {
  const race = play(...both);
  expect(race.request).toEqual({ stage: "approved", by: 1, lost: 0 });
  expect(resultWord(race)).toBe("Refused.");
  expect(screenFor(race, 2)).toEqual({ title: "Already approved", note: "Refused. Approver 1 was first." });
});
it("check off: replaces the first decision and loses it", () => {
  const race = play({ type: "toggleCheck" }, { type: "sendBoth" }, { type: "arrive", id: 1, round: 2 }, { type: "arrive", id: 2, round: 2 });
  expect(race.request).toEqual({ stage: "rejected", by: 2, lost: 1 });
  expect(resultWord(race)).toBe("Lost.");
  expect(screenFor(race, 1)).toEqual({ title: "You approved this", note: "This screen doesn’t know it was replaced." });
});
it("has no result word until a second decision arrives", () => {
  expect(resultWord(initialRace())).toBe("");
  expect(resultWord(play(both[0], both[1]))).toBe("");
});
it("the later approver wins if they are the only one to have sent", () => {
  const race = play({ type: "send", id: 2, action: "reject" }, { type: "arrive", id: 2, round: 1 });
  expect(race.request).toEqual({ stage: "rejected", by: 2, lost: 0 });
  expect(screenFor(race, 1).note).toBe("This screen is out of date. Press a button anyway.");
});
it("ignores a second click from the same approver", () => {
  const once = play({ type: "send", id: 1, action: "approve" });
  expect(raceReducer(once, { type: "send", id: 1, action: "reject" })).toBe(once);
});
it("drops an arrival from an old round", () => {
  const fresh = play({ type: "sendBoth" }, { type: "newRequest" });
  expect(raceReducer(fresh, { type: "arrive", id: 1, round: 1 })).toBe(fresh);
});
it("sendBoth during a round starts a new one and keeps the switch", () => {
  const race = play({ type: "toggleCheck" }, { type: "sendBoth" }, { type: "sendBoth" });
  expect(race).toMatchObject({ round: 3, checkOn: false, log: [], people: { 1: { phase: "sent", action: "approve" }, 2: { phase: "sent", action: "reject" } } });
});
```

- [ ] **Step 2: Run.** `npm test -- __tests__/approvalRace.test.js`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `lib/approvalRace.js` and `lib/resultDelay.js`.** Copy:

| When | Title | Note |
|---|---|---|
| idle, request waiting | Waiting for approval | 1: "Faster connection." 2: "Slower connection." |
| idle, request decided | Waiting for approval | This screen is out of date. Press a button anyway. |
| sent | Waiting for approval | On its way to the server… |
| accepted, still current | Approved / Rejected | The server accepted it. |
| accepted, then replaced | You approved this / You rejected this | This screen doesn’t know it was replaced. |
| refused | Already approved / Already rejected | Refused. Approver N was first. |

Log lines: "Approver N got there first. The request is now approved." / "Approver N arrived second. The request was already approved, so the server refused." / "Approver N arrived second and replaced approver M’s decision. Nobody was told."

- [ ] **Step 4: Run.** Expected: PASS.

- [ ] **Step 5: Write the failing browser tests** in `e2e/toys.spec.js`, and add `"approve"` to `FINISHED`:
  - Check on: "Send both at once" shows `Refused.` and "0 decisions lost".
  - Check off (switch "Stage check is off"): shows `Lost.` and "1 decision lost", and `#approve` has class `ground-rust`.
  - "New request" straight after sending: after 2 s there is still no result word.
  - Keyboard only: focus "Send both at once", press Enter, `Refused.` appears. The text "Or use Tab and Enter." is visible.
  - Reduced motion: `Refused.` appears within 600 ms.

- [ ] **Step 6: Run.** `npx playwright test e2e/toys.spec.js`. Expected: FAIL, no `#approve`.

- [ ] **Step 7: Build `ApprovalRace.jsx`** with `useReducer`, and place it first after Hero in `app/page.jsx`.
  - One effect per approver, keyed on `[round, phase]`: while the phase is `sent`, a timer of `resultDelay(ARRIVAL_MS[id])` dispatches `arrive`; cleanup clears it. That drops old rounds without extra bookkeeping.
  - Ground is `green`, or `rust` when `request.lost` is 1.
  - Intro: "Two people open the same budget request and both decide. The reimbursement system I work on checks a request’s stage before every change. Here you can switch that check off. The request is made up."
  - Controls row (`data-testid="race-controls"`): "Send both at once", "New request", the switch (`role="switch"`, label "Stage check is on" / "Stage check is off"), then "Or use Tab and Enter."
  - Panel on `#0B0907` in both themes. First the result (`data-testid="race-result"`): the word at `clamp(64px, 12vw, 168px)` in pale amber, and beside it "0 decisions lost" or "1 decision lost" at 20px. The row keeps its height when there is no word. Then "On the server", the stage, and "Nobody has decided yet" / "Decided by approver N".
  - Two approver cards on cream: "Approver N’s screen", "Team lunch, Rp 750,000", `screenFor`, Approve and Reject. Used buttons get `aria-disabled`, not `disabled`, so focus isn't lost. A slip with the decision slides up while it is on its way, as a CSS animation that is off under reduced motion.
  - Below, a polite live region with the log ("Nothing has reached the server yet." when empty). When both are done it adds "Now switch the check off and do it again." or, with the check off, "That is why the check exists."

- [ ] **Step 8: Run and commit.** `npx playwright test e2e/toys.spec.js e2e/accessibility.spec.js`, `npm test`, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): add the approval race toy`.

---

### Task 3: Toy 2, "Find the bugs before my scanner does"

**Files:**
- Create: `lib/shopScanner.js`, `lib/bugHunt.js`, `components/portfolio/SampleShop.jsx`, `components/portfolio/BugHunt.jsx`, `__tests__/shopScanner.test.js`, `__tests__/bugHunt.test.js`
- Modify: `app/page.jsx`, `app/globals.css`, `e2e/toys.spec.js`, `e2e/accessibility.spec.js`

**Interfaces:**
- Consumes: `Section`, `resultDelay`, e2e helpers.
- Produces:
  - `scanShop(root: Element): Record<partId, note>`. Looks only inside `[data-sample]` and reports the nearest `[data-spot]`. It has no list of answers.
  - `BUGS: { id, title, note }[]`, `initialHunt()`, `huntReducer(hunt, event)` with events `{ type: "pick", id }`, `{ type: "scanStart" }`, `{ type: "scanDone", run, hits }`, `{ type: "reveal" }`, `{ type: "restart" }`. `Hunt = { run, found: {}, wrong: {}, scan: null | {}, scanning, shown, openId, say }`
  - `knownBugs(hunt): { id, title, note, who: "You" | "Scanner" | "You + scanner" | "Missed" }[]`
  - `<SampleShop ref hunt onPick>` with test ids `sample-shop`, `search`, `promo` (the `p`), `photo` (the `svg`), `pencil-set`, `total`.

- [ ] **Step 1: Write the failing unit tests.** The scanner tests build small DOM pieces with inline colours; jsdom computes those.

```js
it.each([
  ["search", '<button><svg aria-hidden="true"></svg></button>', "button without a name"],
  ["promo", '<p style="color:#CFC5B2">Free delivery</p>', "contrast 1.6:1, needs 4.5:1"],
  ["photo", '<svg role="img"></svg>', "picture without a description"],
  ["email", '<input placeholder="Your email">', "field without a label"],
  ["link", '<a href="#" style="color:#0B0907">Delivery information</a>', "link without a destination"],
])("finds %s", (id, html, note) => expect(scanShop(shopWith(id, html))).toEqual({ [id]: note }));
it.each([
  ["search", '<button aria-label="Search"></button>'],
  ["email", '<label>Email <input></label>'],
  ["link", '<a href="/delivery">Delivery information</a>'],
  ["soldout", "<p>Sold out</p><button>Add to cart</button>"], // only a person can see this
])("accepts %s", (id, html) => expect(scanShop(shopWith(id, html))).toEqual({}));

const five = { search: "a", promo: "b", photo: "c", email: "d", link: "e" };
it("opens the bug just found and marks a fine part", () => {
  expect(hunt({ type: "pick", id: "total" })).toMatchObject({ openId: "total", say: "Caught: The total is wrong." });
  expect(hunt({ type: "pick", id: "price" })).toMatchObject({ wrong: { price: true }, openId: null, say: "That part is fine." });
});
it("says how many bugs still need a person", () => {
  const done = hunt({ type: "scanStart" }, { type: "scanDone", run: 1, hits: five });
  expect(done.say).toBe("The scanner found 5. 2 more need a person. Can you see them?");
  expect(done.openId).toBe(null);
});
it("ignores a scan that finishes after Start over", () => {
  const clean = hunt({ type: "scanStart" }, { type: "restart" });
  expect(huntReducer(clean, { type: "scanDone", run: 1, hits: five })).toBe(clean);
});
```

`shopWith(id, html)` wraps the piece in a `#FFFDF8` box with `data-spot` and `data-sample`. Contrast is rounded down to one decimal; the pale text is 1.68. Also cover: "1 more needs a person. Can you see it?", "You caught the 2 it can’t see.", "You already caught that one.", "Those are all 7." after `reveal`, picks ignored while scanning, and each `who` value.

- [ ] **Step 2: Run.** `npm test -- __tests__/shopScanner.test.js __tests__/bugHunt.test.js`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement both files.** The scanner checks text contrast (WCAG luminance, nearest opaque ancestor background, under 4.5), buttons without a name, inputs without `aria-label` or label, `svg[role=img]` without `aria-label`, and links whose `href` is missing or `#`.

| Bug `id` | Title | Note |
|---|---|---|
| search | The search button has no name | a screen reader only says “button” |
| promo | The delivery text is too faint | hard to read on this background |
| photo | The notebook picture has no description | invisible to a screen reader |
| soldout | You can buy something that is sold out | a scanner doesn’t know what sold out means |
| total | The total is wrong | 2 × Rp 25,000 is Rp 50,000 |
| email | The email field has no label | the hint disappears once you type |
| link | The delivery link goes nowhere | it has no destination |

- [ ] **Step 4: Run.** Expected: PASS.

- [ ] **Step 5: Write the failing browser tests** and add `"bugs"` to `FINISHED`:
  - The scanner marks exactly `search`, `promo`, `photo`, `email`, `link`, and "Scanner" shows 5.
  - Clicking the total marks it "You"; clicking the notebook's price says "That part is fine."
  - Keyboard: focus the part "Email field that only shows the hint: Your email", press Enter, it is marked.
  - "Start over" during a scan: after 2 s "Scanner" still shows "?".
  - After a scan, "Show what’s left" marks the two remaining bugs "Missed" and then goes away.
  - "Click anything that looks wrong, or use Tab and Enter." is visible.

- [ ] **Step 6: Build the shop.** Each part is `[data-spot]` holding an `aria-hidden` `[data-sample]` with the real element (`tabIndex={-1}`), and a `button.spot` over it that has the label.

| Part `id` | Shown | Button label |
|---|---|---|
| name | Sample Stationery | Shop name: Sample Stationery |
| search | 44px icon button, no name | Button with a magnifying glass icon |
| promo | "Free delivery on every order this week" in `#CFC5B2` | Pale text: Free delivery on every order this week |
| photo | `svg role="img"`, green notebook, no label | Picture of a green notebook |
| price | Notebook, Rp 25,000 | Notebook, Rp 25,000 |
| soldout | Pencil set, "Sold out", enabled "Add to cart" | Pencil set, sold out, with an Add to cart button |
| total | 2 × Notebook, Rp 25,000 each; "Total Rp 45,000" | Cart: 2 notebooks at Rp 25,000 each, total Rp 45,000 |
| email | read-only `input type="email"`, placeholder "Your email" | Email field that only shows the hint: Your email |
| link | `a href="#"`, Delivery information | Link: Delivery information |
| returns | `a href="#bugs"`, Returns | Link: Returns |

The pencils' `svg` has the label "Three pencils" and is not a part. Marks: "You" with a solid green border, "Scanner" or "Missed" with a dashed rust border, "Fine" with a thin brown border. The marks' text is paper-coloured on those same colours.

- [ ] **Step 7: Build `BugHunt.jsx`** (`amber`), placed after `ApprovalRace`. Intro: "This made-up shop page has seven bugs. Click what looks wrong, then run the scanner. It is a small one written for this page, and it really reads the page in your browser." Beside the shop: large counts for "You" and "Scanner" ("?" before a scan) with "of 7", the polite live region for `say`, "Run the scanner", "Show what’s left" (after a scan, while bugs remain), "Start over", and the list from `knownBugs`. The scan takes `resultDelay(1500)` and shows a moving line, which is off under reduced motion.

- [ ] **Step 8: Run and commit.** `npx playwright test e2e/toys.spec.js e2e/accessibility.spec.js`, `npm test`, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): add the bug hunt toy`.

---

### Task 4: The test that catches each bug

**Files:**
- Create: `lib/shopTests.js`, `e2e/shop-bugs.spec.js`, `__tests__/shopTests.test.js`
- Modify: `components/portfolio/BugHunt.jsx`, `e2e/toys.spec.js`

**Interfaces:**
- Consumes: `BUGS`, `knownBugs`, `hunt.openId`, SampleShop's test ids.
- Produces: `SHOP_TESTS: Record<bugId, string>`, with the exact lines from the spec's code block (without the `// id` comments).

- [ ] **Step 1: Write the e2e proof.** `checks` holds the seven bodies from the spec, one named function per bug, each taking `{ shop, page, expect }`. `fixes` repairs one bug in the DOM.

```js
const fixes = {
  search: (s) => s.querySelector("[data-testid=search]").setAttribute("aria-label", "Search"),
  photo: (s) => s.querySelector("[data-testid=photo]").setAttribute("aria-label", "Green notebook"),
  soldout: (s) => { s.querySelector("[data-testid=pencil-set] button").disabled = true; },
  total: (s) => { s.querySelector("[data-testid=total]").textContent = "Total Rp 50,000"; },
  email: (s) => s.querySelector("input").setAttribute("aria-label", "Email"),
  link: (s) => s.querySelector("[data-spot=link] a").setAttribute("href", "/delivery"),
  promo: (s) => { s.querySelector("[data-testid=promo]").style.color = "#0B0907"; },
};
const quick = expect.configure({ timeout: 1000 });
for (const id of Object.keys(checks)) {
  test(`the ${id} test fails with the bug and passes without it`, async ({ page }) => {
    const shop = await openShop(page);
    await expect(checks[id]({ shop, page, expect: quick })).rejects.toThrow(/expect\(/);
    await shop.evaluate(fixes[id]);
    await checks[id]({ shop, page, expect: quick });
  });
}
```

`openShop` opens the page, waits for the section, loads axe through `page.evaluate`, then removes `aria-hidden` from every `[data-sample]` and removes every `.spot`. Without that, five of the seven fail even on a fixed page.

- [ ] **Step 2: Run.** `npx playwright test e2e/shop-bugs.spec.js`. Expected: PASS, 7 tests per project. These prove the shop from Task 3. If one fails, the shop's markup is wrong, not the check. To see that the proof can fail, change the total in `SampleShop` to 50,000, expect the `total` test to FAIL, and change it back.

- [ ] **Step 3: Write the failing tests for the display.** The unit test reads `e2e/shop-bugs.spec.js`, trims every line of both texts, and checks that each snippet's lines appear together and that the keys equal the ids in `BUGS`. In `e2e/toys.spec.js`: after clicking the total, the block "The Playwright test that catches it" is open and contains `toHaveText("Total Rp 50,000")`; after a scan, the scanner's blocks are closed and open on click.

- [ ] **Step 4: Run.** `npm test -- __tests__/shopTests.test.js`. Expected: FAIL, module not found.

- [ ] **Step 5: Implement.** Write `lib/shopTests.js`. In each list row add a `<details open={bug.id === hunt.openId}>` with that summary and a `<pre><code>` in mono on `#0B0907`. Long lines scroll inside the block, which needs `tabIndex={0}`.

- [ ] **Step 6: Run and commit.** `npx playwright test e2e/toys.spec.js e2e/shop-bugs.spec.js e2e/accessibility.spec.js`, `npm test`, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): show the Playwright test for each bug`.

---

### Task 5: Hero, with a start that plays the first round

**Files:**
- Create: `lib/testResults.js`
- Modify: `components/portfolio/Hero.jsx`, `components/portfolio/useSplitTextIntro.js`, `components/portfolio/ApprovalRace.jsx`, `app/globals.css`, `app/page.jsx`, `e2e/motion.spec.js`, `e2e/toys.spec.js`, `e2e/portfolio.spec.js`, `e2e/accessibility.spec.js`

**Interfaces:**
- Consumes: `raceReducer`'s `sendBoth`, test ids `race-controls` and `race-result`.
- Produces: `TEST_RESULTS = { date: "23 Dec 2026", url: "https://github.com/amiraar/portfolio-nara/actions/runs/51315928760", rows: [{ label, value }] }`, and the cancelable window event `start_approval_race`. `Hero` no longer takes props.

- [ ] **Step 1: Change the tests.**
  - `motion.spec.js`: `[data-hero-item]` count is 4 (name, tagline, buttons, results). Delete the two gradient tests. Add `approve` and `bugs` to `REVEAL_SECTIONS`.
  - `portfolio.spec.js`: the overflow test starts at 320px.
  - `accessibility.spec.js`: add `"hero"`.
  - `motion.spec.js`, new: with the name "Peggy Quigley", every `[data-char]`'s parent box is at least 1.1 × the `h1` font size high. At `line-height: 0.86` the box was measured at 86px for 98px of content, so "g" and "y" were cut.
  - `portfolio.spec.js`, new: the name "Wolfeschlegelsteinha Bo" at 320px causes no sideways scroll.
  - `toys.spec.js`, new, on both projects:

```js
test("Break something plays a round and shows the result", async ({ page }) => {
  await openHome(page);
  await page.getByRole("link", { name: "Break something" }).click();
  const word = page.getByTestId("race-result").getByText("Refused.");
  await expect(word).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Send both at once" })).toBeFocused();
});
test("pressing it again gives one fresh result", async ({ page }) => {
  await openHome(page);
  const start = page.getByRole("link", { name: "Break something" });
  await start.click();
  await start.click();
  await expect(page.getByTestId("race-result")).toContainText("Refused.");
  await expect(page.locator("#approve [aria-live] p").filter({ hasText: "got there first" })).toHaveCount(1);
});
```

- [ ] **Step 2: Run.** `npx playwright test e2e/motion.spec.js e2e/toys.spec.js e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: FAIL on the new and changed tests only.

- [ ] **Step 3: Rebuild the hero** (`ground-night`, no `Section`, since it has no `h2` headline or reveal):
  - `h1` in the headline style at `clamp(36px, 13.2vw, 188px)`, line height 0.86, `overflow-wrap: anywhere`. The second word stays in `<em>`, not italic, in the accent colour.
  - The tagline is the first `<p>` in `#hero`; an existing test relies on that.
  - "Break something" (`href="#approve"`) and "See projects" (`href="#projects"`).
  - "The tests behind this website" as an `h2` over a table: Unit tests, "193 passed, 1 skipped"; Browser tests, "60 passed"; Production dependency audit, "0 vulnerabilities"; Secret scan, "No leaks found". Then "Run on 23 Dec 2026." and the link "See the run on GitHub".
  - Remove the portrait, "Open to opportunities", role label, stats, chat button, glow, and scroll cue.

- [ ] **Step 4: Clean up the letter animation.** Remove `carryGradient` and its observer from `useSplitTextIntro.js`. Give the clip boxes room with CSS on the direct parent of `[data-char]`: `padding-block: 0.15em; margin-block: -0.15em`.

- [ ] **Step 5: Connect the start.** On a plain click (no Ctrl, Cmd, or Shift), the hero dispatches `new CustomEvent("start_approval_race", { cancelable: true })` on `window`, and calls `preventDefault()` on the click only if the event was cancelled. So the link still works if the toy isn't there. `ApprovalRace` listens, cancels the event, focuses "Send both at once" with `preventScroll`, and scrolls `race-controls` to the top, below the nav. It dispatches `sendBoth` when an `IntersectionObserver` first sees `race-result`, then disconnects. Scrolling to the controls, not the heading, is what keeps the result on screen on a phone.

- [ ] **Step 6: Run and commit.** Repeat Step 2's command, `npm test`, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): rebuild the hero and start the race from it`.

---

### Task 6: Navigation and page order

**Files:**
- Modify: `components/portfolio/Nav.jsx`, `app/page.jsx`, `e2e/portfolio.spec.js`, `e2e/accessibility.spec.js`

- [ ] **Step 1: Change the tests.**
  - Labels: Play, Projects, Experience, About, Skills, Education, Certificates.
  - "Play" brings `#approve h2` into the viewport.
  - At 1023px "Toggle menu" is visible; at 1024px it is hidden and all seven links are visible. No sideways scroll at either width.
  - Section order in `main` is `hero, approve, bugs, projects, experience, about, skills, education, certificates, contact`.
  - "Skip to content" is the first Tab stop and moves focus to `#main`.
  - `smallText` and `axeViolations` are empty for `nav`, in both themes.

- [ ] **Step 2: Run.** `npx playwright test e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: FAIL on those tests.

- [ ] **Step 3: Implement.** Solid ground at all times, "Amirul" as the wordmark, breakpoint `lg` instead of `md`, targets at least 44px high, `<main id="main" tabIndex={-1}>`. Scroll with `scrollIntoView()` and no `behavior`, so CSS decides. Remove the scroll progress bar and both "Available" links.

- [ ] **Step 4: Run and commit.** Same command, `npm test`, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): rebuild the navigation and section order`.

---

### Task 7: Projects

**Files:**
- Create: `lib/featuredProjects.js`, `__tests__/featuredProjects.test.js`
- Modify: `components/portfolio/Projects.jsx`, `lib/portfolioDefaults.js`, `__tests__/portfolioDefaults.test.js`, `e2e/portfolio.spec.js`, `e2e/motion.spec.js`, `e2e/accessibility.spec.js`

**Interfaces, produced:** `splitProjects(projects): { featured: Project[], others: Project[] }`

- [ ] **Step 1: Write the failing tests.**

```js
const p = (name, highlight = false) => ({ name, highlight });
it("features highlighted projects, in list order", () =>
  expect(splitProjects([p("a"), p("b", true), p("c", true)])).toEqual({ featured: [p("b", true), p("c", true)], others: [p("a")] }));
it("features the first four when none is highlighted", () =>
  expect(splitProjects(["a", "b", "c", "d", "e"].map((n) => p(n))).others).toEqual([p("e")]));
it("survives missing content", () => expect(splitProjects(undefined)).toEqual({ featured: [], others: [] }));
```

In `portfolioDefaults.test.js`: 16 projects, and the featured names in order are "QA Automation Suite", "Reimbursement & Budget System", "Test Management Platform", "Deutsch Lernen".

In `portfolio.spec.js`: 16 `#projects article`, 4 of them with "What it is". The keyboard test focuses the card's button instead of the article, and after Escape that button has focus again. New: content with one project that has only `name` and `description` shows no "Result", opens its dialog, and logs no page error. Add `"projects"` to `FINISHED`.

- [ ] **Step 2: Run.** `npm test -- __tests__/featuredProjects.test.js __tests__/portfolioDefaults.test.js` and `npx playwright test e2e/portfolio.spec.js e2e/motion.spec.js e2e/accessibility.spec.js`. Expected: FAIL on the new and changed tests.

- [ ] **Step 3: Implement** (`cream`, title "The real work, with evidence").
  - Featured `article`: `h3` name, `metric` as a night-on-amber label, "What it is" (`description`), "Result" (`caseStudy.result`, left out when missing).
  - Others: a list of `article` rows with name, type, and `metric`. No list when there are none.
  - The whole card stays clickable, through one real `<button>` in the `h3` whose `::after` covers the card. The external link sits above it. This replaces `role="button"` on the article, which nests a link inside a button.
  - The dialog keeps its content and Motion exits. It moves focus to "Close" when it opens and back to the opener when it closes. Treat `tags` and `screenshots` as optional.
  - Defaults: move QA Automation Suite to first place and set `highlight: true` on the four.

- [ ] **Step 4: Run and commit.** Same commands, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): show featured projects with their results`.

---

### Task 8: Skills and About

**Files:**
- Create: `__tests__/skillsLanguages.test.jsx`
- Delete: `__tests__/skillsLanguageCircle.test.jsx`
- Modify: `components/portfolio/Skills.jsx`, `components/portfolio/About.jsx`, `e2e/portfolio.spec.js`, `e2e/accessibility.spec.js`

- [ ] **Step 1: Write the failing tests.** Unit, with the mocks from the deleted file: languages `[{ name: "English", level: "Intermediate", pct: 65 }]` render "English" and "Intermediate", and the text has no "%"; a language without `level` still renders. Browser: `#about` has an image with alt "Mohammad Amirul Kurniawan Putranto at graduation". Add `"skills"` and `"about"` to `FINISHED`.

- [ ] **Step 2: Run.** `npm test -- __tests__/skillsLanguages.test.jsx` and `npx playwright test e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - Skills (`cream`): ruled groups of plain text, languages in words, stats as value and label. Remove `LanguageCircle` and `ProgressRing`. `pct` stays in the data, since the dashboard edits it.
  - About (`green`, title "About"): `public/profile/portrait.webp` standing on the section's lower edge beside the CMS heading and all paragraphs; `info` as a ruled `dl`; the outdoor photo smaller, below, without its overlay text. The heading isn't in the first screen any more, so no image needs `preload`. Remove the drop cap, which splits the first word for screen readers.

- [ ] **Step 4: Run and commit.** Same commands, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): restyle Skills and About`.

---

### Task 9: Education, Certificates, and their viewers

**Files:**
- Modify: `components/portfolio/Education.jsx`, `components/portfolio/Certificates.jsx`, `components/portfolio/PhotoViewer.jsx`, `components/portfolio/CertificateViewer.jsx`, `e2e/accessibility.spec.js`

- [ ] **Step 1: Write the failing tests.** Add `"education"` and `"certificates"` to `FINISHED`. Add one test per viewer: open it as `portfolio.spec.js` does, then `smallText` and `axeViolations` are empty for `dialog[open]`, in both themes.

- [ ] **Step 2: Run.** `npx playwright test e2e/accessibility.spec.js`. Expected: FAIL on small text.

- [ ] **Step 3: Implement** (both `night`). Same content, photos, crops, button labels, and viewer behaviour. Remove the ghost "05", glows, chips, rounded corners, and hover-only gradients. Keep the cutout portrait beside the degree.

- [ ] **Step 4: Run and commit.** `npx playwright test e2e/accessibility.spec.js e2e/portfolio.spec.js`, `npm test`, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): restyle Education and Certificates`.

---

### Task 10: Contact and footer

**Files:**
- Modify: `components/portfolio/Contact.jsx`, `components/portfolio/Footer.jsx`, `app/page.jsx`, `lib/portfolioDefaults.js`, `__tests__/portfolioDefaults.test.js`, `e2e/portfolio.spec.js`, `e2e/accessibility.spec.js`

- [ ] **Step 1: Write the failing tests.** Unit: `education.github` is `https://github.com/amiraar`. Browser: "Chat with Kaia" in `#contact` opens the widget ("Your name" is visible); `#contact` contains "Open to opportunities"; the page doesn't contain "Response time". Add `"contact"` to `FINISHED`, and check `footer` the same way.

- [ ] **Step 2: Run.** `npm test -- __tests__/portfolioDefaults.test.js` and `npx playwright test e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: FAIL.

- [ ] **Step 3: Implement** (`green`, title is the dashboard's `contactHeading`). Subtext, email, LinkedIn, "Open to opportunities", and the Kaia button, which dispatches the existing `open_chat_widget` event. The footer sits on the same green: copyright, privacy link, and the three social links as words. Leave out a social link whose URL is missing.

- [ ] **Step 4: Run and commit.** Same commands, `npm run lint`. Expected: PASS. Commit: `feat(portfolio): restyle Contact and fix the GitHub link`.

---

### Task 11: Kaia widget

**Files:**
- Modify: `components/chat/ChatWidget.jsx`, `components/chat/MessageInput.jsx`, `components/chat/MessageList.jsx`, `components/chat/VisitorForm.jsx`, `e2e/accessibility.spec.js`

- [ ] **Step 1: Write the failing tests**, in both themes, with `smallText` and `axeViolations` empty for the widget: the closed button; the visitor form with its validation errors showing; and a conversation with one visitor message, one Kaia reply, and one failed send. Take the API response shapes from the stubs in `__tests__/chatWidget.test.jsx`.

- [ ] **Step 2: Run.** `npx playwright test e2e/accessibility.spec.js`. Expected: FAIL on small text.

- [ ] **Step 3: Implement.** Classes only: 14px minimum, square corners, solid surfaces. Replace gradients with `bg-accent text-background`, and remove `glass-card` and faded text colours such as `text-accent/70`. No change to state, requests, or labels.

- [ ] **Step 4: Run and commit.** `npx playwright test e2e/accessibility.spec.js e2e/portfolio.spec.js`, `npm test`, `npm run lint`. Expected: PASS, with the chat unit tests unedited. Commit: `feat(chat): restyle the Kaia widget`.

---

### Task 12: Whole-page checks and cleanup

**Files:**
- Modify: `e2e/accessibility.spec.js`, `app/globals.css`, `tailwind.config.js`
- Delete: `components/shared/PortfolioSectionHeader.jsx` (no importer today)

- [ ] **Step 1: Add whole-page tests**, in both themes: show every section, then `smallText(page, "body")` and `axeViolations(page, "body")` are empty. Also check an open project dialog.

- [ ] **Step 2: Remove what is no longer used.** Search `app` and `components` for each of `gradient-text`, `warm-card`, `glass-card`, `accent-line`, `skill-tag`, `tag-pill`, `underline-accent`, `animate-shimmer`, `animate-float`, `animate-spin-slow`, `gradient-radial`, `gradient-accent`. Delete the definition of each one with no user left.

- [ ] **Step 3: Check that no small sizes are left.**

```bash
grep -rnE 'text-\[(8|9|10|11|12|13)px\]|text-xs' components/portfolio components/chat components/shared
```

Expected: no output.

- [ ] **Step 4: Run everything, as CI does.** `npm run lint`, `npm test`, `npm run test:e2e`, `npm audit --omit=dev --audit-level=high`. Expected: all pass, 0 vulnerabilities.

- [ ] **Step 5: Compare speed.** Repeat Task 1 Step 1 on the new build, same machine and command. Expected: the median score is not lower than the baseline. If it is, find the cause before going on.

- [ ] **Step 6: Look at it.** Take full-page screenshots at 1440px and 390px in both themes and compare them with the mockup. Open the dashboard login and privacy pages and check that only the font and muted colour changed.

- [ ] **Step 7: Commit.** `chore(portfolio): remove unused styles and check the whole page`.

## After the last task

1. Review the whole branch (review pipeline in the owner's skill map).
2. Ask the owner before pushing. The push creates a Vercel preview. The owner looks at that preview before any merge.
3. After the merge, give the owner the two dashboard steps from the spec's Release section: turn on "Featured" for the four projects and move QA Automation Suite to the top, and change the GitHub link.
4. The hero's numbers are from 23 December 2026, before this work adds and removes tests. Updating `lib/testResults.js` from the new CI run on `main` is a separate small commit, once that run exists.
