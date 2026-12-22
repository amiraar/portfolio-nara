import { test, expect } from "@playwright/test";

const REVEAL_SECTIONS = ["about", "experience", "projects", "skills", "education", "certificates", "contact"];

test.beforeEach(async ({ page }) => {
  // No database in e2e: an empty response makes every section use the code defaults.
  await page.route("**/api/portfolio", (route) => route.fulfill({ json: { content: {} } }));
});

/** Computed opacity of the first element matching `selector`. */
function opacityOf(page, selector) {
  return page.locator(selector).first().evaluate((el) => getComputedStyle(el).opacity);
}

test("sections end fully visible after jumping to the bottom", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const selector = "#contact [data-reveal-section]";
  await expect(page.locator(selector)).toHaveCount(1);
  await expect.poll(() => opacityOf(page, selector)).toBe("1");
});

test("reduced motion: every section is visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (const id of REVEAL_SECTIONS) {
    const selector = `#${id} [data-reveal-section]`;
    await expect(page.locator(selector), id).toHaveCount(1);
    await page.locator(selector).scrollIntoViewIfNeeded();
    await expect.poll(() => opacityOf(page, selector), { message: id }).toBe("1");
  }
});

test("hero entrance finishes visible", async ({ page }) => {
  await page.goto("/");
  const items = page.locator("#hero [data-hero-item]");
  await expect(items).toHaveCount(7);
  for (let i = 0; i < 7; i++) {
    await expect.poll(() => items.nth(i).evaluate((el) => getComputedStyle(el).opacity), { message: `item ${i}` }).toBe("1");
  }
});

// The name is split across <h1>, <em> and a block <span>, so allow any whitespace
// between the words; anchors reject a doubled or letter-by-letter name.
const nameRegex = (name) => new RegExp(`^${name.split(" ").join("\\s*")}$`);

test("hero name is read as one name", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#hero [data-char]").first()).toBeAttached();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    nameRegex("Mohammad Amirul Kurniawan Putranto")
  );
});

test("hero name survives CMS content arriving late", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  // Registered after beforeEach, so this route wins (Playwright runs routes in reverse order).
  await page.route("**/api/portfolio", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ json: { content: { hero: { name: "Ada King Lovelace", tagline: "Test tagline" } } } });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(nameRegex("Ada King Lovelace"));
  await expect(page.locator("#hero [data-char]").first()).toBeAttached();
  expect(errors).toEqual([]);
});

test("reduced motion: hero name is not split", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  // Give the effect time to run before asserting nothing was split.
  await page.waitForTimeout(1000);
  await expect(page.locator("#hero [data-char]")).toHaveCount(0);
});

test("gradient second name still paints after the split", async ({ page }) => {
  await page.goto("/");
  const chars = page.locator("#hero h1 em [data-char]");
  await expect(chars.first()).toBeAttached();
  const styles = await chars.evaluateAll((els) =>
    els.map((el) => {
      const s = getComputedStyle(el);
      return { clip: s.webkitBackgroundClip || s.backgroundClip, image: s.backgroundImage };
    })
  );
  for (const s of styles) {
    expect(s.clip).toBe("text");
    expect(s.image).toContain("linear-gradient");
  }
});

test("project modal animates out before it is removed", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("#projects article").first();
  await card.scrollIntoViewIfNeeded();
  await card.click({ position: { x: 24, y: 24 } });
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // Read the DOM in the same task as the key press, before any exit could finish.
  const stillThere = await page.evaluate(() => {
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return new Promise((resolve) =>
      requestAnimationFrame(() => {
        const el = document.querySelector('[role="dialog"]');
        resolve({ attached: !!el, inert: !!el?.closest("[inert]") });
      })
    );
  });
  // AnimatePresence keeps the exiting element and marks it inert while it animates out.
  expect(stillThere).toEqual({ attached: true, inert: true });
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
});
