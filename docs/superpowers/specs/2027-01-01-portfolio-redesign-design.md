# Portfolio redesign: two things to break

Status: approved by the owner on 1 January 2027, and released the same day.
Amended on 1 January 2027: first brighter colours and one motif, the slip and the stamp (stage 1); then demos, folders, and a certificate desk (stage 2); then softer colours and corners; then five bugs that escape from the shop (stage 3). This text is the current design; earlier versions are in git history.
Reference mockups (private to the owner): first version https://claude.ai/artifact/58rfLQq6hzZ1bLswmd3JdS, slip and stamp https://claude.ai/artifact/2yMJxejkj4DVT97YBPHMNq, stage 2 https://claude.ai/artifact/R9uwTP66rLF7ajgd1hjihd

## Intent

The current public page is tidy but static. The owner wants visitors to learn what he does by trying it, in the spirit of https://www.muhammadirfankarim.my.id/ without looking like a copy.

The page should show two things about him: he builds backend rules that hold up, and he finds what is broken. Each gets one small toy near the top. The real work follows, with evidence.

The owner approved the mockup's direction, plus one addition: a caught bug also shows the Playwright test that catches it.

**Why it was amended.** After release, the page still looked dark and plain beside the reference site. Measured in the dark theme at 1920×911, bright colour filled 9% of the page height, against about 50% there; near-black filled 42% against 35%. The page also had no picture of its own. The amendment gives it one: a request slip that gets stamped, which fits both the approval system and the testing work. It doesn't copy the reference's spreadsheet.

**Three stages.** Stage 1: colours, headings, hero, Skills. Stage 2: Projects, Experience, and Certificates. Stage 3: the five bugs that got out of the shop.

**Why stage 2 is louder.** The owner wants these sections as busy, interactive, and informative as the reference site, and still easy to understand. Measured there on 1 January 2027: 313 buttons and 48 inputs on the page, and projects as full-width panels with a working demo beside three facts. The owner approved the stage 2 mockup, which has 107 buttons and 14 inputs in these three sections. It borrows that structure, not its spreadsheet look: ours is paper, folders, and stamps.

## Goals

- A visitor can break something within one click of the hero.
- Each of the four main projects and each role has one thing to try, and it shows something true about that work.
- Full-colour sections and very large condensed headings, as in the mockup.
- All existing content stays: About, Experience, 16 projects, Skills, Education, certificates, contact, Kaia, light and dark mode.
- Content still comes from the dashboard. No database schema change.
- Text is at least 14px, with contrast of at least 4.5:1, in both themes. Today about 60 lines in `components/portfolio` use 8–11px text, and muted text on the dark background is 4.07:1.
- Works by keyboard, on a 320px screen, and with reduced motion.

## Non-goals

- No redesign of the dashboard, login, or privacy pages. They only pick up the new font and the more readable muted colour, because they share the tokens.
- No points, ranking, countdown, sound, or WebGL. A "Found" stamp on a question is fine: it marks an answer, not a score. So is "2 of 5 bugs": it says how many are left.
- No demo without a true point about the work it stands beside.
- No new dashboard fields, no Tailwind v4, no new UI or physics library.
- No live CI numbers (see "Test results in the hero").

## Anti-goals

- Passing a simulation off as a real system. The toys, the hero's slips, and every demo say what is made up or simplified.
- An animation that claims to verify something. A scan that checks nothing must not say "scan them" or "verified".
- Hiding content behind dragging or playing. The name, period, and company of every role, and every skill, project, and certificate, can be read without an interaction. A role's story is in a folder: one click opens it, "Open all folders" opens all five, and the folders also open without JavaScript.
- Numbers or claims the content doesn't support.
- A bug in anything real. Dates, scores, certificates, projects, and roles are never wrong on purpose, and a visitor who hasn't started the hunt never meets a broken demo.
- Naming confidential products or clients. `__tests__/portfolioDefaults.test.js` keeps guarding this.
- The toys hiding the work. "See projects" sits next to "Break something" in the hero.

## Page, top to bottom

| # | Section (`id`) | Ground, dark | Ground, light | Content |
|---|---|---|---|---|
| 1 | Hero (`hero`) | tomato | same | Name, slips, portrait, tagline, two buttons; test results on a black band |
| 2 | Try to approve this twice (`approve`) | green, rust when a decision is lost | same | Toy 1 |
| 3 | Find the bugs before my scanner does (`bugs`) | yellow | same | Toy 2 |
| 4 | The real work. Go on, touch it. (`projects`) | cream; panels tomato, green, yellow, pink; the rest black | same | 4 featured projects with demos, then the other 12 |
| 5 | Five roles so far (`experience`) | violet; folders yellow, pink, green, tomato, cream | same | 5 folders, one per role |
| 6 | Who checks the slips (`about`) | cream | same | Text, facts, outdoor photo |
| 7 | Pick a tool. See where I used it. (`skills`) | night | paper | Skills linked to projects, languages, stats |
| 8 | Informatics, GPA 3.82 (`education`) | cream | same | Degree and graduation photos |
| 9 | Every certificate. Read the small print. (`certificates`) | pink; desk violet | same | 3 questions, a desk with 8 pages, a list of 6 certificates |
| 10 | Contact (`contact`) and footer | tomato | same | Email, LinkedIn, GitHub, Kaia |

Headings that state a fact take it from the content: the number of roles in Experience, and the degree and GPA in Education. If a value is missing, the heading falls back to "Experience" or "Education". The navigation keeps its short labels.

Existing `id`s stay, so old links keep working.

Two moving tapes with facts stand between sections 4 and 5, and 5 and 6.

**Navigation.** Fixed bar on a solid ground: Play, Projects, Experience, About, Skills, Education, Certificates, and the theme switch. "Play" goes to `approve`. Seven links at 14px or more won't fit at 768px, so the menu button is used below 1024px (today: below 768px). "Skip to content" goes to the main content instead of About. Each link carries a small bar in the full colour of its section's family, and Projects one in the four colours of its panels, so a visitor learns which colour is where. The bar has an outline, because cream and night would vanish on the navigation's own ground. It is decoration: the label and the underline say which link is current.

**Hero.** The name fills the width, all in black: cream on tomato is only 2.75:1. The tagline is the dashboard's text. "Break something" goes to toy 1 and starts its first round (see Toy 1). "See projects" goes to Projects. The graduation portrait stands on the hero's lower edge, at the right. The "3 MVPs shipped" tag goes, because the stats say "4 products shipped".

**Slips in the hero.** A row of made-up budget requests moves slowly behind the name and the portrait.

- Clicking a slip stamps it. The stamp follows a rule, not chance: up to and including Rp 2,000,000 is approved, more is rejected, and the line below says by how much. Clicking again removes the stamp.
- The line above the tagline says the requests are made up and names the limit.
- The row moves for more than five seconds, so "Pause the slips" stops it. It also stops under the pointer.
- By keyboard, each request is reached once. When one gets focus, the row stops and that slip is brought fully into view.
- With reduced motion the row doesn't move and can be scrolled sideways. Without JavaScript the slips are only a picture.

**Projects.** At the top, one tile per demo jumps to its panel. Each featured project is a full-width panel: name, status (`metric`), type and company, description, three facts, a button for the existing case-study dialog, the public link if there is one, and a demo beside it. Work without a public link keeps the line "Proprietary, no public link".

| Project | Demo | What it shows |
|---|---|---|
| QA Automation Suite | Eight made-up sections share one text colour. Change it, and each is checked for contrast. | One shared styling issue affected 8 sections |
| Reimbursement & Budget System | Move a request through 20 days: approve, reject, add a receipt, or do nothing | Two approval paths, reminders, overdue handling, and a log |
| Test Management Platform | Save a test run again, before and after the fix | Saving again used to erase results |
| Deutsch Lernen | Rate German words and watch the gap until the next review | The SM-2 schedule the app uses |

- The contrast and the SM-2 gaps are really calculated. The request, its day counts, and the test steps are made up, and the demo says so.
- The colour and the request demo play once when first seen, for less than five seconds. Any use by the visitor stops that for good. With reduced motion they don't play by themselves.
- The facts are in the code, beside the demos, because the dashboard has no field for them. Each names the phrase in the project's own text that backs it, and is shown only while that phrase is there. So an edit in the dashboard can remove a fact but never contradict it.
- A demo belongs to a project by name. A featured project without one shows its screenshots, or else its result.

The other projects are a grid of coloured tiles under "Twelve more, in plain sight" (the number follows the content): name, status, type, and a screenshot where there is one. Filters: All, At work, On my own, Live to try, Designed in Figma. Each tile opens the dialog.

Featured means `highlight: true`, a switch the dashboard already has. All 16 are off in the live content (checked on 1 January 2027), while the code defaults have four on. If none is on, the projects with a demo are featured, filled up to four from the top of the list. So the live page shows four demos before the owner changes anything.

**Experience.** Each role is a full-width folder. Its front shows period, role, and company. Inside are the full description, tags, a button for a matching certificate, and one thing to try. The first folder is open.

| Role | To try |
|---|---|
| Software Developer | Seven systems, each opens its project |
| Bootcamp | A made-up staff table: filter by skill, delete several, restore them, or switch to view only |
| UI/UX Designer | Slide from wireframe to screen, an illustration |
| Project Manager | Let the funding come late, and see when to raise it |
| Lab Assistant | Move one of 30 made-up scores, and compare mean and median |

A role from the dashboard without one of these shows only its text, at full width.

**About.** The heading and facts stand beside the text. The outdoor photo stays. The graduation portrait is in the hero.

**Skills.** Same data, linked to the projects by their tags. On 1 January 2027, 26 of the 42 skills match a project, in the code and in the live content.

- A skill with a project is a button. Pressing it names the projects under that skill's group and fills their slips; the other slips are outlined. Pressing it again clears the choice. One skill at a time.
- A skill without a project is plain text, and one line says so. Nothing implies proof that isn't there.
- A match is an exact tag, ignoring case. Two names differ: "Prisma ORM" matches the tag "Prisma", and "Laravel" also matches "Laravel 12".
- Every project slip stays readable in both states. Unselected slips change shape, not opacity.

 Languages show their level in words ("Native", "Intermediate") instead of rings with percentages, because the percentages have no source.

**Education.** Same content and photo viewer, restyled.

**Certificates.** All eight pages lie on a desk with a magnifier of 2× to 5×.

- With a mouse, the certificates and the magnifier can be dragged. With a finger, only the magnifier drags, so that the page still scrolls; tapping a certificate puts the magnifier on it. By keyboard, each certificate and the magnifier is a button that the arrow keys move.
- A line under the desk names what is under the magnifier.
- Three questions have their answer in the small print: the day the bootcamp ended, who signed as AIESEC in UGM's president, and when the last lab certificate was signed. "Show me" moves the magnifier there, so nobody has to drag.
- "Sort into two piles" splits work and teaching from organisations. "Put it all back" restores the desk.
- Below, a list has every certificate's date, title, issuer, and summary, with "Open full size" (the existing viewer) and "Magnify" for each page.

**Without JavaScript.** Demos, filters, the questions, and the desk are not shown, because they would do nothing. All text stays, and the folders open.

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

## The five that got out

Under the shop, a line says that five more bugs got out, and a button starts the hunt for them. The shop is about one page and what a scanner can see. These five are rules that are wrong, in the made-up objects further up and down the page. Each has a real kind of cause.

| Bug (`id`) | Where | What goes wrong | The cause, as told to the visitor |
|---|---|---|---|
| `limit` | Slips in the hero | A request of exactly Rp 2,000,000 is rejected, "Rp 0 over the limit" | "less than" instead of "at most" |
| `reminder` | Request over 20 days | The approver still gets reminders after deciding | the reminder never looks at the decision |
| `filter` | Staff table | Searching Laravel also lists someone who doesn't know it | a row left over from an earlier search |
| `mean` | 30 scores | The mean is above 100 | adds all scores, divides by only those of 70 or more |
| `date` | A parcel label from the shop, in Contact | "Delivery: 31 February 2027" | nobody checked that the day exists |

- **Nothing is broken before the hunt starts**, after it is stopped, or after a reload. A recruiter who only tries a demo sees it work. The parcel label is on the page only during the hunt.
- **Report a bug.** During the hunt, eight made-up objects get this button: the five above, and three that are fine (the German cards, the wireframe slider, and the late funding). A fine one says "This one works as it should." No penalty.
- The colour demo, the test-run demo, and toy 1 have no button. They show a fault on purpose already.
- **Caught.** The object gets a "Caught" stamp, the bug's name and cause, and its Playwright test, open. The bug is gone from that moment, so the visitor sees the object work.
- **The counter** is a small button in the lower left corner, across from Kaia: "Bugs: 2 of 5". It opens a list with a hint for each bug still loose and the name of each one caught, "Show all five", and "Stop". "Show all five" names every bug and links to its section; it doesn't count them as caught.
- When all are caught, the list says so, and that an accessibility scan finds none of the five. "Release them again" starts over.
- The caught bugs are kept in `localStorage` as `nara-escaped-bugs`, a list of names. Whether a hunt is running is not kept. The privacy page lists it, in both languages.
- If the dashboard's content has no project or role for one of these demos, its bug leaves the hunt and the total is lower. It must always be possible to catch them all.
- By keyboard: after a catch the focus goes to the result, and "Stop" puts it back on the main content. Without JavaScript, the line and the button are not shown.

The tests, as shown to visitors:

```js
// limit
const slip = page.getByRole("button", { name: /Projector rental/ });
await slip.click();
await expect(slip).toContainText("Approved");
// reminder
await claim.getByRole("button", { name: "Approve" }).click();
await claim.getByRole("slider", { name: "Day" }).fill("7");
await expect(claim.getByRole("list")).not.toContainText("Reminder to the approver");
// filter
await expect(staff.locator("label").filter({ hasNotText: "Laravel" })).toHaveCount(0);
// mean
const mean = await scores.getByText(/^Mean \d/).innerText();
expect(Number(mean.replace("Mean ", ""))).toBeLessThanOrEqual(100);
// date
const day = await parcel.getByTestId("delivery-day").innerText();
expect(new Date(`${day} 12:00 UTC`).getUTCDate()).toBe(parseInt(day));
```

Checked on 1 January 2027 with Playwright 1.66 at 1440 and 390 pixels. The first four ran on the real page with each fault put in by hand, and without it; the date ran on a small page, because the label didn't exist yet. The e2e spec now runs all five on the page itself. All five fail with their bug and pass without it. With the four faults in, axe-core finds no WCAG 2.1 A or AA problem on the page.

As with the shop, an e2e spec runs the same five tests in both directions, and a unit test fails if the text shown differs from the code that runs.

## Test results in the hero

A dated snapshot, not a live feed: 193 unit tests passed and 1 skipped, 60 browser tests passed, 0 vulnerabilities in production dependencies, no leaked secrets. Source: the CI run on `main` of 23 December 2026, linked. The date is always shown, and the numbers live in one small file that is updated by hand.

Why not automatic: the CI and the Vercel deployment start from the same merge, so a build can't know its own results. A live version would need CI to have write access to publish them somewhere. That can be a separate change.

Known limit: the linked run shows signed-out visitors that each job passed, but GitHub asks them to sign in to see the logs with the counts.

## Look

**Colours**

| Name | Value | Used for |
|---|---|---|
| night | `#0B0907` | dark ground, text on light grounds |
| paper | `#FFFDF8` | light ground, demos, folder contents |
| cream | `#F4ECDD` | Projects, About, Education, one folder, text on night, violet, and rust |
| tomato | `#FF7A52` | Hero, Contact, footer, one panel; the only strong ground |
| pale green | `#CDEFDD` | toy 1, one panel |
| pale yellow | `#FFEBB0` | toy 2, one panel |
| pale violet | `#DDD3FF` | Experience, the certificate desk |
| pale pink | `#FFD9EC` | Certificates, one panel |
| full colours | `#FF5233` `#00B871` `#FFB800` `#5B2EFF` `#FF8AC4` | small things only: the navigation's bars, tapes, marks in the demos |
| rust | `#A32E16` | lost decisions, rejected stamp, highlight on paper and cream |
| stamp green | `#006B42` | approved stamp |
| pale amber | `#FFD98A` | highlights on rust and on toy 1's black panel |
| muted | `#A8957F` on night, `#6B5842` on paper and cream | secondary text |

Changed on 1 January 2027, after stage 2: with seven sections in full colour there was nowhere to rest the eye. The grounds became pale, and headings got a colour of their own family instead of black.

| Ground | Heading | Contrast | Night text on it |
|---|---|---|---|
| tomato | night | 7.72 | 7.72 |
| pale green | `#0B5C3D` | 6.50 | 16.08 |
| pale yellow | `#7A4B00` | 6.27 | 16.81 |
| pale violet | `#4A22D9` | 5.88 | 14.04 |
| pale pink | `#9C1F63` | 5.87 | 15.51 |
| cream | rust | 6.04 | 16.93 |

Text, highlights, and secondary text are night on every pale ground; text is cream on night and rust.

Measured contrast: cream on night 16.93, on rust 6.04; yellow on night 11.46; pale amber on rust 5.25; muted on night 6.88; brown on paper 6.66, on cream 5.77; rust on paper 6.98; stamp green on paper 6.49.

A lost decision turns toy 1 rust, not tomato. The hero above it is tomato, so the change would be hard to see.

The theme switch now changes only the navigation, Skills, the chat, and the other night parts, to paper. Toy 1's black panel and the test results stay black.

**Type.** Archivo replaces Fraunces and Inter. Headings use its narrow width at weight 800, and those of Projects, Experience, and Certificates are the largest, up to 264px; everything else uses normal width. JetBrains Mono stays for labels, dates, and code. Both are self-hosted through `next/font`; the installed Next.js 16.5.3 lists Archivo with a width axis of 62–125.

**Shape.** Soft corners and solid colours: sections start as sheets with corners of 48 to 80px over the one before, cards have 16 to 20px, buttons are pills. Few lines, and hard shadows only under paper: slips and certificates. No glass, glow, gradient text, grain, or decorative numbers.

**Motion.** Motion keeps the section reveals and the dialog. Anime.js keeps the letter-by-letter name. The slips in the hero and the tapes move with CSS; each has its own pause button. With reduced motion, the name isn't split, the slips, tapes, and scan line don't move, demos don't play by themselves, and results arrive after 0.12 s.

## Constraints

- The CSP allows only nonce scripts and self-hosted fonts and images. The toys need nothing from outside.
- Content arrives after first paint from `/api/portfolio`, with code defaults until then. Every section must survive missing optional fields.
- A merge to `main` deploys to production.

## Approaches

1. **Rework the existing sections in place, and add the toys as new sections.** Picked. Keeps the dashboard, viewers, dialog, and their tests. Costs more care, because old and new styles share files while the work is in progress.
2. **Build a new page beside the old one and swap at the end.** Safer while building, but it duplicates about 1,800 lines of section code and leaves two versions to keep in step.
3. **Ship the mockup's HTML.** Fastest, but it loses the dashboard content, Kaia, the themes, and the tests.

The owner chose the direction. The build approach was the author's call, and the owner confirmed it with this document.

For stage 3, three ways to let the bugs out were considered. The owner approved the first.

1. **Only during a hunt that the visitor starts.** Picked. The demos stay trustworthy for everyone else, and the existing tests keep testing correct demos.
2. **Always there.** More of a surprise, but someone who doesn't know about the game sees a portfolio of a tester with broken demos.
3. **A second made-up page with its own bugs.** Safe, but it is the shop again.

Stage 2 follows the first approach too: the rules behind each demo are plain functions, and the display is React and CSS. Canvas with a physics library was suggested for the certificates and folders. It isn't needed: nothing there falls or collides, and text on a canvas can't be read by a screen reader or selected.

## How it's checked

- **Unit:** the approval rule, the scanner, and the rule behind each demo and the desk are plain functions with their own tests, separate from the display.
- **Facts:** a unit test fails if a fact in a panel or on a tape isn't backed by the default content.
- **Browser, desktop and phone:** both toys, including the start from the hero, the result word, the switch, dropped decisions, keyboard use, and the scanner finding exactly its five; the seven shop tests in both directions; no sideways scroll from 320px to 1440px; every project, photo, and certificate still opens.
- **The hunt:** the five tests in both directions; correct demos before, after stopping, and after a reload; the counter, its memory, and a page without one of the demos.
- **Accessibility:** an axe-core scan of the whole page in both themes, also with every folder open, and with the hunt running and its list open. It leaves out the sample shop and the eight colour samples, whose faults are deliberate. `axe-core` becomes a direct development dependency; today it's only there through ESLint.
- **Speed:** Lighthouse on mobile before and after, same machine and settings. The new page must not score lower.

Existing tests that change on purpose: the two about the gradient name, the hero item count, the font names, the navigation labels, and the language rings. The others should pass, with at most selector updates.

## Release

Stage 1 is one branch, `feat/slip-and-stamp` (pull request #71). Stage 2 is a second branch on top of it, `feat/portfolio-demos`, merged after it. Each is merged once, after the owner has seen it on a preview. There is no database change, so undoing one means reverting its merge.

The softer look is `feat/softer-look`. Stage 3 is `feat/escaped-bugs` on top of it, merged after it.

The owner's steps in the dashboard are in pull request #69. They don't depend on these amendments.

## Left to the builder

- File layout, component names, and exact spacing.
- The exact size and position of the portrait, as long as the face is never covered.
