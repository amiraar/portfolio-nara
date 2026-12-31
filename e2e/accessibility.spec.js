import { test, expect } from "@playwright/test";
import { openHome, showSection, smallText, axeViolations } from "./helpers";

const FINISHED = ["experience"];

for (const theme of ["dark", "light"]) {
  for (const id of FINISHED) {
    test(`${id} is readable and accessible (${theme})`, async ({ page }) => {
      await openHome(page, { theme });
      await showSection(page, id);
      expect(await smallText(page, `#${id}`)).toEqual([]);
      expect(await axeViolations(page, `#${id}`)).toEqual([]);
    });
  }
}
