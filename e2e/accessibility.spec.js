import { test, expect } from "@playwright/test";
import { openHome, showSection, smallText, axeViolations } from "./helpers";

const FINISHED = ["approve", "experience"];

for (const theme of ["dark", "light"]) {
  for (const id of FINISHED) {
    test(`${id} is readable and accessible (${theme})`, async ({ page }) => {
      await openHome(page, { theme });
      await showSection(page, id);
      expect(await smallText(page, `#${id}`)).toEqual([]);
      expect(await axeViolations(page, `#${id}`)).toEqual([]);
    });
  }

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
}
