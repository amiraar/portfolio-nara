import { test, expect } from "@playwright/test";
import { calmHome, openHome } from "./helpers.js";

const tape = (page) => page.getByTestId("tape-projects");
const offset = (page) =>
  tape(page).locator(".tape-track").evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test("a tape moves until it is paused", async ({ page }) => {
  await openHome(page);
  await tape(page).scrollIntoViewIfNeeded();
  const start = await offset(page);
  await expect.poll(() => offset(page)).not.toBe(start);
  await tape(page).getByRole("button", { name: "Pause the moving facts" }).click();
  const stopped = await offset(page);
  await page.waitForTimeout(500);
  expect(await offset(page)).toBe(stopped);
  await tape(page).getByRole("button", { name: "Move the facts" }).click();
  await expect.poll(() => offset(page)).not.toBe(stopped);
});

test("with reduced motion the tapes stand still and have no button", async ({ page }) => {
  await calmHome(page);
  await expect(tape(page).locator(".tape-track")).toHaveCSS("animation-name", "none");
  await expect(tape(page).getByRole("button", { includeHidden: true })).toBeHidden();
});

test("a tape fills even a very wide screen, and doesn't widen the page", async ({ page, isMobile }) => {
  for (const width of isMobile ? [320, 390] : [1024, 3440]) {
    await page.setViewportSize({ width, height: 900 });
    await calmHome(page);
    for (const id of ["tape-projects", "tape-experience"]) {
      const room = await page.getByTestId(id).evaluate((el) => {
        const track = el.querySelector(".tape-track");
        const copies = track.children.length;
        // What is left of the track once it has moved by one copy
        return (track.scrollWidth * (copies - 1)) / copies - el.clientWidth;
      });
      expect(room, `${id} at ${width}px`).toBeGreaterThanOrEqual(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("a fact goes when the content no longer says it", async ({ page }) => {
  await calmHome(page, { content: { projects: [{ name: "One", description: "Two approval paths." }] } });
  await expect(tape(page)).toContainText("two approval paths");
  await expect(tape(page)).not.toContainText("confirmed bugs");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the work is readable and nothing dead is shown", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#panel-0")).toContainText("each re-checked by hand");
    await expect(page.getByTestId("certificate-list")).toBeVisible();
    for (const el of await page.locator("[data-needs-js]").all()) await expect(el).toBeHidden();
    expect(await page.locator("[data-needs-js]").count()).toBeGreaterThan(8);
    await expect(page.locator(".tape-track").first()).toHaveCSS("animation-name", "none");
  });
});
