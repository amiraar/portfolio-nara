import { test, expect as baseExpect } from "@playwright/test";
import { calmHome, catchBug, demo, hunt, reloadHome, report } from "./helpers";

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

test("a caught bug is explained, with its test open, and has the focus", async ({ page }) => {
  await calmHome(page);
  await hunt(page);
  await catchBug(page, "claim");
  const card = report(page, "claim");
  await expect(card.getByText("Reminders go out after the decision")).toBeFocused();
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
