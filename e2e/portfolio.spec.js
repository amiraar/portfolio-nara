import { test, expect } from "@playwright/test";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults";
import { PROJECT_DEMOS } from "../lib/projectDemos";
import { openHome, projectOpener } from "./helpers";

const SECTIONS = ["hero", "approve", "bugs", "projects", "experience", "about", "skills", "education", "certificates", "contact"];
const NAV_LABELS = ["Play", "Projects", "Experience", "About", "Skills", "Education", "Certificates"];

test.beforeEach(async ({ page }) => {
  // No database in e2e: an empty response makes every section use the code defaults.
  await page.route("**/api/portfolio", (route) => route.fulfill({ json: { content: {} } }));
});

async function hasHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
}

test("home renders every section in order, without errors", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/");
  expect(await page.locator("main > section").evaluateAll((els) => els.map((el) => el.id))).toEqual(SECTIONS);
  await expect(page.locator("h1")).toBeVisible();
  expect(errors).toEqual([]);
});

// Pale grounds with a heading from the same family. Only the hero and Contact are strong.
const GROUNDS = {
  hero: "rgb(255, 122, 82)", approve: "rgb(205, 239, 221)", bugs: "rgb(255, 235, 176)", projects: "rgb(244, 236, 221)",
  experience: "rgb(221, 211, 255)", about: "rgb(244, 236, 221)", skills: "rgb(11, 9, 7)", education: "rgb(244, 236, 221)",
  certificates: "rgb(255, 217, 236)", contact: "rgb(255, 122, 82)",
};
const TITLES = {
  approve: "rgb(11, 92, 61)", bugs: "rgb(122, 75, 0)", projects: "rgb(163, 46, 22)", experience: "rgb(74, 34, 217)",
  about: "rgb(163, 46, 22)", education: "rgb(163, 46, 22)", certificates: "rgb(156, 31, 99)", contact: "rgb(11, 9, 7)",
};
for (const theme of ["dark", "light"]) {
  test(`every section stands on its colour (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("nara-theme", t), theme);
    await page.goto("/");
    const expected = { ...GROUNDS, ...(theme === "light" ? { skills: "rgb(255, 253, 248)" } : {}) };
    for (const [id, colour] of Object.entries(expected)) {
      await expect(page.locator(`#${id}`), id).toHaveCSS("background-color", colour);
    }
    for (const [id, colour] of Object.entries(TITLES)) {
      await expect(page.locator(`#${id} h2`).first(), `${id} heading`).toHaveCSS("color", colour);
    }
    await expect(page.locator("footer")).toHaveCSS("background-color", "rgb(255, 122, 82)");
  });
}

test("the headings say what each section shows", async ({ page }) => {
  await page.goto("/");
  for (const [id, title] of [
    ["projects", "The real work. Go on, touch it."],
    ["experience", "Five roles so far"],
    ["about", "Who checks the slips"],
    ["skills", "Pick a tool. See where I used it."],
    ["education", "Informatics, GPA 3.82"],
    ["certificates", "Every certificate. Read the small print."],
  ]) {
    await expect(page.locator(`#${id} h2`)).toHaveText(title);
  }
});

test("the three loud headings fit the screen", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 390, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const id of ["projects", "experience", "certificates"]) {
      const right = await page.locator(`#${id} h2`).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().right;
      });
      expect(right, `${id} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
  await expect(page.locator("#projects h2")).toHaveCSS("font-size", "264px");
});

test("the graduation cutout does not cover the Education heading", async ({ page }) => {
  await page.goto("/");
  for (const width of [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const overlap = await page.locator("#education").evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector("h2"));
      const img = el.querySelector("img").getBoundingClientRect();
      return [...range.getClientRects()].some(
        (r) => r.right > img.left && r.left < img.right && r.bottom > img.top && r.top < img.bottom
      );
    });
    expect(overlap, `${width}px`).toBe(false);
  }
});

test("no horizontal scroll from 320px to 1440px", async ({ page }) => {
  await page.goto("/");
  for (const width of [320, 360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await hasHorizontalScroll(page), `${width}px`).toBe(false);
  }
});

test("the portrait stands on the lower edge of the hero", async ({ page }) => {
  await page.goto("/");
  const name = { name: "Mohammad Amirul Kurniawan Putranto at graduation", exact: true };
  const portrait = page.locator("#hero").getByRole("img", name);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await portrait.scrollIntoViewIfNeeded();
    await expect.poll(() => portrait.evaluate((el) => el.complete && el.naturalWidth > 0)).toBe(true);
    await expect
      .poll(() =>
        portrait.evaluate((el) =>
          Math.abs(
            el.getBoundingClientRect().bottom - el.closest("[data-testid=hero-stage]").getBoundingClientRect().bottom
          )
        )
      )
      .toBeLessThan(2);
  }
  await expect(page.locator("#about").getByRole("img", name)).toHaveCount(0);
});

test("a very long name does not cause horizontal scroll at 320px", async ({ page }) => {
  await page.route("**/api/portfolio", (route) =>
    route.fulfill({ json: { content: { hero: { name: "Wolfeschlegelsteinha Bo", tagline: "t" } } } })
  );
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  await expect(page.locator("h1")).toContainText("Bo");
  await expect(page.locator("#hero p").first()).toHaveText("t");
  // The page clips sideways overflow, so measure the name itself.
  const right = await page.locator("h1").evaluate((h1) =>
    Math.max(...[...h1.querySelectorAll("[data-char]")].map((c) => c.getBoundingClientRect().right))
  );
  expect(right).toBeGreaterThan(0);
  expect(right).toBeLessThanOrEqual(320);
  expect(await hasHorizontalScroll(page)).toBe(false);
});

test("nav jumps to a section", async ({ page, isMobile }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation").first();
  if (isMobile) {
    const toggle = nav.getByRole("button", { name: "Toggle menu" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const menu = page.locator("#mobile-menu");
    for (const label of NAV_LABELS) {
      await expect(menu.getByRole("button", { name: label, exact: true })).toBeVisible();
    }
    await menu.getByRole("button", { name: "Projects" }).click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  } else {
    await nav.getByRole("button", { name: "Projects", exact: true }).click();
  }
  await expect(page.locator("#projects h2")).toBeInViewport();
});

test("Play goes to the approval race", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Toggle menu" }).click();
  await page.getByRole("navigation").getByRole("button", { name: "Play", exact: true }).filter({ visible: true }).click();
  await expect(page.locator("#approve h2")).toBeInViewport();
});

test("the menu button is used below 1024px, the links from there up", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Toggle menu" });
  const visibleLinks = (label) =>
    page.getByRole("navigation").getByRole("button", { name: label, exact: true }).filter({ visible: true });

  await page.setViewportSize({ width: 1023, height: 800 });
  await expect(toggle).toBeVisible();
  expect(await hasHorizontalScroll(page)).toBe(false);

  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(toggle).toBeHidden();
  for (const label of NAV_LABELS) await expect(visibleLinks(label)).toBeInViewport({ ratio: 1 });
  expect(await hasHorizontalScroll(page)).toBe(false);
});

test("everything in the navigation bar is at least 44px high", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) {
    await page.getByRole("button", { name: "Toggle menu" }).click();
    await expect(page.locator("#mobile-menu")).toHaveCSS("opacity", "1");
  }
  const heights = await page
    .getByRole("navigation")
    .getByRole("button")
    .filter({ visible: true })
    .evaluateAll((els) => els.map((el) => [el.getAttribute("aria-label") ?? el.textContent, el.offsetHeight]));
  expect(heights.length).toBeGreaterThan(2);
  expect(heights.filter(([, height]) => height < 44)).toEqual([]);
});

test("Skip to content is the first Tab stop and moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("every project card opens its details, and every screenshot loads", async ({ page }) => {
  test.setTimeout(120_000); // opens every project in turn
  await page.goto("/");
  const cards = page.locator("#projects article");
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const name = (await card.locator("h3, h4").first().textContent()).trim();
    await card.scrollIntoViewIfNeeded();
    // A whole tile opens its project; a panel, which holds a demo, has a button for it.
    if (await card.getAttribute("id")) await projectOpener(card).click();
    else await card.click({ position: { x: 24, y: 24 } });

    const dialog = page.getByRole("dialog");
    await expect(dialog, name).toBeVisible();
    await expect(dialog).toContainText(name);
    const images = dialog.locator("img");
    for (let j = 0; j < (await images.count()); j++) {
      const img = images.nth(j);
      await img.scrollIntoViewIfNeeded();
      await expect
        .poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0), { message: `${name}: ${await img.getAttribute("src")}` })
        .toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  }
});

test("a project card opens with the keyboard", async ({ page }) => {
  await page.goto("/");
  const opener = projectOpener(page.locator("#projects article").first());
  await opener.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  // Tab stays inside the dialog; the page behind it can't take focus.
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => !!document.activeElement.closest("main article"))).toBe(false);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
});

test("four projects get a panel, the rest a tile, also when none is featured", async ({ page }) => {
  const projects = PORTFOLIO_DEFAULTS.projects.map((p) => ({ ...p, highlight: false }));
  for (const content of [{}, { projects }]) {
    await openHome(page, { content });
    const panels = page.locator("#projects article[id^=panel-]");
    await expect(panels).toHaveCount(4);
    await expect(page.locator("#projects article")).toHaveCount(16);
    for (const name of Object.keys(PROJECT_DEMOS)) await expect(panels.filter({ hasText: name })).toHaveCount(1);
    await expect(page.locator("#projects")).toContainText("Twelve more, in plain sight");
    await expect(panels.filter({ hasText: "Deutsch Lernen" })).not.toContainText("Personal Project · Personal project");
  }
  // Buttons reset font-stretch, so the narrow heading face has to be inherited on purpose.
  await expect(page.getByTestId("project-grid").locator("h4 button").first()).toHaveCSS("font-stretch", "64%");
});

test("the filters show matching projects and say how many", async ({ page }) => {
  await openHome(page);
  const grid = page.getByTestId("project-grid");
  await page.getByRole("button", { name: "At work", exact: true }).click();
  await expect(grid.getByRole("article")).toHaveCount(7);
  await expect(page.locator("#projects")).toContainText("Showing 7 of 12. Open one for the whole story.");
});

test("a fact that the dashboard text no longer backs is not shown", async ({ page }) => {
  await openHome(page, { content: { projects: [{ name: "QA Automation Suite", description: "Has found 9 confirmed bugs, each re-checked by hand." }] } });
  const panel = page.locator("#panel-0");
  await expect(panel).toContainText("each re-checked by hand");
  await expect(panel).not.toContainText("13 files");
});

test("a panel's heading never runs under its demo", async ({ page }) => {
  await openHome(page);
  await expect(page.locator("#projects [data-panel-side]")).toHaveCount(4);
  for (const width of [1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const clash = await page.locator("#projects article[id^=panel-]").evaluateAll((els) => els.filter((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.querySelector("h3"));
      const text = range.getBoundingClientRect();
      const side = el.querySelector("[data-panel-side]").getBoundingClientRect();
      return text.right > side.left && text.bottom > side.top;
    }).length);
    expect(clash, `${width}px`).toBe(0);
  }
});

test("a case study without text counts as none", async ({ page }) => {
  const empty = { problem: "", approach: [], result: "" };
  const projects = [
    { name: "Emptied", description: "The description.", caseStudy: empty },
    { name: "Result only", description: "", caseStudy: { ...empty, result: "It works." } },
    { name: "Nulls", type: null, company: null, description: null, tags: null, screenshots: null, caseStudy: null },
  ];
  await page.route("**/api/portfolio", (route) => route.fulfill({ json: { content: { projects } } }));
  await page.goto("/");
  const cards = page.locator("#projects article");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0)).toContainText("See the details");
  await expect(cards.nth(1)).toContainText("Read the case study");

  const dialog = page.getByRole("dialog");
  await projectOpener(cards.nth(0)).click();
  await expect(dialog).toContainText("The description.");
  await expect(dialog).not.toContainText("Approach");
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();

  await projectOpener(cards.nth(1)).click();
  await expect(dialog).toContainText("It works.");
  await expect(dialog).not.toContainText("Approach");
});

test("company work without a link says it is proprietary", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("#projects article");
  await expect(cards.filter({ hasText: "QA Automation Suite" })).toContainText("Proprietary");
  await expect(cards.filter({ hasText: "Deutsch Lernen" })).not.toContainText("Proprietary");
  // Projects further down say it in their details.
  await projectOpener(cards.filter({ hasText: "QA Automation Suite" })).click();
  await expect(page.getByRole("dialog", { name: /QA Automation Suite/ })).toContainText("Proprietary");
});

test("a close request without a key, such as Android Back, closes the case study", async ({ page }) => {
  await page.goto("/");
  await projectOpener(page.locator("#projects article").first()).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el) => el.requestClose());
  await expect(dialog).toBeHidden();
});

test("closing a viewer with × returns the focus to what opened it", async ({ page }) => {
  await page.goto("/");
  for (const [opener, close] of [
    [page.locator("#education").getByRole("button", { name: /^View photo:/ }).first(), "Close photo"],
    [page.locator("#certificates").getByRole("button", { name: /^Open full size:/ }).first(), "Close certificate"],
  ]) {
    await opener.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: close }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(opener).toBeFocused();
  }
});

test("the current link follows when scrolling back up", async ({ page, isMobile }) => {
  test.skip(isMobile, "the links are in the closed menu");
  await page.goto("/");
  const current = page.locator('nav [aria-current="true"]:visible');
  const edgeAt = (share) =>
    page.locator("#experience").evaluate(
      (el, s) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * s, behavior: "instant" }),
      share
    );
  await edgeAt(0.42); // the edge between Projects and Experience, inside the watched band
  await expect(current).toHaveText("Experience");
  await edgeAt(0.8); // back up: only Projects is left
  await expect(current).toHaveText("Projects");
});

test("a skill shows the projects that used it", async ({ page }) => {
  await page.goto("/");
  const skills = page.locator("#skills");
  const used = skills.locator("[data-testid=project-slips] [data-used]");
  const playwright = skills.getByRole("button", { name: "Playwright", exact: true });
  await expect(used).toHaveCount(0);
  await playwright.click();
  await expect(playwright).toHaveAttribute("aria-pressed", "true");
  await expect(used).toHaveCount(3);
  await expect(skills.getByText(/^Playwright: .*QA Automation Suite/)).toBeInViewport();

  await skills.getByRole("button", { name: "Figma", exact: true }).click();
  await expect(playwright).toHaveAttribute("aria-pressed", "false");
  await expect(used).toHaveCount(4);
  await skills.getByRole("button", { name: "Figma", exact: true }).click();
  await expect(used).toHaveCount(0);
});

test("a skill without a project is plain text", async ({ page }) => {
  await page.goto("/");
  const skills = page.locator("#skills");
  await expect(skills).toContainText("Leadership");
  await expect(skills.getByRole("button", { name: "Leadership" })).toHaveCount(0);
  await expect(skills).toContainText("The ones in plain text are not listed on a project here.");
});

test("long words are not cut off", async ({ page }) => {
  const long = "Internationalizationspecialist";
  await page.route("**/api/portfolio", (route) =>
    route.fulfill({
      json: {
        content: {
          about: { heading: long, paragraphs: ["Long text. ".repeat(200)], info: [] },
          projects: [{ name: long, highlight: true }, { name: `${long}s` }],
          education: { contactHeading: `${long} wanted`, university: long },
        },
      },
    })
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator("#contact h2")).toContainText("wanted");
  await page.setViewportSize({ width: 320, height: 700 });
  const cut = await page.locator("main h2, main h3, main h4").evaluateAll((els) =>
    els
      .map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return [el.textContent, Math.round(range.getBoundingClientRect().right)];
      })
      .filter(([, right]) => right > 320)
  );
  expect(cut).toEqual([]);
});

test("a project with only a name and a description still works", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.route("**/api/portfolio", (route) =>
    route.fulfill({ json: { content: { projects: [{ name: "Only One", description: "Short text." }] } } })
  );
  await page.goto("/");
  const section = page.locator("#projects");
  await expect(section.locator("article")).toHaveCount(1);
  await expect(section).toContainText("Short text.");
  await expect(section).not.toContainText("Result");
  await section.getByRole("button", { name: "Only One" }).click();
  await expect(page.getByRole("dialog")).toContainText("Short text.");
  expect(errors).toEqual([]);
});

test("graduation photo viewer steps through photos", async ({ page }) => {
  await openHome(page);
  await page.locator("#education").getByRole("button", { name: /^View photo:/ }).first().click();
  const viewer = page.locator("dialog[open]");
  await expect(viewer).toContainText("1 / 3");
  await page.keyboard.press("ArrowRight");
  await expect(viewer).toContainText("2 / 3");
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("certificate viewer opens and closes", async ({ page }) => {
  await openHome(page);
  await page.getByRole("button", { name: /^Open full size:/ }).first().click();
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("theme choice survives a reload", async ({ page }) => {
  // Start from a known theme on the first load only, so the reload keeps the choice.
  await page.addInitScript(() => {
    if (!localStorage.getItem("nara-theme")) localStorage.setItem("nara-theme", "dark");
  });
  await page.goto("/");
  const html = page.locator("html");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(html).toHaveClass(/light/);
  await page.reload();
  await expect(html).toHaveClass(/light/);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(html).toHaveClass(/dark/);
});

test("a saved light theme never flashes dark while loading", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("nara-theme", "light");
    window.__themeClasses = [];
    // <html> does not exist yet when init scripts run, so watch the whole document.
    new MutationObserver((mutations) => {
      for (const m of mutations) if (m.target === document.documentElement) window.__themeClasses.push(m.target.className);
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["class"] });
  });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
  const classes = await page.evaluate(() => window.__themeClasses);
  expect(classes.filter((c) => /\bdark\b/.test(c))).toEqual([]);
});

test("Contact offers email, LinkedIn, and a chat with Kaia", async ({ page }) => {
  await page.goto("/");
  const contact = page.locator("#contact");
  await expect(contact).toContainText("Open to opportunities");
  await expect(contact.locator('a[href^="mailto:"]')).toBeVisible();
  await expect(contact.locator('a[href*="linkedin.com"]')).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Response time");
  // The floating button exists only once the page is interactive; before that a click does nothing.
  await expect(page.getByTestId("chat-bubble")).toBeVisible({ timeout: 10_000 });
  await contact.getByRole("button", { name: "Chat with Kaia" }).click();
  await expect(page.getByPlaceholder("Your name")).toBeVisible();
});

test("the footer leaves out a social link that has no address", async ({ page }) => {
  await page.route("**/api/portfolio", (route) =>
    route.fulfill({ json: { content: { education: { email: "me@example.com", contactHeading: "Hello there" } } } })
  );
  await page.goto("/");
  await expect(page.locator("#contact h2")).toHaveText("Hello there");
  const links = page.locator("footer a");
  await expect(links).toHaveText(["Privacy policy", "Email"]);
  await expect(page.locator('#contact a[target="_blank"]')).toHaveCount(0);
});

test("chat form needs consent and shows server errors", async ({ page }) => {
  await page.route("**/api/visitor", (route) => route.fulfill({ status: 500, json: { error: "Service unavailable" } }));
  await page.goto("/");
  await page.getByRole("button", { name: "Open chat" }).click();

  const submit = page.locator("form button[type=submit]");
  // Real labels: a placeholder disappears once you type.
  await expect(page.locator("form").getByText("Name", { exact: true })).toBeVisible();
  await expect(page.locator("form").getByLabel("Email", { exact: true })).toBeVisible();
  await page.getByPlaceholder("Your name").fill("E2E Visitor");
  await page.locator("form").getByPlaceholder("Your email").fill("visitor@example.com");
  await expect(submit).toBeDisabled();
  await page.getByRole("checkbox").check();
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByText("Service unavailable")).toBeVisible();
});

test("the projects for a skill are on screen after choosing it at the bottom of a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/", { waitUntil: "networkidle" });
  const skill = page.locator("#skills dl button").first();
  await skill.evaluate((el) => window.scrollBy({ top: el.getBoundingClientRect().bottom - innerHeight + 10, behavior: "instant" }));
  await skill.dispatchEvent("click");
  await expect(page.locator("#skills dd p").first()).toBeInViewport({ ratio: 1 });
});

test("a tile's picture never pushes its text out of sight", async ({ page }) => {
  await openHome(page);
  const tile = page.getByTestId("project-grid").getByRole("article").filter({ has: page.locator("img") }).first();
  await tile.locator("img").scrollIntoViewIfNeeded();
  expect(await tile.evaluate((el) => ((el.scrollLeft = 50), el.scrollLeft))).toBe(0);
});

for (const theme of ["dark", "light"]) {
  test(`each navigation link carries the full colour of its section (${theme})`, async ({ page, isMobile }) => {
    await openHome(page, { theme });
    if (isMobile) await page.getByRole("button", { name: "Toggle menu" }).click();
    const nav = page.getByRole("navigation", { name: "Main" });
    const colours = {
      Play: "rgb(0, 184, 113)", Experience: "rgb(91, 46, 255)", About: GROUNDS.about, Education: GROUNDS.education,
      Certificates: "rgb(255, 138, 196)", Skills: theme === "light" ? "rgb(255, 253, 248)" : GROUNDS.skills,
    };
    for (const [label, colour] of Object.entries(colours)) {
      const link = nav.getByRole("button", { name: label, exact: true }).filter({ visible: true });
      await expect(link.locator("[data-swatch]"), label).toHaveCSS("background-color", colour);
    }
    await expect(nav.getByRole("button", { name: "Projects", exact: true }).filter({ visible: true }).locator("[data-swatch]")).toHaveCSS(
      "background-image",
      /linear-gradient/
    );
  });
}

for (const reducedMotion of ["reduce", "no-preference"]) {
  test(`a navigation link lands on its section's top (motion: ${reducedMotion})`, async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion });
    await page.addInitScript(() => { window.requestIdleCallback = () => 0; }); // never idle: the click has to lay out the page
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const [label, id] of [["Experience", "experience"], ["Certificates", "certificates"], ["Projects", "projects"]]) {
      await openHome(page);
      if (isMobile) await page.getByRole("button", { name: "Toggle menu" }).click();
      await nav.getByRole("button", { name: label, exact: true }).filter({ visible: true }).click();
      const offset = () => page.locator(`#${id}`).evaluate((el) => Math.abs(Math.round(el.getBoundingClientRect().top) - 60));
      await expect.poll(offset, { message: label, timeout: 15_000 }).toBeLessThanOrEqual(2);
      await page.waitForTimeout(500);
      expect(await offset(), `${label}, at rest`).toBeLessThanOrEqual(2);
    }
  });
}

test("a link with a section's name lands on it", async ({ page }) => {
  await page.route("**/api/portfolio", (route) => route.fulfill({ json: { content: {} } }));
  // A font that arrives during the browser's jump changes every height; that is not tested here.
  await page.route("**/*.woff2", (route) => route.abort());
  await page.goto("/#certificates");
  const top = () => page.locator("#certificates").evaluate((el) => Math.abs(Math.round(el.getBoundingClientRect().top) - 60));
  await expect(page.locator("#contact")).toHaveAttribute("data-laid-out", "");
  await expect.poll(top).toBeLessThanOrEqual(2);
});

test("the first click after scrolling down isn't lost", async ({ page }) => {
  await page.addInitScript(() => { window.requestIdleCallback = () => 0; }); // never idle
  await openHome(page);
  const button = page.locator("#skills").getByRole("button", { name: "Playwright", exact: true });
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
});

test("the page stays where someone has scrolled to before it was laid out", async ({ page }) => {
  for (const id of ["experience", "skills", "certificates"]) {
    await openHome(page);
    const section = page.locator(`#${id}`);
    await section.evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
    await expect(page.locator("#contact")).toHaveAttribute("data-laid-out", "");
    await page.waitForTimeout(500);
    expect(await section.evaluate((el) => Math.abs(Math.round(el.getBoundingClientRect().top) - 60)), id).toBeLessThanOrEqual(2);
  }
});

test("corners are soft: sections, cards, and buttons", async ({ page }) => {
  await openHome(page);
  const radius = (selector) =>
    page.locator(selector).first().evaluate((el) => {
      const { borderTopLeftRadius } = getComputedStyle(el);
      return Math.min(parseFloat(borderTopLeftRadius), el.getBoundingClientRect().height / 2);
    });
  for (const id of ["approve", "bugs", "projects", "skills", "education", "certificates", "contact"]) {
    expect(await radius(`#${id}`), id).toBeGreaterThanOrEqual(48);
    expect(await radius(`#${id}`), id).toBeLessThanOrEqual(80);
  }
  for (const card of [".demo-box", ".tile", ".question", ".demo-tiles li", ".folder-sheet"]) {
    expect(await radius(card), card).toBeGreaterThanOrEqual(16);
    expect(await radius(card), card).toBeLessThanOrEqual(20);
  }
  for (const button of [".push", "#hero .btn"]) {
    const { height } = await page.locator(button).first().boundingBox();
    expect(await radius(button), button).toBeCloseTo(height / 2, 0);
  }
});

test("only the slips and stamps keep hard shadows", async ({ page }) => {
  await openHome(page);
  const hard = await page.locator("#main *").evaluateAll((els) =>
    els
      .filter((el) => /\b[1-9]\d*px [1-9]\d*px 0px 0px/.test(getComputedStyle(el).boxShadow))
      .filter((el) => !el.closest("[data-slip], .desk-sheet, [data-testid=demo-claim] .ground-cream"))
      .map((el) => el.className)
  );
  expect(hard).toEqual([]);
});
