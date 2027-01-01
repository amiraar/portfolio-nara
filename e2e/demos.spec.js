import { test, expect } from "@playwright/test";
import { calmHome, demo, openHome } from "./helpers";

test("one colour breaks and repairs eight sections", async ({ page }) => {
  await calmHome(page);
  const colour = demo(page, "colour");
  await expect(colour).toContainText("One colour. All 8 sections pass.");
  await colour.getByRole("button", { name: "Break it again" }).click();
  await expect(colour).toContainText("One colour. 8 of 8 sections fail.");
  await colour.getByRole("button", { name: "Fix it once" }).click();
  await expect(colour).toContainText("One colour. All 8 sections pass.");
  await colour.getByRole("slider").fill("25");
  await expect(colour).toContainText("One colour. 1 of 8 sections fails.");
});

test("a request moves through its days", async ({ page }) => {
  await calmHome(page);
  const claim = demo(page, "claim");
  const day = claim.getByRole("slider", { name: "Day" });
  await day.fill("2");
  const approve = claim.getByRole("button", { name: "Approve", exact: true });
  await approve.click();
  // No longer possible, but a keyboard user keeps their place.
  await expect(approve).toBeDisabled();
  await expect(approve).toBeFocused();
  await day.fill("16");
  await expect(claim.getByRole("heading")).toHaveText("Day 16: overdue");
  await expect(day).toHaveAttribute("aria-valuetext", "Day 16: overdue");
  await claim.getByRole("button", { name: "Pay first, claim later" }).click();
  await expect(claim.getByRole("heading")).toHaveText("Day 0: submitted");
});

test("the first two demos play once by themselves", async ({ page }) => {
  await openHome(page);
  await demo(page, "colour").getByRole("list").scrollIntoViewIfNeeded();
  await expect(demo(page, "colour")).toContainText("8 of 8 sections fail", { timeout: 5000 });
  await demo(page, "claim").getByRole("slider").scrollIntoViewIfNeeded();
  await expect(demo(page, "claim").getByRole("heading")).toHaveText("Day 6: submitted", { timeout: 5000 });
});

test("a visitor's choice stops a demo from playing", async ({ page }) => {
  await openHome(page);
  const claim = demo(page, "claim");
  await claim.getByRole("button", { name: "Pay first, claim later" }).dispatchEvent("click");
  await claim.getByRole("slider").scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await expect(claim.getByRole("heading")).toHaveText("Day 0: submitted");
});

test("a visitor's choice ends a demo that is playing", async ({ page }) => {
  await openHome(page);
  const claim = demo(page, "claim");
  await claim.getByRole("slider").scrollIntoViewIfNeeded();
  await expect(claim.getByRole("heading")).not.toHaveText("Day 0: submitted");
  await claim.getByRole("button", { name: "Start over" }).click();
  await page.waitForTimeout(1000);
  await expect(claim.getByRole("heading")).toHaveText("Day 0: submitted");
});

test("each tile goes to its demo", async ({ page }) => {
  await calmHome(page);
  await page.getByRole("navigation", { name: "Projects with a demo" }).getByRole("link", { name: /Let a receipt run late/ }).click();
  await expect(demo(page, "claim").getByRole("heading")).toBeInViewport();
});

test("the stamp never covers the request's text", async ({ page }) => {
  await calmHome(page);
  const claim = demo(page, "claim");
  for (const width of [320, 640, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const gap = await claim.locator(".slip-stamp").evaluate((stamp) => {
      const range = document.createRange();
      range.selectNodeContents(stamp.previousElementSibling);
      const [text, box] = [range.getBoundingClientRect(), stamp.getBoundingClientRect()];
      return Math.max(box.top - text.bottom, box.left - text.right);
    });
    expect(gap, `${width}px`).toBeGreaterThan(-2);
  }
});

test("saving again loses results before the fix and keeps them after", async ({ page }) => {
  await calmHome(page);
  const run = demo(page, "save");
  const again = run.getByRole("button", { name: "Save again" });
  await expect(run.getByRole("heading").first()).toHaveText("3 of 5 results safe");
  await expect(again).toBeDisabled();
  await run.getByRole("button", { name: "Pay: pass" }).click();
  await again.click();
  await expect(run.getByRole("heading").first()).toHaveText("Saved again. 3 results gone.");
  await run.getByRole("button", { name: "After the fix" }).click();
  await run.getByRole("button", { name: "Pay: pass" }).click();
  await again.click();
  await expect(run.getByRole("heading").first()).toHaveText("4 of 5 results safe");
});

test("a German word comes back later each time", async ({ page }) => {
  await calmHome(page);
  const word = demo(page, "recall");
  await expect(word.getByRole("button", { name: "Good" })).toBeDisabled();
  for (const days of ["1 day", "6 days", "15 days"]) {
    await word.getByRole("button", { name: "Show the answer" }).click();
    await expect(word).toContainText("kunci");
    await expect(word.getByRole("button", { name: "Good" })).toBeFocused();
    await word.getByRole("button", { name: "Good" }).click();
    await expect(word.getByRole("heading")).toHaveText(`Back in ${days}`);
    await expect(word.getByRole("button", { name: "Show the answer" })).toBeFocused();
  }
});
