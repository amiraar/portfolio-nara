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
