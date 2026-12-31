/**
 * lib/shopTests.js — the Playwright test for each bug, as shown to visitors.
 *
 * e2e/shop-bugs.spec.js runs this same code against the page. Change both
 * together: __tests__/shopTests.test.js fails when they differ.
 */

/** @type {Record<string, string>} by bug id (see BUGS in lib/bugHunt.js) */
export const SHOP_TESTS = {
  search: 'await expect(shop.getByTestId("search")).toHaveAccessibleName("Search");',
  photo: 'await expect(shop.getByTestId("photo")).toHaveAccessibleName(/notebook/i);',
  soldout: 'await expect(shop.getByTestId("pencil-set").getByRole("button")).toBeDisabled();',
  total: 'await expect(shop.getByTestId("total")).toHaveText("Total Rp 50,000");',
  email: 'await expect(shop.getByRole("textbox")).toHaveAccessibleName("Email");',
  link: 'await expect(shop.getByRole("link", { name: "Delivery information" })).not.toHaveAttribute("href", "#");',
  promo: `const { violations } = await page.evaluate(() => axe.run("[data-testid=promo]", { runOnly: "color-contrast" }));
expect(violations).toEqual([]);`,
};
