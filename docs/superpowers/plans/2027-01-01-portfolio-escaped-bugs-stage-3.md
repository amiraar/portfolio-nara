# Escaped Bugs, Stage 3: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let five made-up bugs out of the sample shop into the page's made-up objects, for visitors who choose to hunt them, each with a real Playwright test.

**Architecture:**
- Each faulty rule is a flag on the existing pure function (`loose = false`), so the right and the wrong rule stand side by side and have unit tests.
- The hunt's state is a reducer in `lib/escapedBugs.js`. A module store read with `useSyncExternalStore` shares it between sections and keeps the caught bugs in `localStorage`.
- One component, `ReportBug`, is the button and the result. `DemoBox` and `RoleDemo` render it for every demo; it shows nothing unless a hunt is running and the demo takes part.

**Tech Stack:** Next.js 16.5, React 19, plain JS, Tailwind 3.4, Vitest, Playwright 1.66, axe-core 4.14. No new dependency.

**Spec:** docs/superpowers/specs/2027-01-01-portfolio-redesign-design.md, section "The five that got out".

**Branch:** `feat/escaped-bugs`, on top of `feat/softer-look`.

## Global Constraints

- No bug in anything real: dates, scores, certificates, projects, and roles of the owner.
- Before the hunt starts, after "Stop", and after a reload, every demo is correct.
- Text at least 14px, contrast at least 4.5:1 in both themes, controls at least 44px high. Works by keyboard, at 320px, and with reduced motion.
- Soft corners. Hard shadows only under paper (slips, certificates, and the parcel label).
- No points, ranking, countdown, or sound. No new dependency, no database change, no new dashboard field.
- Interface text is English. The privacy page is in English and Indonesian.
- Every deliberate fault has a comment that says it is deliberate and points to `lib/escapedBugs.js`.

## Review Focus

1. **Reload in the middle of a hunt:** the demos are right, the caught bugs are still caught, and the button offers to go on. (Task 4)
2. **Dashboard content without one of the demos:** the total drops to the bugs that can be found, and "all caught" can be reached. (Task 4)
3. **A slip stamped before its bug is caught:** both the stamp and the line under the row correct themselves. Today that line is stored as text at the click, so it would stay wrong. (Task 3)
4. **A damaged or unknown value in `localStorage`:** the page works and the hunt starts from nothing. (Task 2)
5. **A 320px screen with the counter open:** nothing scrolls sideways, and Kaia's button can still be pressed. (Task 4)

## Files

| File | Responsibility |
|---|---|
| `lib/slips.js`, `lib/demos/claim.js`, `lib/demos/staff.js`, `lib/demos/scores.js` | modified: the faulty variant of each rule |
| `lib/escapedBugs.js` | new: the five bugs, the eight places, the reducer |
| `lib/escapedTests.js` | new: the five tests as shown to visitors |
| `components/portfolio/useEscapedBugs.js` | new: the store and its hook |
| `components/portfolio/ReportBug.jsx` | new: the button, the "fine" line, the caught card |
| `components/portfolio/ParcelLabel.jsx` | new: the shop's parcel label in Contact |
| `components/portfolio/BugCounter.jsx` | new: the counter and its list |
| `components/portfolio/BugTest.jsx` | new: the expandable test, taken out of `BugHunt.jsx` so both games share it |
| `SlipLane.jsx`, `ClaimDemo.jsx`, `StaffDemo.jsx`, `ScoresDemo.jsx`, `demos/kit.jsx`, `BugHunt.jsx`, `Contact.jsx`, `app/page.jsx`, `app/privacy/page.jsx`, `app/globals.css` | modified: wiring, text, styles |
| `__tests__/escapedBugs.test.js`, `e2e/escaped-bugs.spec.js` | new |
| `__tests__/slips.test.js`, `__tests__/demoRules.test.js`, `__tests__/shopTests.test.js`, `e2e/accessibility.spec.js`, `e2e/pages.spec.js` | modified |

---

### Task 1: The faulty rules

**Files:**
- Modify: `lib/slips.js`, `lib/demos/claim.js`, `lib/demos/staff.js`, `lib/demos/scores.js`
- Test: `__tests__/slips.test.js`, `__tests__/demoRules.test.js`

**Interfaces:**
- Produces, each correct when `loose` is left out:
  - `decide(amount, loose = false): "approved" | "rejected"` and `slipMessage(slip, stamped, loose = false): string` in `lib/slips.js`
  - `claimView(claim, loose = false)` in `lib/demos/claim.js`, same return shape as today
  - `peopleWith(skills, deleted, loose = false): Person[]`
  - `summary(own, loose = false): { mean: number, median: number }`

- [ ] **Step 1: Write the failing tests**

```js
// slips.test.js
it("the loose bug rejects exactly the limit, and nothing else changes", () => {
  expect(SLIPS.filter((s) => decide(s.amount) !== decide(s.amount, true)).map((s) => s.title)).toEqual(["Projector rental"]);
  expect(slipMessage(SLIPS[4], true, true)).toBe("Projector rental: rejected, Rp 0 over the limit.");
});

// demoRules.test.js
it("the loose bug reminds an approver who has already decided", () => {
  const ok = setDay(decide(newClaim("ask"), "approve"), 7);
  const reminders = (view) => view.log.filter(([, text]) => text === "Reminder to the approver").map(([day]) => day);
  expect(reminders(claimView(ok))).toEqual([]);
  expect(reminders(claimView(ok, true))).toEqual([3, 6]);
  expect(claimView(ok, true).status).toBe("Approved");
});

it("the loose bug leaves one wrong person in the search", () => {
  const names = (...args) => peopleWith(...args).map((p) => p.name);
  expect(names(["Laravel"], [], true)).toEqual(["Ayu", "Bagas", "Citra", "Eka", "Hadi"]);
  expect(names(["Figma"], [], true)).toEqual(names(["Figma"], []));
  expect(names(["Laravel"], ["Citra"], true)).not.toContain("Citra");
});

it("the loose bug puts the mean above 100 for every score, and leaves the median", () => {
  for (let own = 0; own <= 100; own += 1) expect(summary(own, true).mean, `${own}`).toBeGreaterThan(100);
  expect(summary(74, true).mean.toFixed(1)).toBe("113.5");
  expect(summary(74, true).median).toBe(summary(74).median);
});
```

- [ ] **Step 2: Run** `npm test -- __tests__/slips.test.js __tests__/demoRules.test.js`. Expected: the 4 new tests FAIL, the others pass.
- [ ] **Step 3: Implement the flags.** `decide`: `<` instead of `<=`. `claimView`: the approver's reminders are logged without `undecidedOn`. `peopleWith`: "Citra" stays in the list unless deleted. `summary`: the sum of all scores is divided by the number of scores of 70 or more.
- [ ] **Step 4: Run the same command.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(portfolio): a deliberately wrong variant of four demo rules`

### Task 2: The hunt's state and store

**Files:**
- Create: `lib/escapedBugs.js`, `components/portfolio/useEscapedBugs.js`
- Test: `__tests__/escapedBugs.test.js`

**Interfaces:**
- Produces in `lib/escapedBugs.js`:
  - `ESCAPED: { id, place, section, title, note, hint, where }[]`, in page order, with the exact copy below
  - `PLACES: string[]` = `["slips", "claim", "recall", "staff", "compare", "schedule", "scores", "parcel"]`
  - `initialEscape(caught = [])` → `{ hunting: false, shown: false, caught: string[], fine: string[], places: string[] }`
  - `escapeReducer(state, event)` with events `{ type: "start" }`, `{ type: "stop" }`, `{ type: "report", place }`, `{ type: "reveal" }`, `{ type: "place", place, here: boolean }`
  - `inHunt(state): Bug[]`, the bugs whose place is on the page; `isLoose(state, id): boolean`; `readCaught(text: string | null): string[]`
- Produces in `useEscapedBugs.js`: `useEscapedBugs(): [state, dispatch]`. Key `nara-escaped-bugs`, a JSON list of ids. The server snapshot is `initialEscape()`. Only `caught` is written.

| id | place | section | title | note | hint | where |
|---|---|---|---|---|---|---|
| `limit` | slips | hero | A request exactly at the limit is rejected | Up to and including Rp 2,000,000 should pass. The check said “less than” instead of “at most”. | A request right on the edge gets the wrong stamp. | The slips at the top |
| `reminder` | claim | projects | Reminders go out after the decision | The reminder never looked at whether someone had decided. | Someone keeps hearing about a thing that is settled. | The request over 20 days, in Projects |
| `filter` | staff | experience | The search lists someone who doesn’t match | One row was left over from an earlier search. | A search finds one person too many. | The staff table, in an Experience folder |
| `mean` | scores | experience | The mean is above the highest possible score | It added all 30 scores, then divided by only those of 70 or more. | An average that no student could reach. | The 30 scores, in an Experience folder |
| `date` | parcel | contact | The parcel arrives on a day that doesn’t exist | February has 28 or 29 days. Nobody checked the date. | A day that is on no calendar. | The parcel label, in Contact |

- [ ] **Step 1: Write the failing tests**

```js
const all = PLACES.reduce((s, place) => escapeReducer(s, { type: "place", place, here: true }), initialEscape());
const run = (state, ...events) => events.reduce(escapeReducer, state);
const start = { type: "start" };
const report = (place) => ({ type: "report", place });

it("nothing is loose before the start or after the stop", () => {
  const loose = (s) => ESCAPED.filter(({ id }) => isLoose(s, id)).length;
  expect(loose(all)).toBe(0);
  expect(loose(run(all, start))).toBe(5);
  expect(loose(run(all, start, { type: "stop" }))).toBe(0);
});
it("a report catches the bug of that place, once", () => {
  const s = run(all, start, report("claim"), report("claim"));
  expect(s.caught).toEqual(["reminder"]);
  expect(isLoose(s, "reminder")).toBe(false);
  expect(isLoose(s, "limit")).toBe(true);
});
it("a report on a fine place is remembered as fine", () => {
  const s = run(all, start, report("recall"));
  expect([s.fine, s.caught]).toEqual([["recall"], []]);
});
it("a report without a hunt changes nothing", () => expect(run(all, report("claim"))).toBe(all));
it("Stop keeps what was caught, and starting after all five releases them again", () => {
  const stopped = run(all, start, report("claim"), { type: "stop" });
  expect(run(stopped, start).caught).toEqual(["reminder"]);
  const done = ESCAPED.reduce((s, { place }) => escapeReducer(s, report(place)), run(all, start));
  expect(done.caught).toHaveLength(5);
  expect(run(done, start)).toMatchObject({ caught: [], hunting: true });
});
it("a bug whose place is not on the page leaves the hunt", () => {
  const s = run(all, { type: "place", place: "staff", here: false }, start);
  expect(inHunt(s).map((b) => b.id)).toEqual(["limit", "reminder", "mean", "date"]);
});
it("Show all five names them without catching them", () => expect(run(all, start, { type: "reveal" })).toMatchObject({ shown: true, caught: [] }));
it.each([[null, []], ["not json", []], ['{"a":1}', []], ['["limit","nonsense","limit",3]', ["limit"]]])("reads %s from storage", (text, ids) =>
  expect(readCaught(text)).toEqual(ids));
```

- [ ] **Step 2: Run** `npm test -- __tests__/escapedBugs.test.js`. Expected: FAIL, the module doesn't exist.
- [ ] **Step 3: Implement both files.** "All caught" means every bug of `inHunt(state)`. The store reads `localStorage` at the first client snapshot and keeps one state object, so that the snapshot is stable.
- [ ] **Step 4: Run** the same command, then `npm run lint`. Expected: PASS, no errors.
- [ ] **Step 5: Commit** `feat(portfolio): state for the hunt of the five escaped bugs`

### Task 3: Let them out, report them, see the test

**Files:**
- Create: `lib/escapedTests.js`, `components/portfolio/ReportBug.jsx`, `components/portfolio/ParcelLabel.jsx`, `components/portfolio/BugTest.jsx`, `e2e/escaped-bugs.spec.js`
- Modify: `SlipLane.jsx`, `demos/ClaimDemo.jsx`, `demos/StaffDemo.jsx`, `demos/ScoresDemo.jsx`, `demos/kit.jsx`, `BugHunt.jsx`, `Contact.jsx`, `app/globals.css`, `__tests__/shopTests.test.js`

**Interfaces:**
- Consumes: everything Task 1 and Task 2 produce.
- Produces: `ESCAPED_TESTS: Record<id, string>`; `<ReportBug place={string} />`; `<BugTest code={string} open={boolean} />`; test ids `report-<place>`, `parcel`, `delivery-day`; in the e2e file `hunt(page)`, which starts the hunt from the shop and opens all folders.

Copy:
- Under the shop's list, inside `data-needs-js`, heading "Five more got out." and the text "They are not on this shop page. Each one is a rule that went wrong in something made-up on this site, above or below."
- The button: "Find the other five"; during a hunt "Stop looking"; after a stop or reload with some caught "Keep looking: 2 of 5 caught"; with all caught "Release them again". It is one button whose text changes, so it keeps the focus. Words for numbers ("five") come from `countWord(inHunt(state).length)`, in lower case where they stand inside a sentence; it returns "Five".
- During a hunt, a polite live line under it: "They are loose. Press “Report a bug” beside anything that behaves wrongly."
- `ReportBug`: "Report a bug"; on a fine place a live line "This one works as it should." and the button only says it is disabled (`PushButton disabled`); when caught, the stamp "Caught", title, note, and the open test. The card has no list, label, or slider of its own: the tests for `reminder` and `filter` look for those in the whole demo.
- `ParcelLabel`, on paper with a hard shadow: "Sample Stationery", "1 parcel: 2 notebooks", "Delivery: 31 February 2027" ("28 February 2027" once caught), and in small type "A made-up label from the shop above."

- [ ] **Step 1: Write the failing tests.** In `shopTests.test.js`, run the existing comparison for both pairs: `BUGS`/`SHOP_TESTS`/`e2e/shop-bugs.spec.js` and `ESCAPED`/`ESCAPED_TESTS`/`e2e/escaped-bugs.spec.js`. In `e2e/escaped-bugs.spec.js`, a `checks` object holds the five tests from the spec, word for word, as `async <id>({ page, claim, staff, scores, parcel, expect })`, and:

```js
const PLACE = { limit: "slips", reminder: "claim", filter: "staff", mean: "scores", date: "parcel" };
const catchIt = (page, place) => page.getByTestId(`report-${place}`).getByRole("button", { name: "Report a bug" }).click();

for (const id of Object.keys(checks)) {
  test(`the ${id} test fails with the bug and passes once it is caught`, async ({ page }) => {
    await calmHome(page);
    await hunt(page);
    await expect(checks[id](parts(page))).rejects.toThrow(/expect\(/);
    await page.reload(); // the first run has used the demo
    await hunt(page);
    await catchIt(page, PLACE[id]);
    await expect(page.getByTestId(`report-${PLACE[id]}`)).toContainText("Caught");
    await checks[id](parts(page));
  });
}
for (const id of ["limit", "reminder", "filter", "mean"]) {
  test(`without a hunt, the ${id} test passes`, …); // calmHome, open all folders, checks[id]
}
test("before a hunt there is nothing to report and no parcel", …); // 0 × "Report a bug", 0 × getByTestId("parcel")
test("the stamp and the line correct themselves when the bug is caught", …);
// hunt, click Projector rental → "Rejected" and "rejected, Rp 0 over the limit."
// catchIt slips → the same slip "Approved", slip-lane-area "Projector rental: approved, within the limit."
test("three places are fine and say so", …); // recall, compare, schedule → "This one works as it should."; the button stays focused
test("the focus goes to the result of a catch", …); // claim → the element with "Reminders go out after the decision" is focused
test("the demos with a fault of their own have no button", …); // demo-colour, demo-save, #approve → 0
```

- [ ] **Step 2: Run** `npm test -- __tests__/shopTests.test.js` and `npx playwright test e2e/escaped-bugs.spec.js` on a fresh build. Expected: FAIL; the "without a hunt" tests may pass already, because that is today's page.
- [ ] **Step 3: Implement.**
  - `SlipLane` stores the last click as `{ id, stamped }` and works out its line while rendering. Its `ReportBug` stands under the slip controls, no wider than the tagline's column, so that it never lies under the portrait.
  - `DemoBox` and `RoleDemo` end with `<ReportBug place={id} />`. Outside a hunt, or for a place not in `PLACES`, it renders nothing, but a place in `PLACES` always reports itself with the `place` event while mounted.
  - Each demo passes `isLoose(state, id)` to its rule.
  - After a catch, move the focus to the bug's title (`tabIndex={-1}`), and only when the catch came from that button.
- [ ] **Step 4: Run** both commands again, plus `e2e/slips.spec.js e2e/toys.spec.js e2e/demos.spec.js e2e/experience.spec.js e2e/shop-bugs.spec.js`. Expected: PASS on desktop and mobile.
- [ ] **Step 5: Commit** `feat(portfolio): five bugs escape from the shop, each with its Playwright test`

### Task 4: The counter and its memory

**Files:**
- Create: `components/portfolio/BugCounter.jsx`
- Modify: `app/page.jsx` (after `<Footer />`), `app/privacy/page.jsx`, `app/globals.css`
- Test: `e2e/escaped-bugs.spec.js`, `e2e/pages.spec.js`

**Interfaces:**
- Consumes: `useEscapedBugs`, `inHunt`, and the e2e helpers `hunt`, `catchIt`.
- Produces: `<BugCounter />`, test id `bug-counter`.

Behaviour and copy:
- Only during a hunt. Fixed, 20px from the left and the bottom, below the chat in stacking (`z-40`; the chat has `z-50`). The list opens above the counter and above the height of Kaia's button, at most `min(360px, 100vw - 40px)` wide, and scrolls inside itself.
- The button says "Bugs: 2 of 5", with `aria-expanded`. Escape closes the list and returns the focus to it.
- Each row: caught → title with "Caught"; loose → its hint; after "Show all five" → title and a link with its `where`, to `#<section>`.
- Buttons "Show all five" (gone once pressed, or when all are caught) and "Stop". "Stop" focuses `#main` without scrolling.
- All caught: "All five caught. An accessibility scan finds none of them: each breaks a rule that only a person or a test knows." and "Release them again".
- Privacy, English: "`nara-escaped-bugs` (localStorage) — which bugs you caught in the game on the home page." Indonesian: "`nara-escaped-bugs` (localStorage) — bug yang sudah kamu temukan di permainan halaman utama."

- [ ] **Step 1: Write the failing tests**

```js
test("the counter follows the catches, and the list hints at the rest", …);
// "Bugs: 0 of 5" → catch claim → "Bugs: 1 of 5"; open: "Reminders go out after the decision", "A search finds one person too many."
test("Show all five names them without catching them", …);
// five titles, 5 links; still "Bugs: 0 of 5"; "The staff table, in an Experience folder" goes to #experience
test("a reload ends the hunt but keeps the catches", …);
// catch claim, reload: no counter, all four checks that need no parcel pass,
// button "Keep looking: 1 of 5 caught"; press → "Bugs: 1 of 5"
test("Stop repairs everything and keeps the focus on the page", …); // 0 × "Report a bug", no parcel, #main focused, scrollY unchanged
test("catching all five ends it, and they can be released again", …); // "All five caught."; then "Bugs: 0 of 5"
test("without one of the demos, the rest can still all be caught", …);
// content.experience without the bootcamp role → "of 4"; catch 4 → "All four caught."
test("a damaged memory starts from nothing", …); // localStorage "not json" → "Find the other five", no page error
test("on a small screen the open list leaves Kaia's button free", …);
// 320×640: scrollWidth ≤ innerWidth; the list's box and the chat bubble's box don't overlap
// pages.spec.js: /privacy and /privacy?lang=id contain "nara-escaped-bugs"
```

- [ ] **Step 2: Run** `npx playwright test e2e/escaped-bugs.spec.js e2e/pages.spec.js`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.** The "All … caught" number comes from `countWord(inHunt(state).length)`.
- [ ] **Step 4: Run** the same command. Expected: PASS on desktop and mobile.
- [ ] **Step 5: Commit** `feat(portfolio): a counter for the escaped bugs that remembers the catches`

### Task 5: Accessible, stable, and no slower

**Files:**
- Modify: `e2e/accessibility.spec.js`, `app/globals.css` (height of `#bugs`), anything the checks turn up
- Test: the whole suite

**Interfaces:** consumes `hunt` and `catchIt`; move them to `e2e/helpers.js` here if both specs need them.

- [ ] **Step 1: Write the tests**, for dark and light, on desktop and mobile:

```js
test(`a hunt with all five loose is readable and accessible (${theme})`, …);
// hunt, open the counter's list, axeViolations(page, "body") → [], smallText(page, "main") → [], smallText on the counter → []
test(`a hunt with all five caught is readable and accessible (${theme})`, …); // the same after five catches
```

  The first one also proves the sentence that a scan finds none of the five.
- [ ] **Step 2: Run** `npx playwright test e2e/accessibility.spec.js`. Fix what fails at its cause.
- [ ] **Step 3: Measure** the content height of `#bugs` at 390 and 1440 with the default content, and set its two `contain-intrinsic-height` values to it, rounded to 10px (now 1650 and 1230).
- [ ] **Step 4: Look** at the hero, a caught demo, the parcel, and the open counter at 390 and 1440, in both themes.
- [ ] **Step 5: Run everything:** `npm run lint`, `npm test`, `npm run build`, `npx playwright test`. Expected: 0 failures.
- [ ] **Step 6: Compare speed** with Lighthouse on mobile, five runs each in turn, `feat/softer-look` against this branch. Expected: the median score is not lower (`feat/softer-look` was 0.95 on 1 January 2027); a difference within the spread of the runs counts as equal.
- [ ] **Step 7: Commit** `test(portfolio): scan the page with the bugs loose`, then hand over for review. Push, pull request, and merge need the owner's yes.
