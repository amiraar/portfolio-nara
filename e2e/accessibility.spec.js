import { test, expect } from "@playwright/test";
import { axeViolations, calmHome, catchBug, hunt, openHome, showSection, smallText } from "./helpers";

const SECTIONS = ["hero", "approve", "bugs", "projects", "experience", "about", "skills", "education", "certificates", "contact"];
/** Where the hunt for the escaped bugs adds something */
const HUNTED = ["hero", "bugs", "projects", "experience", "contact"];

for (const theme of ["dark", "light"]) {
  for (const id of SECTIONS) {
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

  test(`Experience stays readable with every folder open (${theme})`, async ({ page }) => {
    await calmHome(page, { theme });
    await showSection(page, "experience");
    await page.getByRole("button", { name: "Open all folders" }).click();
    await expect(page.locator("#experience details[open]")).toHaveCount(5);
    expect(await smallText(page, "#experience")).toEqual([]);
    expect(await axeViolations(page, "#experience")).toEqual([]);
  });

  // This also proves what the counter says: an accessibility scan finds none of the five.
  for (const state of ["loose", "caught"]) {
    test(`a hunt with all five ${state} is readable and accessible (${theme})`, async ({ page }) => {
      test.slow(); // scans the whole page
      await calmHome(page, { theme });
      await hunt(page);
      if (state === "caught") {
        for (const place of ["slips", "claim", "staff", "scores", "parcel"]) await catchBug(page, place);
      } else {
        // The other three show their fault at once; these two need a visitor.
        await page.getByRole("button", { name: /Projector rental/ }).click();
        await expect(page.getByTestId("slip-lane-area")).toContainText("rejected, Rp 0 over the limit");
        const claim = page.getByTestId("demo-claim");
        await claim.getByRole("button", { name: "Approve" }).click();
        await claim.getByRole("slider", { name: "Day" }).fill("7");
        await expect(claim.getByRole("list")).toContainText("Day 6 Reminder to the approver");
      }
      for (const id of HUNTED) await showSection(page, id); // the reveals have to be over
      const counter = page.getByTestId("bug-counter");
      await counter.getByRole("button", { name: state === "caught" ? "Bugs: 5 of 5" : "Bugs: 0 of 5" }).click();
      expect(await smallText(page, "#main")).toEqual([]);
      expect(await smallText(page, '[data-testid="bug-counter"]')).toEqual([]);
      expect(await axeViolations(page, "body")).toEqual([]);
    });
  }

  test(`Skills stays readable with a skill chosen (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await showSection(page, "skills");
    await page.locator("#skills").getByRole("button", { name: "Playwright", exact: true }).click();
    await page.waitForTimeout(300); // the slips rise over 0.2 s
    expect(await smallText(page, "#skills")).toEqual([]);
    expect(await axeViolations(page, "#skills")).toEqual([]);
  });

  test(`the footer is readable and accessible (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await page.locator("footer").scrollIntoViewIfNeeded();
    expect(await smallText(page, "footer")).toEqual([]);
    expect(await axeViolations(page, "footer")).toEqual([]);
  });

  test(`the closed chat button is readable and accessible (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    const bubble = '[data-testid="chat-bubble"]';
    await expect(page.locator(bubble)).toBeVisible({ timeout: 10_000 }); // appears after 3 s
    expect(await smallText(page, bubble)).toEqual([]);
    expect(await axeViolations(page, bubble)).toEqual([]);
  });

  test(`the chat form is readable and accessible with its errors showing (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await page.getByRole("button", { name: "Open chat with Kaia" }).click(); // appears after 3 s
    const chat = page.getByTestId("chat-window");
    await chat.getByPlaceholder("Your name").focus();
    await chat.getByPlaceholder("Your email").fill("not-an-email");
    await chat.getByRole("checkbox").focus();
    await expect(chat).toContainText("Please enter your name.");
    await expect(chat).toContainText("Please enter a valid email address.");
    expect(await smallText(page, '[data-testid="chat-window"]')).toEqual([]);
    expect(await axeViolations(page, '[data-testid="chat-window"]')).toEqual([]);
  });

  test(`a chat with a reply and a failed send is readable and accessible (${theme})`, async ({ page }) => {
    const at = (minute) => `2027-01-01T03:0${minute}:00.000Z`;
    await page.addInitScript(() => localStorage.setItem("nara_visitor", JSON.stringify({ conversationId: "conv-1" })));
    await page.route("**/api/conversations/conv-1", (route) =>
      route.fulfill({
        json: {
          conversation: {
            id: "conv-1",
            mode: "ai",
            messages: [
              { id: "m-1", role: "user", content: "Is he available?", timestamp: at(1) },
              { id: "m-2", role: "assistant", content: "Hi from Kaia", timestamp: at(2) },
              { id: "m-3", role: "owner", content: "Hi, this is Amirul", timestamp: at(3) },
            ],
          },
        },
      })
    );
    await page.route("**/api/chat", (route) => route.fulfill({ status: 500, json: { error: "Internal server error" } }));
    await openHome(page, { theme });
    await page.getByRole("button", { name: "Open chat with Kaia" }).click(); // appears after 3 s
    const chat = page.getByTestId("chat-window");
    await expect(chat).toContainText("Hi from Kaia");
    await chat.getByPlaceholder("Type a message...").fill("Hello there");
    await chat.getByRole("button", { name: "Send message" }).click();
    await expect(chat).toContainText("Not sent");
    await expect(chat.getByRole("button", { name: "Retry" })).toBeEnabled();
    await chat.getByRole("button", { name: "Chat options" }).click();
    expect(await smallText(page, '[data-testid="chat-window"]')).toEqual([]);
    expect(await axeViolations(page, '[data-testid="chat-window"]')).toEqual([]);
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
    ["certificate", "certificates", /^Open full size: Lab Assistant/],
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

  test(`the whole page is readable and accessible (${theme})`, async ({ page }) => {
    await openHome(page, { theme });
    await page.getByRole("button", { name: "Open all folders" }).click();
    for (const id of SECTIONS) await showSection(page, id);
    await expect(page.getByTestId("chat-bubble")).toBeVisible({ timeout: 10_000 });
    expect(await smallText(page, "body")).toEqual([]);
    expect(await axeViolations(page, "body")).toEqual([]);
  });
}
