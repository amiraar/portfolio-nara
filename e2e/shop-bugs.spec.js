import { test, expect as baseExpect } from "@playwright/test";
import { loadAxe, openHome, showSection } from "./helpers";

// The bug hunt shows visitors a Playwright test for each bug. These are those
// tests, run against the real page in both directions: each must fail on the
// shop as shipped, and pass once its own bug is fixed.
// __tests__/shopTests.test.js fails if the text shown differs from the code here.

const checks = {
  async search({ shop, expect }) {
    await expect(shop.getByTestId("search")).toHaveAccessibleName("Search");
  },
  async photo({ shop, expect }) {
    await expect(shop.getByTestId("photo")).toHaveAccessibleName(/notebook/i);
  },
  async soldout({ shop, expect }) {
    await expect(shop.getByTestId("pencil-set").getByRole("button")).toBeDisabled();
  },
  async total({ shop, expect }) {
    await expect(shop.getByTestId("total")).toHaveText("Total Rp 50,000");
  },
  async email({ shop, expect }) {
    await expect(shop.getByRole("textbox")).toHaveAccessibleName("Email");
  },
  async link({ shop, expect }) {
    await expect(shop.getByRole("link", { name: "Delivery information" })).not.toHaveAttribute("href", "#");
  },
  async promo({ page, expect }) {
    const { violations } = await page.evaluate(() => axe.run("[data-testid=promo]", { runOnly: "color-contrast" }));
    expect(violations).toEqual([]);
  },
};

const fixes = {
  search: (shop) => shop.querySelector("[data-testid=search]").setAttribute("aria-label", "Search"),
  photo: (shop) => shop.querySelector("[data-testid=photo]").setAttribute("aria-label", "Green notebook"),
  soldout: (shop) => {
    shop.querySelector("[data-testid=pencil-set] button").disabled = true;
  },
  total: (shop) => {
    shop.querySelector("[data-testid=total]").textContent = "Total Rp 50,000";
  },
  email: (shop) => shop.querySelector("input").setAttribute("aria-label", "Email"),
  link: (shop) => shop.querySelector("[data-spot=link] a").setAttribute("href", "/delivery"),
  promo: (shop) => {
    shop.querySelector("[data-testid=promo]").style.color = "#0B0907";
  },
};

/**
 * The shop without the game around it. The samples are aria-hidden and covered by
 * click targets; left like that, five of the seven tests would fail even on a
 * fixed shop, and so "catch" bugs that aren't there.
 */
async function openShop(page) {
  await openHome(page);
  await showSection(page, "bugs");
  await loadAxe(page);
  const shop = page.getByTestId("sample-shop");
  await shop.evaluate((el) => {
    el.querySelectorAll("[data-sample]").forEach((sample) => sample.removeAttribute("aria-hidden"));
    el.querySelectorAll(".spot").forEach((target) => target.remove());
  });
  return shop;
}

const expect = baseExpect.configure({ timeout: 1000 });

for (const id of Object.keys(checks)) {
  test(`the ${id} test fails with the bug and passes without it`, async ({ page }) => {
    const shop = await openShop(page);
    await expect(checks[id]({ shop, page, expect })).rejects.toThrow(/expect\(/);
    await shop.evaluate(fixes[id]);
    await checks[id]({ shop, page, expect });
  });
}
