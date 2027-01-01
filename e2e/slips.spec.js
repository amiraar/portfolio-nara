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

test("each request is read once, and every copy carries the stamp", async ({ page }) => {
  await openHome(page);
  await expect(lane(page).getByRole("button")).toHaveCount(8);
  await expect(lane(page).locator("[data-slip='1042']")).toHaveCount(3);
  await pause(page);
  await slip(page, "Workshop room").click();
  await expect(lane(page).locator("[data-slip='1042']").filter({ hasText: "Approved" })).toHaveCount(3);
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

test("a focused slip is not under the portrait", async ({ page, isMobile }) => {
  test.skip(isMobile, "the portrait stands below the text there");
  await openHome(page);
  const portrait = page.locator("#hero").getByRole("img", { name: /at graduation/ });
  await page.keyboard.press("Tab"); // the page now counts focus as keyboard focus
  for (const button of await lane(page).getByRole("button").all()) {
    await button.focus();
    const box = await button.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual((await portrait.boundingBox()).x);
  }
});

test("the row still fills a wide screen at the end of its loop", async ({ page }) => {
  await page.setViewportSize({ width: 3440, height: 1200 });
  await openHome(page);
  const right = await lane(page).locator(".slip-track").evaluate((el) => {
    const [loop] = el.getAnimations();
    loop.pause();
    loop.currentTime = loop.effect.getComputedTiming().duration - 1;
    return el.getBoundingClientRect().right;
  });
  expect(right).toBeGreaterThanOrEqual(3440);
});

test("a focused slip is not under the navigation", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: "Pause the slips" }).focus();
  await lane(page).evaluate((el) => {
    const top = el.querySelector("button").getBoundingClientRect().top;
    window.scrollBy({ top: top - 20, behavior: "instant" });
  });
  await page.keyboard.press("Shift+Tab");
  const focused = lane(page).locator(":focus");
  await expect(focused).toHaveCount(1);
  const nav = await page.locator("nav").first().boundingBox();
  await expect.poll(async () => (await focused.boundingBox()).y).toBeGreaterThanOrEqual(nav.y + nav.height);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the slips stand still and give no instructions", async ({ page }) => {
    await page.goto("/");
    await expect(lane(page).locator(".slip-track")).toHaveCSS("animation-name", "none");
    await expect(page.getByText("Click a made-up request")).toBeHidden();
    await expect(page.getByRole("button", { name: "Pause the slips" })).toBeHidden();
  });
});
