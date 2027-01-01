import { test, expect } from "@playwright/test";
import { openHome, showSection } from "./helpers";

test.describe("approval race", () => {
  const result = (page) => page.getByTestId("race-result");
  const sendBoth = (page) => page.getByRole("button", { name: "Send both at once" });

  test("with the check on, the second decision is refused", async ({ page }) => {
    await openHome(page);
    await showSection(page, "approve");
    await sendBoth(page).click();
    await expect(result(page)).toContainText("Refused.");
    await expect(result(page)).toContainText("0 decisions lost");
    await expect(page.locator("#approve")).toHaveClass(/ground-green/);
    await expect(page.locator("#approve")).toContainText("Now switch the check off and do it again.");
  });

  test("with the check off, a decision is lost and the section turns rust", async ({ page }) => {
    await openHome(page);
    await showSection(page, "approve");
    await page.getByRole("switch", { name: "Stage check is on" }).click();
    await expect(page.getByRole("switch", { name: "Stage check is off" })).not.toBeChecked();
    await sendBoth(page).click();
    await expect(result(page)).toContainText("Lost.");
    await expect(result(page)).toContainText("1 decision lost");
    await expect(page.locator("#approve")).toHaveClass(/ground-rust/);
    await expect(page.locator("#approve")).toContainText("This screen doesn’t know it was replaced.");
  });

  test("a new request drops decisions that are still on their way", async ({ page }) => {
    await openHome(page);
    await showSection(page, "approve");
    await sendBoth(page).click();
    await page.getByRole("button", { name: "New request" }).click();
    await page.waitForTimeout(2000); // the slowest decision takes 1.5 s
    await expect(result(page)).not.toContainText(/Refused|Lost\./);
    await expect(page.locator("#approve")).toContainText("Nothing has reached the server yet.");
  });

  test("nothing below moves when the result word appears", async ({ page }) => {
    await openHome(page);
    await showSection(page, "approve");
    const height = () => page.getByTestId("race-result").evaluate((el) => el.offsetHeight);
    const before = await height();
    await sendBoth(page).click();
    await expect(result(page)).toContainText("Refused.");
    expect(await height()).toBe(before);
  });

  test("works by keyboard, and says so", async ({ page }) => {
    await openHome(page);
    await showSection(page, "approve");
    await expect(page.locator("#approve").getByText("Or use Tab and Enter.")).toBeVisible();
    await sendBoth(page).focus();
    await page.keyboard.press("Enter");
    await expect(result(page)).toContainText("Refused.");
    await expect(sendBoth(page)).toBeFocused();
  });

  test("reduced motion: the result comes at once and nothing slides", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openHome(page);
    await showSection(page, "approve");
    // Timed inside the page, so a slow test machine doesn't count.
    const ms = await page.evaluate(async () => {
      const box = document.querySelector("[data-testid=race-result]");
      const start = performance.now();
      const seen = new Promise((resolve) =>
        new MutationObserver(() => box.textContent.includes("Refused.") && resolve(performance.now() - start)).observe(box, {
          childList: true,
          subtree: true,
          characterData: true,
        })
      );
      [...document.querySelectorAll("#approve button")].find((b) => b.textContent === "Send both at once").click();
      return seen;
    });
    expect(ms).toBeLessThan(600);
  });
});

test.describe("bug hunt", () => {
  const part = (page, id) => page.locator(`[data-spot="${id}"]`);
  const count = (page, who) => page.getByTestId(`count-${who}`);

  test.beforeEach(async ({ page }) => {
    await openHome(page);
    await showSection(page, "bugs");
  });

  test("the scanner finds exactly its five, and says two need a person", async ({ page }) => {
    await expect(count(page, "scanner")).toHaveText("?");
    await page.getByRole("button", { name: "Run the scanner" }).click();
    await expect(count(page, "scanner")).toHaveText("5");
    const marked = await page
      .locator("[data-spot]")
      .evaluateAll((els) => els.filter((el) => /Scanner$/.test(el.textContent)).map((el) => el.dataset.spot));
    expect(marked.sort()).toEqual(["email", "link", "photo", "promo", "search"]);
    await expect(page.locator("#bugs")).toContainText("2 more need a person. Can you see them?");
  });

  test("a click marks a bug, and a fine part says so", async ({ page }) => {
    await expect(page.getByText("Click anything that looks wrong, or use Tab and Enter.")).toBeVisible();
    await page.getByRole("button", { name: /^Cart: 2 notebooks/ }).click();
    await expect(part(page, "total")).toContainText("You");
    await expect(count(page, "you")).toHaveText("1");
    await page.getByRole("button", { name: "Notebook, Rp 25,000", exact: true }).click();
    await expect(part(page, "price")).toContainText("Fine");
    await expect(page.locator("#bugs")).toContainText("That part is fine.");
    await expect(count(page, "you")).toHaveText("1");
  });

  test("a repeated message is announced again", async ({ page }) => {
    const say = page.locator("#bugs [aria-live]").first();
    await page.getByRole("button", { name: "Notebook, Rp 25,000", exact: true }).click();
    await expect(say).toHaveText("That part is fine.");
    // Screen readers speak when the content changes, so the second message must be a new node.
    await say.evaluate((el) => (el.firstChild.isOld = true));
    await page.getByRole("button", { name: "Notebook, Rp 25,000", exact: true }).click();
    await expect.poll(() => say.evaluate((el) => Boolean(el.firstChild.isOld))).toBe(false);
    await expect(say).toHaveText("That part is fine.");
  });

  test("works by keyboard", async ({ page }) => {
    await page.getByRole("button", { name: "Email field that only shows the hint: Your email" }).focus();
    await page.keyboard.press("Enter");
    await expect(part(page, "email")).toContainText("You");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Link: Delivery information" })).toBeFocused();
  });

  test("Start over during a scan drops its result", async ({ page }) => {
    await page.getByRole("button", { name: "Run the scanner" }).click();
    await page.locator("#bugs").getByRole("button", { name: "Start over" }).click();
    await page.waitForTimeout(2000); // the scan takes 1.5 s
    await expect(count(page, "scanner")).toHaveText("?");
    await expect(page.locator("#bugs li")).toHaveCount(0);
  });

  test("Show what's left reveals the two a scanner can't see", async ({ page }) => {
    const reveal = page.getByRole("button", { name: "Show what’s left" });
    await expect(reveal).toHaveCount(0);
    await page.getByRole("button", { name: "Run the scanner" }).click();
    await reveal.click();
    await expect(part(page, "soldout")).toContainText("Missed");
    await expect(part(page, "total")).toContainText("Missed");
    await expect(page.locator("#bugs li")).toHaveCount(7);
    await expect(reveal).toHaveCount(0);
  });

  test("shows the Playwright test for the bug just found", async ({ page }) => {
    const blocks = page.locator("#bugs li details");
    await page.getByRole("button", { name: /^Cart: 2 notebooks/ }).click();
    await expect(blocks).toHaveCount(1);
    await expect(blocks.first()).toHaveAttribute("open", "");
    await expect(blocks.first()).toContainText("The Playwright test that catches it");
    await expect(blocks.first().locator("pre")).toContainText('toHaveText("Total Rp 50,000")');

    // The scanner's bugs stay closed until the visitor opens them.
    await page.getByRole("button", { name: "Run the scanner" }).click();
    await expect(blocks).toHaveCount(6);
    await expect(page.locator("#bugs li details[open]")).toHaveCount(0);
    const search = page.locator("#bugs li").filter({ hasText: "The search button has no name" });
    await search.locator("summary").click();
    await expect(search.locator("pre")).toBeVisible();
  });
});

test.describe("starting from the hero", () => {
  const start = (page) => page.getByRole("link", { name: "Break something" });

  test("Break something plays a round and shows the result", async ({ page }) => {
    await openHome(page);
    await start(page).click();
    await expect(page.getByTestId("race-result").getByText("Refused.")).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Send both at once" })).toBeFocused();
    await expect(page.getByRole("button", { name: "Send both at once" })).toBeInViewport({ ratio: 1 });
    // "In the viewport" ignores the fixed bar on top of it. 6px is room for the focus ring.
    const gap = () =>
      page.evaluate(
        () =>
          document.activeElement.getBoundingClientRect().top - document.querySelector("nav").getBoundingClientRect().bottom
      );
    expect(await gap()).toBeGreaterThanOrEqual(6);
  });

  test("pressing it again gives one fresh result", async ({ page }) => {
    await openHome(page);
    await start(page).click();
    await start(page).click();
    await expect(page.getByTestId("race-result")).toContainText("Refused.");
    await expect(page.locator("#approve [aria-live] p").filter({ hasText: "got there first" })).toHaveCount(1);
  });

  test("keeps the switch as the visitor left it", async ({ page }) => {
    await openHome(page);
    await showSection(page, "approve");
    await page.getByRole("switch").click();
    await start(page).click();
    await expect(page.getByTestId("race-result")).toContainText("Lost.");
  });

  test("shows the dated test results with their source", async ({ page }) => {
    await openHome(page);
    const hero = page.locator("#hero");
    for (const text of ["234 passed, 1 skipped", "227 passed, 1 skipped", "0 vulnerabilities", "No leaks found", "1 Jan 2027"]) {
      await expect(hero).toContainText(text);
    }
    await expect(hero.getByRole("link", { name: "See the run on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/amiraar/portfolio-nara/actions/runs/53079863849"
    );
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("Break something is a plain link to the toy", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Break something" })).toHaveAttribute("href", "#approve");
  });
});
