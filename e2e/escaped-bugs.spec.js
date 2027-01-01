import { test, expect as baseExpect } from "@playwright/test";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults";
import { calmHome, catchBug, demo, hunt, openHome, reloadHome, report } from "./helpers";

// During a hunt, five made-up objects on the page go wrong, and visitors see a Playwright test
// for each. These are those tests, run in both directions: each must fail while its bug is
// loose, and pass once the bug is caught. __tests__/shopTests.test.js fails if the text shown
// differs from the code here.

const checks = {
  async limit({ page, expect }) {
    const slip = page.getByRole("button", { name: /Projector rental/ });
    await slip.click();
    await expect(slip).toContainText("Approved");
  },
  async reminder({ claim, expect }) {
    await claim.getByRole("button", { name: "Approve" }).click();
    await claim.getByRole("slider", { name: "Day" }).fill("7");
    await expect(claim.getByRole("list")).not.toContainText("Reminder to the approver");
  },
  async filter({ staff, expect }) {
    await expect(staff.locator("label").filter({ hasNotText: "Laravel" })).toHaveCount(0);
  },
  async mean({ scores, expect }) {
    const mean = await scores.getByText(/^Mean \d/).innerText();
    expect(Number(mean.replace("Mean ", ""))).toBeLessThanOrEqual(100);
  },
  async date({ parcel, expect }) {
    const day = await parcel.getByTestId("delivery-day").innerText();
    expect(new Date(`${day} 12:00 UTC`).getUTCDate()).toBe(parseInt(day));
  },
};

const PLACE = { limit: "slips", reminder: "claim", filter: "staff", mean: "scores", date: "parcel" };
const IN_DEMOS = ["limit", "reminder", "filter", "mean"]; // the parcel is only there during a hunt
const expect = baseExpect.configure({ timeout: 2000 });
const parts = (page) => ({
  page,
  expect,
  claim: demo(page, "claim"),
  staff: demo(page, "staff"),
  scores: demo(page, "scores"),
  parcel: page.getByTestId("parcel"),
});
const slip = (page) => page.getByRole("button", { name: /Projector rental/ });
const openFolders = (page) => page.getByRole("button", { name: "Open all folders" }).click();

for (const id of Object.keys(checks)) {
  test(`the ${id} test fails with the bug and passes once it is caught`, async ({ page }) => {
    await calmHome(page);
    await hunt(page);
    await expect(checks[id](parts(page))).rejects.toThrow(/expect\(/);
    await reloadHome(page); // the first run has used the demo
    await hunt(page);
    await catchBug(page, PLACE[id]);
    await checks[id](parts(page));
  });
}

for (const id of IN_DEMOS) {
  test(`without a hunt, the ${id} test passes`, async ({ page }) => {
    await calmHome(page);
    await openFolders(page);
    await checks[id](parts(page));
  });
}

test("before a hunt there is nothing to report, and no parcel", async ({ page }) => {
  await calmHome(page);
  await openFolders(page);
  await expect(page.getByRole("button", { name: "Find the other five" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Report a bug" })).toHaveCount(0);
  await expect(page.getByTestId("parcel")).toHaveCount(0);
});

test("a hunt puts eight things up for report, but none with a fault of its own", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  await expect(page.getByRole("button", { name: "Report a bug" })).toHaveCount(8);
  for (const own of [demo(page, "colour"), demo(page, "save"), demo(page, "systems"), page.locator("#approve")]) {
    await expect(own).toBeVisible();
    await expect(own.getByRole("button", { name: "Report a bug" })).toHaveCount(0);
  }
});

test("the stamp and the line correct themselves when the bug is caught", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  const area = page.getByTestId("slip-lane-area");
  await slip(page).click();
  await expect(slip(page)).toContainText("Rejected");
  await expect(area).toContainText("Projector rental: rejected, Rp 0 over the limit.");
  await catchBug(page, "slips");
  await expect(slip(page)).toContainText("Approved");
  await expect(area).toContainText("Projector rental: approved, within the limit.");
});

test("the reminder bug shows after the demo has played by itself", async ({ page }) => {
  await openHome(page);
  await hunt(page);
  const claim = demo(page, "claim");
  await claim.getByRole("slider", { name: "Day" }).scrollIntoViewIfNeeded();
  await expect(claim.locator("h4")).toHaveText("Day 6: submitted", { timeout: 15_000 });
  await claim.getByRole("button", { name: "Approve" }).click();
  await claim.getByRole("slider", { name: "Day" }).fill("10");
  await expect(claim.getByRole("list")).toContainText("Day 9 Reminder to the approver");
});

test("a caught bug is explained, with its test open, and has the focus", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  await catchBug(page, "claim");
  const card = report(page, "claim");
  const title = card.getByText("Reminders go out after the decision");
  await expect(title).toBeFocused();
  await expect(title).toHaveText("Caught: Reminders go out after the decision"); // what a screen reader says
  await expect(card).toContainText("The reminder never looked at whether someone had decided.");
  await expect(card.locator("pre")).toBeVisible();
  await expect(card.locator("pre")).toContainText('not.toContainText("Reminder to the approver")');
});

test("three places are fine and say so", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  for (const place of ["recall", "compare", "schedule"]) {
    const button = report(page, place).getByRole("button", { name: "Report a bug" });
    await expect(report(page, place)).not.toContainText("This one works as it should.");
    await button.click();
    await expect(report(page, place)).toContainText("This one works as it should.");
    await expect(button).toBeFocused();
  }
});

test("by keyboard: start, report, and stop", async ({ page }) => {
  await calmHome(page);
  const start = page.getByRole("button", { name: "Find the other five" });
  await start.focus();
  await page.keyboard.press("Enter");
  const stop = page.getByRole("button", { name: "Stop looking" });
  await expect(stop).toBeFocused();
  await report(page, "claim").getByRole("button").focus();
  await page.keyboard.press("Enter");
  await expect(report(page, "claim")).toContainText("Caught");
  await stop.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Keep looking: 1 of 5 caught" })).toBeFocused();
  await expect(page.getByTestId(/^report-/)).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the hunt is not offered", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Five more got out.")).toBeHidden();
  });
});

// ─── The counter ─────────────────────────────────────────────────────────────

const counter = (page) => page.getByTestId("bug-counter");
const count = (page) => counter(page).getByRole("button", { name: /^Bugs: / });
const openList = (page) => count(page).click();
const gotOut = (page, name) => page.locator("#bugs").getByRole("button", { name });

test("the counter follows the catches, and its list hints at the rest", async ({ page }) => {
  await calmHome(page);
  await expect(counter(page)).toHaveCount(0);
  await hunt(page);
  await expect(count(page)).toHaveText("Bugs: 0 of 5");
  await catchBug(page, "claim");
  await expect(count(page)).toHaveText("Bugs: 1 of 5");
  await expect(count(page)).toHaveAttribute("aria-expanded", "false");
  await openList(page);
  await expect(count(page)).toHaveAttribute("aria-expanded", "true");
  await expect(counter(page).getByRole("listitem")).toHaveCount(5);
  await expect(counter(page)).toContainText("Reminders go out after the decision");
  await expect(counter(page)).toContainText("A search finds one person too many.");
  await expect(counter(page)).not.toContainText("The search lists someone who doesn’t match");
});

test("Escape closes the list and gives the focus back", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  await openList(page);
  await counter(page).getByRole("button", { name: "Show all five" }).focus();
  await page.keyboard.press("Escape");
  await expect(counter(page).getByRole("listitem")).toHaveCount(0);
  await expect(count(page)).toBeFocused();
});

test("Show all five names them without catching them, and leads to each", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  await openList(page);
  await counter(page).getByRole("button", { name: "Show all five" }).click();
  await expect(counter(page)).toContainText("The search lists someone who doesn’t match");
  await expect(counter(page).getByRole("link")).toHaveCount(5);
  await expect(count(page)).toHaveText("Bugs: 0 of 5");
  await expect(counter(page).getByRole("button", { name: "Show all five" })).toHaveCount(0);
  await counter(page).getByRole("link", { name: "The staff table, in an Experience folder" }).click();
  await expect(page.locator("#experience h2")).toBeInViewport();
});

test("a reload ends the hunt but keeps the catches", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  await catchBug(page, "claim");
  await reloadHome(page);
  await expect(gotOut(page, "Keep looking: 1 of 5 caught")).toBeVisible();
  await expect(counter(page)).toHaveCount(0);
  await openFolders(page);
  for (const id of IN_DEMOS) await checks[id](parts(page));
  await hunt(page);
  await expect(count(page)).toHaveText("Bugs: 1 of 5");
});

test("Stop repairs everything and leaves the page where it is", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  await openList(page);
  const folders = page.getByRole("button", { name: "Close all folders" });
  // Not scrollY: the report buttons above the screen go away, and the browser makes up for it.
  const top = () => folders.evaluate((el) => Math.round(el.getBoundingClientRect().top));
  await expect(folders).toBeInViewport();
  const before = await top();
  await counter(page).getByRole("button", { name: "Stop", exact: true }).click();
  await expect(counter(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Report a bug" })).toHaveCount(0);
  await expect(page.getByTestId("parcel")).toHaveCount(0);
  await expect(page.locator("#main")).toBeFocused();
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);
  for (const id of IN_DEMOS) await checks[id](parts(page));
});

// Not every browser makes up for what goes away above the screen: Safari on iPhones doesn't.
for (const [what, press] of [
  ["Stop", (page) => counter(page).getByRole("button", { name: "Stop", exact: true }).click()],
  ["Release them again", (page) => counter(page).getByRole("button", { name: "Release them again" }).click()],
]) {
  test(`${what} keeps the place without the browser's help`, async ({ page }) => {
    await calmHome(page);
    await hunt(page);
    await page.addStyleTag({ content: "* { overflow-anchor: none !important }" }).catch(() => {});
    await page.evaluate(() => document.documentElement.style.setProperty("overflow-anchor", "none"));
    for (const place of Object.values(PLACE)) await catchBug(page, place);
    const seen = page.locator("#certificates h2");
    await seen.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await openList(page);
    const top = () => seen.evaluate((el) => Math.round(el.getBoundingClientRect().top));
    const before = await top();
    await press(page);
    await expect(page.locator("#hero pre")).toHaveCount(0); // the card at the top has gone
    await page.waitForTimeout(300);
    expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1);
  });
}

test("catching all five ends it, and they can be released again", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  for (const place of Object.values(PLACE)) await catchBug(page, place);
  await expect(count(page)).toHaveText("Bugs: 5 of 5");
  await openList(page);
  await expect(counter(page)).toContainText("All five caught. An accessibility scan finds none of them");
  await expect(gotOut(page, "Release them again")).toBeVisible();
  await counter(page).getByRole("button", { name: "Release them again" }).click();
  await expect(count(page)).toHaveText("Bugs: 0 of 5");
  await expect(page.getByRole("button", { name: "Report a bug" })).toHaveCount(8);
});

test("without one of the demos, the rest can still all be caught", async ({ page }) => {
  const experience = PORTFOLIO_DEFAULTS.experience.filter(({ role }) => !role.includes("Bootcamp"));
  await calmHome(page, { content: { experience } });
  await expect(page.locator("#bugs")).toContainText("Four more got out.");
  await hunt(page);
  await expect(count(page)).toHaveText("Bugs: 0 of 4");
  for (const place of ["slips", "claim", "scores", "parcel"]) await catchBug(page, place);
  await openList(page);
  await expect(counter(page)).toContainText("All four caught.");
});

test("a damaged memory starts from nothing", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("nara-escaped-bugs", "not json"));
  await calmHome(page);
  await expect(gotOut(page, "Find the other five")).toBeVisible();
  expect(errors).toEqual([]);
});

test("on a small screen the open list leaves Kaia's button free", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await calmHome(page);
  await hunt(page);
  await openList(page);
  await counter(page).getByRole("button", { name: "Show all five" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  const list = await counter(page).getByRole("region", { name: "Escaped bugs" }).boundingBox();
  const toggle = await count(page).boundingBox();
  const kaia = await page.getByTestId("chat-bubble").boundingBox();
  expect(list.y).toBeGreaterThanOrEqual(60); // below the navigation
  expect(list.y + list.height).toBeLessThanOrEqual(kaia.y);
  expect(toggle.x + toggle.width).toBeLessThan(kaia.x);
});
