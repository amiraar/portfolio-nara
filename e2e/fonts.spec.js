import { test, expect } from "@playwright/test";

const GOOGLE_FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

test.beforeEach(async ({ page }) => {
  // No database in e2e: an empty response makes every section use the code defaults.
  await page.route("**/api/portfolio", (route) => route.fulfill({ json: { content: {} } }));
});

test("fonts are served from this site, not Google", async ({ page }) => {
  const googleRequests = [];
  page.on("request", (req) => {
    if (GOOGLE_FONT_HOSTS.includes(new URL(req.url()).hostname)) googleRequests.push(req.url());
  });

  for (const path of ["/", "/privacy"]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
  }

  expect(googleRequests).toEqual([]);
});

test("display, sans and mono fonts load and apply", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  const expected = { ".font-display": "Archivo", body: "Archivo", ".font-mono": "JetBrains Mono" };
  for (const [selector, family] of Object.entries(expected)) {
    // The first family in the computed stack is the web font; the rest are fallbacks.
    // Checking the name too catches a missing CSS variable, which would silently
    // fall back to the inherited body font.
    await expect
      .poll(
        () =>
          page.evaluate((sel) => {
            const unquote = (s) => s.trim().replace(/^["']|["']$/g, "");
            const first = unquote(getComputedStyle(document.querySelector(sel)).fontFamily.split(",")[0]);
            const loaded = [...document.fonts].some((face) => unquote(face.family) === first && face.status === "loaded");
            return { family: first, loaded };
          }, selector),
        { message: `${selector} uses ${family}, and it is loaded` }
      )
      .toEqual({ family, loaded: true });
  }
});

test("the narrow width of Archivo is really loaded", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const [narrow, normal] = await page.evaluate(() =>
    ["62%", "100%"].map((stretch) => {
      const el = document.createElement("span");
      el.textContent = "Mohammad Amirul";
      el.style.cssText = `position:absolute;font:800 100px var(--font-archivo);font-stretch:${stretch}`;
      document.body.append(el);
      return el.getBoundingClientRect().width;
    })
  );
  expect(narrow).toBeLessThan(normal * 0.85);
});

test("privacy policy does not list Google Fonts in either language", async ({ page }) => {
  for (const path of ["/privacy", "/privacy?lang=id"]) {
    await page.goto(path);
    await expect(page.locator("article")).not.toContainText("Google Fonts");
  }
});
