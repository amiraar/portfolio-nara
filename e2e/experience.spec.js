import { test, expect } from "@playwright/test";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults";
import { calmHome, demo, openHome } from "./helpers";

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
  await openHome(page, {
    content: { experience: [{ role: "Helper" }, { role: "Cook", company: "Other", tags: null, description: null }] },
  });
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

test.describe("the demos in the folders", () => {
  test.beforeEach(async ({ page }) => {
    await calmHome(page);
    await page.getByRole("button", { name: "Open all folders" }).click();
  });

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
    await expect(staff.getByRole("button", { name: "Restore" })).toBeFocused();
  });

  test("the sliders change what they stand beside", async ({ page }) => {
    await demo(page, "schedule").getByRole("slider").fill("4");
    await expect(demo(page, "schedule")).toContainText("Too late by 1 week.");
    await demo(page, "scores").getByRole("slider").fill("0");
    await expect(demo(page, "scores")).toContainText("Mean 69.4, median 72.0");
    await demo(page, "compare").getByRole("slider").fill("80");
    await expect(demo(page, "compare").getByTestId("compare-line")).toHaveAttribute("style", /80%/);
  });
});
