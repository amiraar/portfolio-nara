import { test, expect } from "@playwright/test";
import { openHome, showSection, smallText, axeViolations } from "./helpers";

const FINISHED = ["hero", "approve", "bugs", "projects", "experience", "about", "skills", "education", "certificates", "contact"];

for (const theme of ["dark", "light"]) {
  for (const id of FINISHED) {
    test(`${id} is readable and accessible (${theme})`, async ({ page }) => {
      await openHome(page, { theme });
      await showSection(page, id);
      expect(await smallText(page, `#${id}`)).toEqual([]);
      expect(await axeViolations(page, `#${id}`)).toEqual([]);
    });
  }

  test(`the navigation is readable and accessible (${theme})`, async ({ page, isMobile }) => {
    await openHome(page, { theme });
    if (isMobile) {
      await page.getByRole("button", { name: "Toggle menu" }).click();
      await expect(page.locator("#mobile-menu")).toHaveCSS("opacity", "1");
    }
    expect(await smallText(page, "nav")).toEqual([]);
    expect(await axeViolations(page, "nav")).toEqual([]);
  });

  test(`the approval race stays readable after a lost decision (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await showSection(page, "approve");
    await page.getByRole("switch", { name: "Stage check is on" }).click();
    await page.getByRole("button", { name: "Send both at once" }).click();
    await expect(page.getByTestId("race-result")).toContainText("Lost.");
    await page.waitForTimeout(400); // the ground colour changes over 0.3 s
    expect(await smallText(page, "#approve")).toEqual([]);
    expect(await axeViolations(page, "#approve")).toEqual([]);
  });

  test(`the footer is readable and accessible (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await page.locator("footer").scrollIntoViewIfNeeded();
    expect(await smallText(page, "footer")).toEqual([]);
    expect(await axeViolations(page, "footer")).toEqual([]);
  });

  test(`the case study is readable and accessible (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await showSection(page, "projects");
    await page.locator("#projects").getByRole("button", { name: "Deutsch Lernen" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.waitForTimeout(400); // the dialog fades in over 0.25 s
    expect(await smallText(page, "[role=dialog]")).toEqual([]);
    expect(await axeViolations(page, "[role=dialog]")).toEqual([]);
  });

  for (const [viewer, id, label] of [
    ["photo", "education", /^View photo:/],
    ["certificate", "certificates", /^View certificate: Lab Assistant/],
  ]) {
    test(`the ${viewer} viewer is readable and accessible (${theme})`, async ({ page }) => {
      await openHome(page, { theme });
      await showSection(page, id);
      await page.locator(`#${id}`).getByRole("button", { name: label }).first().click();
      await expect(page.locator("dialog[open]")).toBeVisible();
      expect(await smallText(page, "dialog[open]")).toEqual([]);
      expect(await axeViolations(page, "dialog[open]")).toEqual([]);
    });
  }

  test(`the bug hunt stays readable with every bug shown (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await showSection(page, "bugs");
    await page.getByRole("button", { name: /^Cart: 2 notebooks/ }).click();
    await page.getByRole("button", { name: "Run the scanner" }).click();
    await page.getByRole("button", { name: "Show what’s left" }).click();
    await page.locator("#bugs details").evaluateAll((els) => els.forEach((el) => (el.open = true)));
    expect(await smallText(page, "#bugs")).toEqual([]);
    expect(await axeViolations(page, "#bugs")).toEqual([]);
  });
}
