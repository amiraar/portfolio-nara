# Portfolio redesign: two things to break

Status: approved by the owner on 1 January 2027.
Reference mockup (private to the owner): https://claude.ai/artifact/58rfLQq6hzZ1bLswmd3JdS

## Intent

The current public page is tidy but static. The owner wants visitors to learn what he does by trying it, in the spirit of https://www.muhammadirfankarim.my.id/ without looking like a copy.

The page should show two things about him: he builds backend rules that hold up, and he finds what is broken. Each gets one small toy near the top. The real work follows, with evidence.

The owner approved the mockup's direction, plus one addition: a caught bug also shows the Playwright test that catches it.

## Goals

- A visitor can break something within one click of the hero.
- Full-colour sections and very large condensed headings, as in the mockup.
- All existing content stays: About, Experience, 16 projects, Skills, Education, certificates, contact, Kaia, light and dark mode.
- Content still comes from the dashboard. No database schema change.
- Text is at least 14px, with contrast of at least 4.5:1, in both themes. Today about 60 lines in `components/portfolio` use 8–11px text, and muted text on the dark background is 4.07:1.
- Works by keyboard, on a 320px screen, and with reduced motion.

## Non-goals

- No redesign of the dashboard, login, or privacy pages. They only pick up the new font and the more readable muted colour, because they share the tokens.
- No third toy, no scores, no countdown, no sound, no WebGL.
- No new dashboard fields, no Tailwind v4, no new UI library.
- No live CI numbers (see "Test results in the hero").

## Anti-goals

- Passing a simulation off as a real system. Both toys say what is made up.
- Numbers or claims the content doesn't support.
- Naming confidential products or clients. `__tests__/portfolioDefaults.test.js` keeps guarding this.
- The toys hiding the work. "See projects" sits next to "Break something" in the hero.

## Page, top to bottom

| # | Section (`id`) | Ground, dark | Ground, light | Content |
|---|---|---|---|---|
| 1 | Hero (`hero`) | night | paper | Name, tagline, two buttons, test results |
| 2 | Try to approve this twice (`approve`) | green, rust when a decision is lost | same | Toy 1 |
| 3 | Find the bugs before my scanner does (`bugs`) | amber | same | Toy 2 |
| 4 | The real work, with evidence (`projects`) | cream | cream | 4 featured projects, then the other 12 |
| 5 | Experience (`experience`) | night | paper | 5 roles |
| 6 | About (`about`) | green | same | Graduation portrait, text, facts |
| 7 | Skills (`skills`) | cream | cream | Skill groups, languages, stats |
| 8 | Education (`education`) | night | paper | Degree and graduation photos |
| 9 | Certificates (`certificates`) | night | paper | 6 certificates in 2 groups |
| 10 | Contact (`contact`) and footer | green | same | Email, LinkedIn, GitHub, Kaia |

Existing `id`s stay, so old links keep working.

**Navigation.** Fixed bar on a solid ground: Play, Projects, Experience, About, Skills, Education, Certificates, and the theme switch. "Play" goes to `approve`. Seven links at 14px or more won't fit at 768px, so the menu button is used below 1024px (today: below 768px). "Skip to content" goes to the main content instead of About.

**Hero.** The name fills the width, with the second word highlighted. The tagline is the dashboard's text, which is longer than the mockup's. "Break something" goes to toy 1 and starts its first round (see Toy 1). "See projects" goes to Projects. The portrait moves to About. The "3 MVPs shipped" tag goes, because the stats say "4 products shipped".

**Projects.** A featured project shows its name, status (`metric`), "What it is" (`description`), and "Result" (`caseStudy.result`). The mockup had separate "Evidence" and "Limits" columns, but the existing results already contain both ("No usage numbers are shared here"), so one column avoids new dashboard fields and duplicate text. The other projects are a compact list: name, type, status. Every project opens the existing case-study dialog.

Featured means `highlight: true`, a switch the dashboard already has. All 16 are off today, in code and in the live content. If none is on, the first four in the list are featured. The code defaults will turn it on for QA Automation Suite (moved to first place), Reimbursement & Budget System, Test Management Platform, and Deutsch Lernen.

**Experience.** Period, role, company, full description, tags, and the existing links to matching certificates.

**About.** The graduation portrait (`public/profile/portrait.webp`, transparent background) stands on the green ground beside the text. The outdoor photo stays, smaller, further down.

**Skills.** Same data. Languages show their level in words ("Native", "Intermediate") instead of rings with percentages, because the percentages have no source.

**Education and Certificates.** Same content, photo viewer, and certificate viewer, restyled.

**Contact.** The dashboard's heading and subtext, email, LinkedIn, and "Chat with Kaia", which opens the existing widget. "Open to opportunities" moves here from the hero. "Response time < 24h" goes. The footer keeps the copyright, privacy link, and social links.

**Kaia.** Behaviour is unchanged. The widget gets the new font, colours, and 14px minimum.

## Toy 1: Try to approve this twice

Two approvers have the same budget request open. The rule is real: the reimbursement case study says the system checks a request's current stage before any change. The request and the "server" are a simulation in the browser, and the text says so.

- Each approver can approve or reject once per round. Approver 1's decision takes 0.9 s to arrive and approver 2's 1.5 s.
- "Send both at once" sends an approval from 1 and a rejection from 2.
- "Break something" in the hero scrolls here and does the same, once the toy is on screen, so one click gives a result. It starts a new round with the switch as the visitor left it. Without JavaScript it's a plain link to the section.
- The result is one very large word: "Refused." when the check stops the second decision, "Lost." when a decision is replaced. The lost count stands beside it in smaller text. Before a result there is no word.
- **Check on (default):** the first decision to arrive wins. The second is refused, and its screen says who was first. Lost decisions: 0.
- **Check off:** the second decision replaces the first. Lost decisions: 1, the section turns rust, and approver 1's screen still shows the old decision.
- An approver who hasn't decided yet sees that their screen is out of date once the other decision lands.
- "New request" and the switch start a new round. Decisions still on their way from the old round are dropped. A double click sends once.
- Events are also written as text in a polite live region.
- A short line by the controls says the toy works by keyboard: "Or use Tab and Enter."

## Toy 2: Find the bugs before my scanner does

A made-up shop page with seven bugs and three parts that are fine.

| Bug | Found by |
|---|---|
| Search button has no name | scanner or person |
| Delivery text is too faint | scanner or person |
| Notebook picture has no description | scanner or person |
| Email field has no label | scanner or person |
| Delivery link goes nowhere | scanner or person |
| Sold-out item can still be bought | person only |
| Total is wrong (2 × Rp 25,000 shown as Rp 45,000) | person only |

- Visitors click a part, or reach it by Tab and press Enter. The line by the shop says both: "Click anything that looks wrong, or use Tab and Enter." A bug is marked "You"; a fine part says so. No penalty.
- "Run the scanner" reads the sample page's DOM and computed styles in the browser. It has no list of answers. It then says how many bugs still need a person.
- "Show what's left" appears after a scan if any remain. "Start over" clears everything.
- The sample page is `aria-hidden`. Screen-reader and keyboard users get a labelled button for each part, whose label describes what is visible without giving the answer away.

**The test that catches it.** Each found bug has an expandable block with its Playwright test. The bug the visitor just found opens by itself; ones found by the scanner stay closed. The tests:

```js
// search
await expect(shop.getByTestId("search")).toHaveAccessibleName("Search");
// photo
await expect(shop.getByTestId("photo")).toHaveAccessibleName(/notebook/i);
// soldout
await expect(shop.getByTestId("pencil-set").getByRole("button")).toBeDisabled();
// total
await expect(shop.getByTestId("total")).toHaveText("Total Rp 50,000");
// email
await expect(shop.getByRole("textbox")).toHaveAccessibleName("Email");
// link
await expect(shop.getByRole("link", { name: "Delivery information" })).not.toHaveAttribute("href", "#");
// promo
const { violations } = await page.evaluate(() => axe.run("[data-testid=promo]", { runOnly: "color-contrast" }));
expect(violations).toEqual([]);
```

Checked on 1 January 2027 against the mockup's sample page, with Playwright 1.66.1 and axe-core 4.14.0: all seven fail on the page as shown, and each passes once its own bug is fixed.

They must stay real:

- An e2e spec runs the same seven tests against the real page and proves both directions: fail with the bug, pass without it.
- That spec first removes `aria-hidden` and the click targets. Otherwise five of the seven fail even on a fixed page, because Playwright treats those parts as hidden, so they would "catch" bugs that aren't there. (Checked the same way.)
- A unit test fails if the text shown to visitors differs from the code in the spec.

## Test results in the hero

A dated snapshot, not a live feed: 193 unit tests passed and 1 skipped, 60 browser tests passed, 0 vulnerabilities in production dependencies, no leaked secrets. Source: the CI run on `main` of 23 December 2026, linked. The date is always shown, and the numbers live in one small file that is updated by hand.

Why not automatic: the CI and the Vercel deployment start from the same merge, so a build can't know its own results. A live version would need CI to have write access to publish them somewhere. That can be a separate change.

Known limit: the linked run shows signed-out visitors that each job passed, but GitHub asks them to sign in to see the logs with the counts.

## Look

**Colours**

| Name | Value | Used for |
|---|---|---|
| night | `#0B0907` | dark ground, text on light grounds |
| paper | `#FFFDF8` | light ground |
| cream | `#F4ECDD` | Projects, Skills, text on dark and coloured grounds |
| green | `#0E4B3A` | toy 1, About, Contact |
| amber | `#E0A32E` | toy 2, highlights on night |
| rust | `#A32E16` | lost decisions, missed bugs, highlight on paper |
| pale amber | `#FFD98A` | highlights on green and rust |
| muted | `#A8957F` on night, `#6B5842` on paper and cream | secondary text |

Measured contrast: cream on night 16.93, muted on night 6.88, brown on cream 5.77, cream on green 8.57, cream on rust 6.04, pale amber on rust 5.25, night on amber 8.94. Brown on paper is 6.66 and rust on paper 6.98. Three pairs fail and must not be used for text: amber on cream (1.89), brown on amber (3.05), and muted on green (3.48).

In light mode only the night sections change, to paper. Toy 1's black panel stays black.

**Type.** Archivo replaces Fraunces and Inter. Headings use its narrow width at weight 800; everything else uses normal width. JetBrains Mono stays for labels, dates, and code. Both are self-hosted through `next/font`; the installed Next.js 16.5.3 lists Archivo with a width axis of 62–125.

**Shape.** Square corners and solid colours. No glass, glow, gradient text, grain, or decorative numbers.

**Motion.** Motion keeps the section reveals and the dialog. Anime.js keeps the letter-by-letter name. With reduced motion, the name isn't split, the slips and the scan line don't move, and results arrive after 0.12 s.

## Constraints

- The CSP allows only nonce scripts and self-hosted fonts and images. The toys need nothing from outside.
- Content arrives after first paint from `/api/portfolio`, with code defaults until then. Every section must survive missing optional fields.
- A merge to `main` deploys to production.

## Approaches

1. **Rework the existing sections in place, and add the toys as new sections.** Picked. Keeps the dashboard, viewers, dialog, and their tests. Costs more care, because old and new styles share files while the work is in progress.
2. **Build a new page beside the old one and swap at the end.** Safer while building, but it duplicates about 1,800 lines of section code and leaves two versions to keep in step.
3. **Ship the mockup's HTML.** Fastest, but it loses the dashboard content, Kaia, the themes, and the tests.

The owner chose the direction. The build approach was the author's call, and the owner confirmed it with this document.

## How it's checked

- **Unit:** the approval rule and the scanner are plain functions with their own tests, separate from the display.
- **Browser, desktop and phone:** both toys, including the start from the hero, the result word, the switch, dropped decisions, keyboard use, and the scanner finding exactly its five; the seven shop tests in both directions; no sideways scroll from 320px to 1440px; every project, photo, and certificate still opens.
- **Accessibility:** an axe-core scan of the whole page in both themes, excluding the sample shop, whose faults are deliberate. `axe-core` becomes a direct development dependency; today it's only there through ESLint.
- **Speed:** Lighthouse on mobile before and after, same machine and settings. The new page must not score lower.

Existing tests that change on purpose: the two about the gradient name, the hero item count, the font names, the navigation labels, and the language rings. The others should pass, with at most selector updates.

## Release

One branch, `feat/portfolio-redesign`, merged once, after the owner has seen it running on a preview. There is no database change, so undoing it means reverting the merge.

The owner's steps in the dashboard after release:

1. Projects: turn on "Featured" for the four projects and move QA Automation Suite to the top.
2. Contact: change the GitHub link to `https://github.com/amiraar`. The current one, `github.com/amrlkurniawan`, returns 404 in code and on the live site. The code default is fixed in this change.

## Left to the builder

- File layout, component names, and exact spacing.
- How the letter animation avoids clipping letters such as "p" at the new line height.
- Whether the outdoor photo needs a new crop.
