import { test, expect } from "@playwright/test";
import { calmHome, openHome } from "./helpers.js";

const status = (page) => page.getByTestId("desk-status");
const deskOf = (page) => page.getByTestId("desk");
const lensOf = (page) => page.getByRole("button", { name: /^Magnifier/ });
const question = (page, text) => page.getByTestId("questions").getByRole("listitem").filter({ hasText: text });

test("Show me finds every answer, with the whole glass on the desk", async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await calmHome(page);
    for (const [about, answer] of [
      [/bootcamp end/, "18 August 2025"],
      [/AIESEC in UGM/, "Dhita Chandra"],
      [/last lab certificate/, "30 August 2024"],
    ]) {
      await question(page, about).getByRole("button", { name: "Show me" }).click();
      await expect(status(page)).toHaveText(`Found it: ${answer}`);
      await expect(question(page, about)).toContainText(answer);
      await expect(question(page, about).getByRole("button", { name: "Look again" })).toBeVisible();
      await expect(lensOf(page)).toBeFocused();
      await expect(lensOf(page)).toBeInViewport({ ratio: 0.9 });
      const [lens, desk] = [await lensOf(page).boundingBox(), await deskOf(page).boundingBox()];
      expect(lens.x).toBeGreaterThanOrEqual(desk.x - 1);
      expect(lens.y).toBeGreaterThanOrEqual(desk.y - 1);
      expect(lens.x + lens.width).toBeLessThanOrEqual(desk.x + desk.width + 1);
      expect(lens.y + lens.height).toBeLessThanOrEqual(desk.y + desk.height + 1);
    }
  }
});

test("the navigation doesn't cover the glass after Show me", async ({ page }) => {
  for (const [width, height] of [[375, 667], [1366, 650], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await calmHome(page);
    for (const about of [/bootcamp end/, /AIESEC in UGM/, /last lab certificate/]) {
      await question(page, about).getByRole("button", { name: "Show me" }).click();
      const nav = await page.getByRole("navigation", { name: "Main" }).boundingBox();
      await expect.poll(async () => (await lensOf(page).boundingBox()).y, `${about} at ${width}px`).toBeGreaterThanOrEqual(nav.height);
      const lens = await lensOf(page).boundingBox();
      expect(lens.y + lens.height).toBeLessThanOrEqual(height);
    }
  }
});

test("an answer asked for before the desk is measured isn't undone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // A busy phone: the first measurement arrives late
  await page.addInitScript(() => {
    const Real = window.ResizeObserver;
    window.ResizeObserver = class extends Real {
      constructor(callback) {
        super((...args) =>
          setTimeout(() => {
            callback(...args);
            if (args[0].some(({ target }) => target.dataset.testid === "desk")) window.deskMeasured = true;
          }, 3000)
        );
      }
    };
  });
  await calmHome(page);
  await question(page, /bootcamp end/).getByRole("button", { name: "Show me" }).click();
  await expect(status(page)).toHaveText("Found it: 18 August 2025");
  await page.waitForFunction(() => window.deskMeasured);
  await expect(status(page)).toHaveText("Found it: 18 August 2025");
  await expect(deskOf(page).getByRole("button", { name: /^Delegate, AIESEC/ })).toHaveAttribute("style", /left: 74%/);
});

test("the glass shows what lies under its middle, larger", async ({ page }) => {
  await calmHome(page);
  await question(page, /bootcamp end/).getByRole("button", { name: "Show me" }).click();
  // The same spot of the sheet (the middle of the date) in the picture and in the enlarged copy
  const centres = await page.getByTestId("desk").evaluate((desk) => {
    const middle = (el) => {
      const box = el.getBoundingClientRect();
      return [box.x + box.width / 2, box.y + box.height / 2];
    };
    const lens = middle(desk.querySelector(".lens"));
    const from = (el) => middle(el).map((v, i) => lens[i] - v);
    const [sheet, copy] = desk.querySelectorAll('img[src*="softwareseni-start"]');
    return { sheet: from(sheet), copy: from(copy) };
  });
  expect(centres.copy[0]).toBeCloseTo(centres.sheet[0] * 3, -1);
  expect(centres.copy[1]).toBeCloseTo(centres.sheet[1] * 3, -1);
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
  await deskOf(page).evaluate((el) => el.scrollIntoView({ block: "center" }));
  for (const thing of [lensOf(page), deskOf(page).getByRole("button", { name: /^Faculty Committee/ })]) {
    const box = await thing.boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 120, y + 40, { steps: 5 });
    await page.mouse.up();
    await page.mouse.move(x, y); // moving on without the button must not drag it along
    const moved = await thing.boundingBox();
    expect(Math.round(moved.x - box.x)).toBe(-120);
    expect(Math.round(moved.y - box.y)).toBe(40);
  }
});

test("a click puts the magnifier on a certificate", async ({ page }) => {
  await calmHome(page);
  await expect(status(page)).toContainText("Lab Assistant, Even semester");
  await deskOf(page).getByRole("button", { name: /^Delegate, AIESEC/ }).click({ position: { x: 20, y: 20 } });
  await expect(status(page)).toHaveText("Under the magnifier: Delegate, AIESEC Future Leaders");
});

test("a finger scrolls on a certificate and drags only the magnifier", async ({ page, isMobile }) => {
  test.skip(!isMobile, "touch only");
  await calmHome(page);
  await expect(lensOf(page)).toHaveCSS("touch-action", "none");
  const sheet = deskOf(page).getByRole("button", { name: /^START Bootcamp/ });
  await expect(sheet).toHaveCSS("touch-action", "auto");
  await expect(sheet).toHaveAttribute("style", /left: 27%/); // the desk has been measured
  const before = await sheet.evaluate((el) => el.style.cssText);
  await sheet.dispatchEvent("pointerdown", { pointerType: "touch", button: 0, clientX: 50, clientY: 50 });
  await sheet.dispatchEvent("pointermove", { pointerType: "touch", clientX: 120, clientY: 90 });
  expect(await sheet.evaluate((el) => el.style.cssText)).toBe(before);
  await sheet.tap({ position: { x: 20, y: 20 } });
  await expect(status(page)).toContainText("START Bootcamp");
});

test("sorting says which pile is which, and everything goes back", async ({ page }) => {
  await calmHome(page);
  await page.getByRole("button", { name: "Sort into two piles" }).click();
  await expect(status(page)).toHaveText(
    /^(Left|Top): Work & teaching\. (Right|Bottom): Organisations & activities\.$/
  );
  await expect(page.getByRole("button", { name: "Scatter them" })).toBeVisible();
  await page.getByRole("button", { name: "Put it all back" }).click();
  await expect(page.getByRole("button", { name: "Sort into two piles" })).toBeVisible();
  await expect(status(page)).toHaveText(/^Under the magnifier/);
});

test("turning a phone puts the certificates where they fit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await calmHome(page);
  const sheet = deskOf(page).getByRole("button", { name: /^START Bootcamp/ });
  await expect(sheet).toHaveAttribute("style", /left: 27%/);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(sheet).toHaveAttribute("style", /left: 13%/);
  await question(page, /last lab certificate/).getByRole("button", { name: "Show me" }).click();
  // The desk is higher than the screen now
  await expect(lensOf(page)).toBeInViewport({ ratio: 0.9 });
});

test("the strength slider says and changes how much larger", async ({ page }) => {
  await openHome(page);
  const slider = page.getByRole("slider", { name: /^Magnifier strength/ });
  const copy = deskOf(page).locator(".desk-copy");
  await expect(copy).toHaveAttribute("style", /scale\(3\)/);
  await slider.fill("5");
  await expect(copy).toHaveAttribute("style", /scale\(5\)/);
  await expect(page.getByText("Magnifier strength: 5×")).toBeVisible();
});

test("the list has every certificate, its viewer, and a way to magnify each page", async ({ page }) => {
  await calmHome(page);
  const list = page.getByTestId("certificate-list");
  await expect(list.getByRole("listitem")).toHaveCount(6);
  await expect(list.getByRole("button", { name: /^Magnify/ })).toHaveCount(8);
  await list.getByRole("button", { name: /^Magnify: Odd semester/ }).click();
  await expect(status(page)).toHaveText("Under the magnifier: Lab Assistant, Odd semester 2022/2023");
  await list.getByRole("button", { name: /^Open full size: Lab Assistant/ }).click();
  await expect(page.locator("dialog[open]")).toContainText("1 / 3");
});
