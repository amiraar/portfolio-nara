/**
 * lib/escapedTests.js — the Playwright test for each escaped bug, as shown to visitors.
 *
 * e2e/escaped-bugs.spec.js runs this same code against the page. Change both
 * together: __tests__/shopTests.test.js fails when they differ.
 */

/** @type {Record<string, string>} by bug id (see ESCAPED in lib/escapedBugs.js) */
export const ESCAPED_TESTS = {
  limit: `const slip = page.getByRole("button", { name: /Projector rental/ });
await slip.click();
await expect(slip).toContainText("Approved");`,
  reminder: `await claim.getByRole("button", { name: "Approve" }).click();
await claim.getByRole("slider", { name: "Day" }).fill("7");
await expect(claim.getByRole("list")).not.toContainText("Reminder to the approver");`,
  filter: 'await expect(staff.locator("label").filter({ hasNotText: "Laravel" })).toHaveCount(0);',
  mean: `const mean = await scores.getByText(/^Mean \\d/).innerText();
expect(Number(mean.replace("Mean ", ""))).toBeLessThanOrEqual(100);`,
  date: `const day = await parcel.getByTestId("delivery-day").innerText();
expect(new Date(\`\${day} 12:00 UTC\`).getUTCDate()).toBe(parseInt(day));`,
};
