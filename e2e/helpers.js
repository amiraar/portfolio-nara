import fs from "node:fs";
import { expect } from "@playwright/test";

const axeSource = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

/** Opens the home page with a known theme and stubbed dashboard content (empty = code defaults). */
export async function openHome(page, { theme = "dark", content = {} } = {}) {
  await page.route("**/api/portfolio", (route) => route.fulfill({ json: { content } }));
  await page.addInitScript((t) => localStorage.setItem("nara-theme", t), theme);
  // The page asks for its content once React runs. Before that, a click does nothing.
  const live = page.waitForResponse("**/api/portfolio");
  await page.goto("/");
  await live;
}

/** `openHome` with reduced motion, so that no demo plays by itself. */
export async function calmHome(page, options) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openHome(page, options);
}

/** Loads the home page again, and waits until it can be used. Needs `openHome` before it. */
export async function reloadHome(page) {
  const live = page.waitForResponse("**/api/portfolio");
  await page.reload();
  await live;
}

/** Starts or continues the hunt for the escaped bugs, and opens every folder. */
export async function hunt(page) {
  await page.getByRole("button", { name: /^(Find the other|Keep looking|Release them again)/ }).first().click();
  await expect(page.getByRole("button", { name: "Stop looking" })).toBeVisible();
  const folders = page.getByRole("button", { name: "Open all folders" });
  if (await folders.isVisible()) await folders.click();
}

/** The button to report a made-up object, and later what came of it. */
export const report = (page, place) => page.getByTestId(`report-${place}`);

/** Reports the object that has a bug. */
export async function catchBug(page, place) {
  await report(page, place).getByRole("button", { name: "Report a bug" }).click();
  await expect(report(page, place)).toContainText("Caught");
}

/** Something to try, in a project's panel or a role's folder. */
export const demo = (page, id) => page.getByTestId(`demo-${id}`);

/** The button that opens a project's dialog, in its panel or its tile. */
export function projectOpener(card) {
  return card.getByRole("button", { name: /^(Read the case study|See the details): / }).or(card.locator("h4 button"));
}

/** Scrolls a section into view and waits until its entrance has finished. */
export async function showSection(page, id) {
  await page.locator(`#${id}`).evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  await expect
    .poll(
      () =>
        page
          .locator(`#${id} [data-reveal-section], #${id} [data-hero-item]`)
          .evaluateAll((els) => els.length > 0 && els.every((el) => getComputedStyle(el).opacity === "1")),
      // The reveal takes 0.7 s; phone emulation needs longer when another worker is busy.
      { message: `${id} is fully visible`, timeout: 15_000 }
    )
    .toBe(true);
}

/** Visible text below 14px inside `selector`. */
export function smallText(page, selector) {
  return page.locator(selector).first().evaluate((root) => {
    const found = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      const text = walker.currentNode.textContent.trim();
      if (!text || el.closest("script,style,noscript")) continue;
      const box = el.getBoundingClientRect();
      // 1px boxes are text for screen readers only.
      if (!el.checkVisibility({ visibilityProperty: true }) || (box.width <= 1 && box.height <= 1)) continue;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (px < 14) found.push({ text: text.slice(0, 40), px });
    }
    return found;
  });
}

/** Makes `axe` available in the page. The site's CSP blocks addScriptTag; evaluate works. */
export async function loadAxe(page) {
  await page.evaluate(axeSource);
}

/** WCAG 2.1 A/AA problems inside `selector`. The made-up samples are left out: their faults are deliberate. */
export async function axeViolations(page, selector) {
  await loadAxe(page);
  return page.evaluate(
    async ([include, tags]) => {
      const { violations } = await axe.run(
        { include: [include], exclude: [["[data-testid=sample-shop]"], ["[data-testid=colour-samples]"]] },
        { runOnly: tags }
      );
      return violations.map((v) => ({
        id: v.id,
        targets: v.nodes.slice(0, 5).map((n) => `${n.target.join(" ")} ${n.any[0]?.message ?? ""}`.slice(0, 220)),
      }));
    },
    [selector, WCAG_TAGS]
  );
}
