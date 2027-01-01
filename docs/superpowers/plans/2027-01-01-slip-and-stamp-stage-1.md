# Slip and Stamp, Stage 1: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the public page its bright colours, new headings, a hero with stampable request slips and the portrait, and a Skills section that shows which projects used each skill.

**Architecture:**
- Colours stay in the `.ground-*` classes in `app/globals.css`, which redefine the CSS colour variables. Sections only change their `ground`.
- Rules are plain functions in `lib/` with their own tests: the stamp rule, the skill-to-project match, and the headings that come from content.
- The slip row is one component, `SlipLane`, moved by CSS. `Hero` places it; it owns its own state.

**Tech Stack:** Next.js 16.5, React 19, plain JS, Tailwind 3.4, Motion, Anime.js, Vitest + Testing Library, Playwright 1.66, axe-core 4.14. No new dependency.

**Spec:** docs/superpowers/specs/2027-01-01-portfolio-redesign-design.md (amended). Mockup, private to the owner: https://claude.ai/artifact/2yMJxejkj4DVT97YBPHMNq

## Global Constraints

- Text is at least 14px, with contrast of at least 4.5:1, in both themes. Works by keyboard, on a 320px screen, and with reduced motion.
- Never use for text: cream on tomato, cream on green, yellow on violet, yellow on cream, rust on tomato, rust on pink.
- Square corners and solid colours. No scores, countdown, sound, or WebGL.
- Existing section `id`s and navigation labels stay. No database change, no new dashboard fields, no new dependency.
- Content comes from `/api/portfolio`, with `lib/portfolioDefaults.js` until then. Every section must survive missing optional fields.
- The slips say they are made up. Confidential products and clients stay unnamed.
- Dashboard, login, and privacy pages don't change.
- All work stays on `feat/slip-and-stamp`. Pushing, opening a PR, and merging each need the owner's yes. A merge to `main` deploys to production.
- Pull request #70 (test numbers in the hero, one form error) is separate. If it is merged first, merge `main` into this branch. Don't copy its changes here.
- Unit tests run with `npm test -- <file>`. Browser tests run with `npm run test:e2e -- <file> -g "<name>"`, which builds first. Playwright reuses a server already on port 3123, which may be an old build: make sure nothing listens there.

## Review Focus

- A keyboard user tabs through the slips while the row moves: each focused slip must be fully on screen and not under the portrait. (Task 3, Task 4)
- The same request exists twice in the row, so that it loops: both copies show the same stamp, and only one is read out or reached by Tab. (Task 3)
- The dashboard has six roles, or no GPA: headings stay true, with no "undefined". (Task 2)
- A skill or project list with missing `tags`, or a skill whose projects were all removed: no crash, and the skill is plain text. (Task 5)
- On a phone, pressing a skill shows its answer without scrolling. (Task 5)

## File Map

| File | Responsibility |
|---|---|
| `app/globals.css` | Grounds, slip and stamp animation |
| `lib/sectionTitles.js` (new) | Headings that come from content |
| `lib/slips.js` (new) | Made-up requests, limit, decision, message |
| `components/portfolio/SlipLane.jsx` (new) | The moving row, stamps, pause |
| `lib/skillProjects.js` (new) | Projects that used a skill |
| `components/portfolio/Hero.jsx`, `About.jsx`, `Skills.jsx` | Rebuilt parts |
| Other `components/portfolio/*` | `ground` and `title` only, plus the Education cutout |
| `e2e/slips.spec.js` (new) | Slip row in the browser |

---

### Task 1: Colours

**Files:**
- Modify: `app/globals.css`, `components/shared/Section.jsx` (JSDoc), `components/portfolio/{Hero,BugHunt,Projects,Experience,About,Skills,Education,Certificates,Contact,Footer}.jsx`
- Test: `e2e/portfolio.spec.js`

**Interfaces, produced:** `ground` is `"night" | "cream" | "tomato" | "green" | "yellow" | "violet" | "pink" | "rust"`. `ground-amber` is gone. `ground-ink` stays for panels that are black in both themes.

- [ ] **Step 1: Record the speed baseline.** Build, then start the app on port 3123 with the `env` block from `playwright.config.mjs`. Run five times, and keep the median of `categories.performance.score` for Task 6. Stop the server.

```bash
npx lighthouse@13.9.1 http://127.0.0.1:3123/ --only-categories=performance --form-factor=mobile --output=json --output-path=<scratch>/before-N.json --chrome-flags=--headless=new
```

- [ ] **Step 2: Write the failing test** in `e2e/portfolio.spec.js`:

```js
const GROUNDS = {
  hero: "rgb(255, 82, 51)", approve: "rgb(0, 184, 113)", bugs: "rgb(255, 184, 0)", projects: "rgb(244, 236, 221)",
  experience: "rgb(91, 46, 255)", about: "rgb(0, 184, 113)", skills: "rgb(11, 9, 7)", education: "rgb(244, 236, 221)",
  certificates: "rgb(255, 138, 196)", contact: "rgb(255, 82, 51)",
};
for (const theme of ["dark", "light"]) {
  test(`every section stands on its colour (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("nara-theme", t), theme);
    await page.goto("/");
    const expected = { ...GROUNDS, ...(theme === "light" ? { skills: "rgb(255, 253, 248)" } : {}) };
    for (const [id, colour] of Object.entries(expected)) await expect(page.locator(`#${id}`), id).toHaveCSS("background-color", colour);
    await expect(page.locator("footer")).toHaveCSS("background-color", "rgb(255, 82, 51)");
  });
}
```

- [ ] **Step 3: Run it.** `npm run test:e2e -- e2e/portfolio.spec.js -g "stands on its colour"`. Expected: FAIL on `hero`, received `rgb(11, 9, 7)` in dark.

- [ ] **Step 4: Change the grounds.** In `globals.css`:
  - tomato `255 82 51`, green `0 184 113`, yellow `255 184 0`, pink `255 138 196`: text, muted, border, accent, and accent-hover are all `11 9 7`. Surfaces equal the ground, except yellow, which keeps amber's `255 253 248`.
  - violet `91 46 255`: text, muted, border, accent, and accent-hover are all `244 236 221`.
  - Split `ground-rust` from `ground-green`. Rust keeps its current values.
  - `.site` in dark: `--color-accent` and `--color-accent-2` become `255 184 0`.
  - Set each section's `ground` and the footer's class as in the spec's page table. `ground-amber` on the project status becomes `ground-yellow`.
  - Hero: "Break something" becomes `bg-[#0B0907] text-[#F4ECDD]` without a hover colour.

- [ ] **Step 5: Run the colour test and the accessibility spec.** `npm run test:e2e -- e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: PASS, in both themes, on desktop and mobile. Fix a contrast failure by changing the variable, not by excluding the element.

- [ ] **Step 6: Commit.** `git commit -am "feat(portfolio): use the bright section colours"`

---

### Task 2: Headings

**Files:**
- Create: `lib/sectionTitles.js`, `__tests__/sectionTitles.test.js`
- Modify: `components/portfolio/{Experience,About,Skills,Education,Certificates}.jsx`, `e2e/portfolio.spec.js`

**Interfaces, produced:**
- `rolesTitle(items: unknown[] | undefined): string`
- `educationTitle({ degree?: string, gpa?: string }): string`

- [ ] **Step 1: Write the failing unit tests.**

```js
import { it, expect } from "vitest";
import { rolesTitle, educationTitle } from "../lib/sectionTitles.js";

it("counts the roles", () => {
  expect(rolesTitle([1, 2, 3, 4, 5])).toBe("Five roles, newest on top");
  expect(rolesTitle([1, 2, 3, 4, 5, 6])).toBe("Six roles, newest on top");
  expect(rolesTitle(Array(12).fill(1))).toBe("12 roles, newest on top");
});
it("falls back to the plain label", () => {
  for (const items of [undefined, [], [1]]) expect(rolesTitle(items)).toBe("Experience");
});
it("names the degree and the GPA", () =>
  expect(educationTitle({ degree: "Informatics · S.Kom", gpa: "3.82 / 4.00" })).toBe("Informatics, GPA 3.82"));
it("leaves out what is missing", () => {
  expect(educationTitle({ degree: "Informatics · S.Kom" })).toBe("Informatics");
  expect(educationTitle({ gpa: "3.82 / 4.00" })).toBe("Education");
  expect(educationTitle({})).toBe("Education");
});
```

- [ ] **Step 2: Run them.** `npm test -- __tests__/sectionTitles.test.js`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement both functions.** Words for two to ten, digits above. The degree is the text before `·`, the GPA the text before `/`.

- [ ] **Step 4: Write the failing browser tests** in `e2e/portfolio.spec.js`:

```js
test("the headings say what each section shows", async ({ page }) => {
  await page.goto("/");
  for (const [id, title] of [
    ["experience", "Five roles, newest on top"], ["about", "Who checks the slips"],
    ["skills", "Pick a tool. See where I used it."], ["education", "Informatics, GPA 3.82"],
    ["certificates", "Every certificate, open to read"],
  ]) await expect(page.locator(`#${id} h2`)).toHaveText(title);
});
test("the graduation cutout does not cover the Education heading", async ({ page }) => {
  await page.goto("/");
  for (const width of [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const overlap = await page.locator("#education").evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector("h2"));
      const img = el.querySelector("img").getBoundingClientRect();
      return [...range.getClientRects()].some((r) => r.right > img.left && r.left < img.right && r.bottom > img.top && r.top < img.bottom);
    });
    expect(overlap, `${width}px`).toBe(false);
  }
});
```

- [ ] **Step 5: Set the titles.** Use the exact text above; Experience and Education call the functions. The cutout's negative top margins (`md:-mt-[110px] lg:-mt-[190px]`) were made for a short heading: remove or reduce them until the overlap test passes at all three widths. The heading test fails first; if the overlap test passes before the title changes, that is expected, because the old heading is short.

- [ ] **Step 6: Run** `npm test -- __tests__/sectionTitles.test.js` and `npm run test:e2e -- e2e/portfolio.spec.js`. Expected: PASS.

- [ ] **Step 7: Commit.** `feat(portfolio): say in each heading what the section shows`

---

### Task 3: The slip row

**Files:**
- Create: `lib/slips.js`, `__tests__/slips.test.js`, `components/portfolio/SlipLane.jsx`, `e2e/slips.spec.js`
- Modify: `app/globals.css`, `components/portfolio/Hero.jsx` (place the row under the name)

**Interfaces, produced:**
- `LIMIT = 2_000_000`
- `SLIPS: { id: number, title: string, amount: number }[]`, ids 1041 to 1048: Team lunch, 12 people 960000; Workshop room 1750000; Hotel for an offsite 4200000; Printed name badges 320000; Projector rental 2000000; Concert tickets 2600000; Train to Semarang 540000; New office sofa 7900000.
- `rupiah(amount): string`, such as `"Rp 1,750,000"`
- `decide(amount): "approved" | "rejected"`
- `slipMessage(slip, stamped: boolean): string`
- `<SlipLane />`, no props. Root `data-testid="slip-lane"`.

- [ ] **Step 1: Write the failing unit tests.**

```js
import { it, expect } from "vitest";
import { SLIPS, decide, rupiah, slipMessage } from "../lib/slips.js";

const slip = (title) => SLIPS.find((s) => s.title === title);

it("approves up to and including the limit", () => {
  expect(decide(1_999_999)).toBe("approved");
  expect(decide(2_000_000)).toBe("approved");
  expect(decide(2_000_001)).toBe("rejected");
});
it("says why", () => {
  expect(slipMessage(slip("Workshop room"), true)).toBe("Workshop room: approved, within the limit.");
  expect(slipMessage(slip("Hotel for an offsite"), true)).toBe("Hotel for an offsite: rejected, Rp 2,200,000 over the limit.");
  expect(slipMessage(slip("Workshop room"), false)).toBe("Workshop room: stamp removed.");
});
it("writes amounts like the rest of the page", () => expect(rupiah(960000)).toBe("Rp 960,000"));
it("has both outcomes and unique ids", () => {
  expect(new Set(SLIPS.map((s) => decide(s.amount)))).toEqual(new Set(["approved", "rejected"]));
  expect(new Set(SLIPS.map((s) => s.id)).size).toBe(SLIPS.length);
});
```

- [ ] **Step 2: Run them.** `npm test -- __tests__/slips.test.js`. Expected: FAIL, module not found. Implement `lib/slips.js`, and run again. Expected: PASS.

- [ ] **Step 3: Write the failing browser tests** in `e2e/slips.spec.js`:

```js
import { test, expect } from "@playwright/test";
import { openHome } from "./helpers";

const lane = (page) => page.getByTestId("slip-lane");
const slip = (page, title) => lane(page).getByRole("button", { name: title });
const pause = (page) => page.getByRole("button", { name: "Pause the slips" }).click();
const offset = (page) => lane(page).locator(".slip-track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test("a slip is stamped by the limit, and a second click removes the stamp", async ({ page }) => {
  await openHome(page);
  const hero = page.locator("#hero");
  await expect(hero).toContainText("Click a made-up request to stamp it. The limit is Rp 2,000,000.");
  await pause(page);
  await slip(page, "Workshop room").click();
  await expect(slip(page, "Workshop room")).toContainText("Approved");
  await expect(hero).toContainText("Workshop room: approved, within the limit.");
  await slip(page, "Workshop room").click();
  await expect(slip(page, "Workshop room")).not.toContainText("Approved");
  await expect(hero).toContainText("Workshop room: stamp removed.");
});

test("each request is read once, and both copies carry the stamp", async ({ page }) => {
  await openHome(page);
  await expect(lane(page).getByRole("button")).toHaveCount(8);
  await expect(lane(page).locator("[data-slip='1042']")).toHaveCount(2);
  await pause(page);
  await slip(page, "Workshop room").click();
  await expect(lane(page).locator("[data-slip='1042']").filter({ hasText: "Approved" })).toHaveCount(2);
});

test("the row moves until it is paused", async ({ page }) => {
  await openHome(page);
  const start = await offset(page);
  await expect.poll(() => offset(page)).toBeLessThan(start);
  await pause(page);
  const stopped = await offset(page);
  await page.waitForTimeout(500);
  expect(await offset(page)).toBe(stopped);
  await expect(page.getByRole("button", { name: "Move the slips" })).toBeVisible();
});

test("by keyboard, every focused slip is fully on screen", async ({ page }) => {
  await openHome(page);
  await page.waitForTimeout(2000); // let the row move away from its start
  await page.getByRole("link", { name: "Break something" }).focus();
  const seen = new Set();
  for (let i = 0; i < 12 && seen.size < 8; i++) {
    await page.keyboard.press("Shift+Tab");
    const at = await page.evaluate(() => {
      const el = document.activeElement.closest("[data-slip]");
      const box = el?.getBoundingClientRect();
      return el && { id: el.dataset.slip, left: box.left, right: box.right, width: innerWidth };
    });
    if (!at) continue;
    seen.add(at.id);
    expect(at.left, at.id).toBeGreaterThanOrEqual(0);
    expect(at.right, at.id).toBeLessThanOrEqual(at.width);
  }
  expect(seen.size).toBe(8);
  await page.keyboard.press("Enter");
  await expect(lane(page).locator(":focus")).toContainText(/Approved|Rejected/);
});

test("with reduced motion nothing moves and the row can be scrolled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page);
  expect(await lane(page).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await expect(lane(page)).toHaveCSS("overflow-x", "auto");
  await expect(page.getByRole("button", { name: "Pause the slips" })).toBeHidden();
});
```

- [ ] **Step 4: Run them.** `npm run test:e2e -- e2e/slips.spec.js`. Expected: FAIL, no `slip-lane`.

- [ ] **Step 5: Implement `SlipLane`.** Decisions that the tests don't fully fix:
  - Structure: root > lane (`role="group"`, `aria-label="Made-up budget requests"`, `overflow-x: hidden`) > `.slip-track` with two copies of the row; then one line with the message (a `<div>` with `aria-live="polite"`) and the pause button. Not a `<p>`: tests read the first `#hero p` as the tagline.
  - First copy: `<button>`s. Second copy: `<div aria-hidden="true">`s that react to clicks but can't take focus.
  - Movement: CSS `translateX(0)` to `translateX(-50%)`, 75 s, linear, endless. It pauses under the pointer and while the button says "Move the slips".
  - Keyboard focus: a slip that moved off to the left can't be reached by scrolling, because of the transform. So when a slip matches `:focus-visible`, drop the animation (offset 0), then call `scrollIntoView({ inline: "start", block: "nearest" })`. When focus leaves the lane, set `scrollLeft = 0` and let it move again, unless it was paused.
  - Look, from the mockup: paper slip 256×196px, hard shadow `5px 6px 0 rgb(11 9 7 / 0.22)`, slight turns, request number in mono above a dashed line, title 19px bold, amount in mono 16px bold. Stamp: 4px border, 28px, turned −9°, `#006B42` or `#A32E16`, appears in 0.22 s.
  - In `Hero`, the row goes below the name and is pulled up by `clamp(12px, 4.2vw, 60px)`. The name is in front and ignores the pointer.

- [ ] **Step 6: Run** `npm run test:e2e -- e2e/slips.spec.js e2e/motion.spec.js e2e/portfolio.spec.js`. Expected: PASS, including "hero entrance finishes visible", which still counts four `data-hero-item`s: the row isn't one.

- [ ] **Step 7: Commit.** `feat(portfolio): add request slips to stamp in the hero`

---

### Task 4: Portrait in the hero, test band, and About

**Files:**
- Modify: `components/portfolio/Hero.jsx`, `components/portfolio/About.jsx`, `e2e/portfolio.spec.js`, `e2e/slips.spec.js`

**Interfaces:**
- Consumes: `<SlipLane />` and `data-slip` (Task 3).
- Produces: `#hero` holds `data-testid="hero-stage"` (tomato: name, slips, tagline, buttons, portrait), then a full-width `ground-ink` band with `TEST_RESULTS`. Alt text stays "Mohammad Amirul Kurniawan Putranto at graduation".

- [ ] **Step 1: Change the tests first.**
  - Replace "the portrait in About stands on the edge of the section" with the same check for the hero: image inside `#hero`, its lower edge within 2px of the `hero-stage` lower edge, at 1440px and 390px; and no such image in `#about`.
  - In "the portrait stays on the edge without facts, and long words are not cut off", drop the portrait half and rename it "long words are not cut off".
  - Add to `e2e/slips.spec.js`, desktop only:

```js
test("a focused slip is not under the portrait", async ({ page, isMobile }) => {
  test.skip(isMobile, "the portrait stands below the text there");
  await openHome(page);
  const portrait = page.locator("#hero").getByRole("img", { name: /at graduation/ });
  await page.keyboard.press("Tab"); // the page now counts focus as keyboard focus
  for (const button of await lane(page).getByRole("button").all()) {
    await button.focus();
    const right = (await button.boundingBox()).x + 256;
    expect(right).toBeLessThanOrEqual((await portrait.boundingBox()).x);
  }
});
```

- [ ] **Step 2: Run them.** `npm run test:e2e -- e2e/portfolio.spec.js e2e/slips.spec.js -g "portrait"`. Expected: FAIL, no portrait in `#hero`.

- [ ] **Step 3: Build the hero.**
  - From 1000px: portrait `position: absolute`, right 0, bottom 0, width `clamp(380px, 40vw, 640px)`, in front of the slips, ignoring the pointer. Text at most `min(600px, 46vw)` wide.
  - Below 1000px: portrait after the buttons, against the right edge, width `min(84%, 420px)`.
  - `next/image` with `loading="eager"` and `sizes="(min-width: 1000px) 40vw, 84vw"`. Not a `data-hero-item`: fading the largest image in would delay the largest paint.
  - Test band: heading "The tests behind this website", the four rows side by side where they fit, the date, and the link. It keeps its `data-hero-item`.

- [ ] **Step 4: Rebuild About** without the portrait: heading and facts on the left, text and the outdoor photo on the right, normal padding below. Without facts, the left column holds only the heading.

- [ ] **Step 5: Run** `npm run test:e2e -- e2e/portfolio.spec.js e2e/slips.spec.js e2e/motion.spec.js e2e/toys.spec.js e2e/accessibility.spec.js`. Expected: PASS.

- [ ] **Step 6: Commit.** `feat(portfolio): put the portrait in the hero`

---

### Task 5: Skills linked to projects

**Files:**
- Create: `lib/skillProjects.js`, `__tests__/skillProjects.test.js`
- Modify: `components/portfolio/Skills.jsx`, `__tests__/skillsLanguages.test.jsx`, `e2e/portfolio.spec.js`, `e2e/accessibility.spec.js`

**Interfaces, produced:** `projectsFor(skill: string, projects: { name: string, tags?: string[] | null }[] | undefined): project[]`, in list order.

- [ ] **Step 1: Write the failing unit tests.**

```js
import { it, expect } from "vitest";
import { projectsFor } from "../lib/skillProjects.js";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults.js";

const names = (skill, projects) => projectsFor(skill, projects).map((p) => p.name);

it("matches whole tags, ignoring case", () => {
  const projects = [{ name: "A", tags: ["playwright"] }, { name: "B", tags: ["Playwright Test"] }, { name: "C", tags: ["GoFr"] }];
  expect(names("Playwright", projects)).toEqual(["A"]);
  expect(names("Go", projects)).toEqual([]);
});
it("knows the two names that differ", () => {
  expect(names("Prisma ORM", [{ name: "A", tags: ["Prisma"] }])).toEqual(["A"]);
  expect(names("Laravel", [{ name: "A", tags: ["Laravel 12"] }])).toEqual(["A"]);
});
it("survives missing tags and projects", () => {
  expect(projectsFor("Go", [{ name: "A" }, { name: "B", tags: null }])).toEqual([]);
  expect(projectsFor("Go", undefined)).toEqual([]);
});
it("finds a project for 26 of the 42 default skills", () => {
  const skills = Object.values(PORTFOLIO_DEFAULTS.skills.skills).flat();
  expect(skills).toHaveLength(42);
  expect(skills.filter((s) => projectsFor(s, PORTFOLIO_DEFAULTS.projects).length)).toHaveLength(26);
});
```

- [ ] **Step 2: Run them.** `npm test -- __tests__/skillProjects.test.js`. Expected: FAIL, module not found. Implement, and run again. Expected: PASS.

- [ ] **Step 3: Write the failing browser tests** in `e2e/portfolio.spec.js`:

```js
test("a skill shows the projects that used it", async ({ page }) => {
  await page.goto("/");
  const skills = page.locator("#skills");
  const used = skills.locator("[data-testid=project-slips] [data-used]");
  const playwright = skills.getByRole("button", { name: "Playwright", exact: true });
  await expect(used).toHaveCount(0);
  await playwright.click();
  await expect(playwright).toHaveAttribute("aria-pressed", "true");
  await expect(used).toHaveCount(3);
  await expect(skills.getByText(/^Playwright: .*QA Automation Suite/)).toBeInViewport();

  await skills.getByRole("button", { name: "Figma", exact: true }).click();
  await expect(playwright).toHaveAttribute("aria-pressed", "false");
  await expect(used).toHaveCount(4);
  await skills.getByRole("button", { name: "Figma", exact: true }).click();
  await expect(used).toHaveCount(0);
});
test("a skill without a project is plain text", async ({ page }) => {
  await page.goto("/");
  const skills = page.locator("#skills");
  await expect(skills).toContainText("Leadership");
  await expect(skills.getByRole("button", { name: "Leadership" })).toHaveCount(0);
  await expect(skills).toContainText("The ones in plain text have no project on this page.");
});
```

In `e2e/accessibility.spec.js`, add for both themes "Skills stays readable with a skill chosen": press "Playwright", then expect no small text and no axe violations in `#skills`.

- [ ] **Step 4: Run them.** `npm run test:e2e -- e2e/portfolio.spec.js e2e/accessibility.spec.js -g "skill"`. Expected: FAIL, no "Playwright" button.

- [ ] **Step 5: Implement.**
  - Each group row lists its skills. Buttons are at least 44px high, outlined; the pressed one is filled. Skills without a project are text in the same row.
  - The answer, "Playwright: QA Automation Suite, …", sits directly under the pressed skill's group, in an `aria-live="polite"` paragraph that each group always has. This keeps it on screen on a phone.
  - `data-testid="project-slips"`: a list with every project's name and type. Used ones get `data-used`, a filled ground (`bg-text-primary text-background`), and are raised 6px; with reduced motion they don't slide. The rest are outlined, in full-strength text. From 1024px it stands beside the skills, below that after them.
  - Languages and "In numbers" move below, side by side from 640px.
  - In `skillsLanguages.test.jsx`, make the mock return `{ data: [] }` for the section `"projects"`. Otherwise it hands the skills object to code that expects a list.

- [ ] **Step 6: Run** `npm test` and `npm run test:e2e -- e2e/portfolio.spec.js e2e/accessibility.spec.js`. Expected: PASS.

- [ ] **Step 7: Commit.** `feat(portfolio): link each skill to the projects that used it`

---

### Task 6: Whole-page check

**Files:** Modify only what a check finds.

- [ ] **Step 1: Run everything.** `npm run lint`, `npm test`, `npm run test:e2e`, `npm audit --omit=dev --audit-level=high`. Expected: 0 lint problems, all tests pass, 0 vulnerabilities.
- [ ] **Step 2: Speed.** Repeat Task 1's five Lighthouse runs. Expected: the median is not lower than the baseline. If it is, look at the portrait's size and loading first.
- [ ] **Step 3: Look at it.** Take screenshots of every section at 390px and 1440px, in both themes, with one approved and one rejected slip and one chosen skill. Compare the hero with the mockup. Check that the face is never covered, the floating chat button covers no control at rest, and neighbouring sections are easy to tell apart.
- [ ] **Step 4: Colour share.** Measure section heights at 1920×911 in the dark theme, as the spec did. Record the share of tomato, green, yellow, violet, and pink. Before: 9%.
- [ ] **Step 5: Commit** any fix with its test, then run the final review from the executing skill. Ask the owner before pushing.
