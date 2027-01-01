import { it, expect } from "vitest";
import { PORTFOLIO_DEFAULTS } from "../lib/portfolioDefaults.js";
import { BROKEN, FIXED, HUES, checkSamples } from "../lib/demos/colour.js";
import { newClaim, setDay, decide, claimView } from "../lib/demos/claim.js";
import { newRun, mark, save } from "../lib/demos/testRun.js";
import { newCard, rate } from "../lib/demos/recall.js";
import { systemsTitle, workedOn } from "../lib/demos/systems.js";
import { peopleWith } from "../lib/demos/staff.js";
import { planFor, planMessage } from "../lib/demos/schedule.js";
import { summary } from "../lib/demos/scores.js";

// ─── One shared colour ───────────────────────────────────────────────────────

const ratios = (hue, l) => checkSamples(hue, l).map((s) => s.ratio).join(" ");

it("breaks and repairs all eight sections in every hue", () => {
  expect(HUES).toHaveLength(4);
  for (const { name, hue } of HUES) {
    expect(checkSamples(hue, BROKEN / 100).filter((s) => s.passes).map((s) => s.name), `${name}, broken`).toEqual([]);
    expect(checkSamples(hue, FIXED / 100).filter((s) => !s.passes).map((s) => s.name), `${name}, repaired`).toEqual([]);
  }
});

it("calculates the contrast of each sample", () => {
  expect(ratios(155, 0.56)).toBe("1.6 1.2 1.4 1.2 1.2 1.6 1.2 1.4");
  expect(ratios(155, 0.18)).toBe("9.3 7.3 8.1 7.0 7.1 9.4 6.8 8.0");
  expect(checkSamples(155, 0.25).filter((s) => !s.passes).map((s) => s.name)).toEqual(["Notes"]);
});

// ─── A request over twenty days ──────────────────────────────────────────────

const at = (claim, day) => claimView(setDay(claim, day));

it("reminds, then marks a forgotten request overdue", () => {
  expect(at(newClaim("ask"), 7).status).toBe("Submitted");
  const late = at(newClaim("ask"), 8);
  expect(late.status).toBe("Overdue");
  expect(late.log.map(([d]) => d)).toEqual([0, 3, 6, 8, 8]);
  expect(late.can).toEqual({ approve: false, reject: false, receipt: false });
});

it("chases a missing receipt after an approval", () => {
  const ok = decide(setDay(newClaim("ask"), 2), "approve");
  expect(claimView(ok)).toMatchObject({
    status: "Approved",
    log: [[0, "Submitted, before the event"], [2, "Approved, funds released"]],
  });
  expect(at(ok, 16).status).toBe("Overdue");
  const paid = decide(setDay(ok, 12), "receipt");
  expect(at(paid, 20)).toMatchObject({
    status: "Completed",
    log: [
      [0, expect.any(String)],
      [2, expect.any(String)],
      [8, "The event takes place"],
      [11, "Reminder: the receipt is missing"],
      [12, "Receipt added"],
    ],
  });
});

it("pays back a request made after the event", () => {
  const paid = decide(setDay(newClaim("pay"), 1), "approve");
  expect(claimView(paid)).toMatchObject({
    status: "Completed",
    log: [[0, "Submitted, with the receipt"], [1, "Approved, paid back"]],
  });
  expect(at(newClaim("pay"), 14).status).toBe("Overdue");
});

it("keeps a reminder in the log when someone acts on the same day", () => {
  for (const day of [3, 6]) {
    for (const action of ["approve", "reject"]) {
      const { log } = claimView(decide(setDay(newClaim("ask"), day), action));
      expect(log.filter(([d]) => d === day)[0], `${action} on day ${day}`).toEqual([day, "Reminder to the approver"]);
      expect(log.filter(([d]) => d === day)).toHaveLength(2);
    }
  }
  const approved = decide(setDay(newClaim("ask"), 2), "approve");
  for (const [day, text] of [[11, "Reminder: the receipt is missing"], [14, "Reminder: the receipt is missing"], [16, "Still no receipt: marked overdue"]]) {
    const view = claimView(decide(setDay(approved, day), "receipt"));
    expect(view.log.slice(-2)).toEqual([[day, text], [day, "Receipt added"]]);
    expect(view.status).toBe("Completed");
  }
});

it("going back in time undoes later decisions", () => {
  const rejected = decide(setDay(newClaim("ask"), 5), "reject");
  expect(at(rejected, 20).log.at(-1)).toEqual([5, "Rejected"]);
  expect(at(rejected, 4).status).toBe("Submitted");
});

it("ignores a decision that isn't possible", () => {
  const late = setDay(newClaim("ask"), 9);
  expect(decide(late, "approve")).toBe(late);
  const early = decide(setDay(newClaim("ask"), 2), "approve");
  expect(decide(early, "receipt")).toBe(early);
});

// ─── Saving a test run twice ─────────────────────────────────────────────────

it("before the fix, saving again erases what wasn't touched", () => {
  const run = save(mark(newRun(), 3, "pass"), "before");
  expect(run.saved).toEqual([null, null, null, "pass", null]);
  expect(run.lost).toEqual([0, 1, 2]);
});

it("after the fix, saving again keeps everything", () => {
  const run = save(mark(newRun(), 3, "pass"), "after");
  expect(run.saved).toEqual(["pass", "pass", "fail", "pass", null]);
  expect(run).toMatchObject({ lost: [], changed: [] });
});

// ─── Flashcards ──────────────────────────────────────────────────────────────

const gaps = (...answers) => answers.reduce(rate, newCard()).past.map((p) => p.gap);

it("schedules words with SM-2", () => {
  expect(gaps(4, 4, 4, 4)).toEqual([1, 6, 15, 38]);
  expect(gaps(3, 3, 3, 3)).toEqual([1, 6, 12, 23]);
  expect(gaps(5, 5, 5, 5)).toEqual([1, 6, 17, 49]);
  expect(gaps(4, 4, 4, 1, 4, 4, 4)).toEqual([1, 6, 15, 1, 1, 6, 12]);
});

// ─── The demos in the folders ────────────────────────────────────────────────

it("lists the systems that are in the content", () => {
  expect(workedOn(PORTFOLIO_DEFAULTS.projects)).toHaveLength(7);
  expect(workedOn([{ name: "Company Website" }, { name: "x" }]).map((p) => p.name)).toEqual(["Company Website"]);
  expect(workedOn(undefined)).toEqual([]);
  expect(systemsTitle(7)).toBe("Seven things I worked on. Pick one.");
  expect(systemsTitle(1)).toBe("One thing I worked on.");
});

it("finds people with every chosen skill", () => {
  const names = (...args) => peopleWith(...args).map((p) => p.name);
  expect(names(["Laravel"], [])).toEqual(["Ayu", "Bagas", "Eka", "Hadi"]);
  expect(names(["Laravel", "Vue"], ["Ayu"])).toEqual(["Hadi"]);
  expect(names([], [])).toHaveLength(8);
});

it("says when late funding must be raised", () => {
  expect([0, 1, 2, 3, 4, 5].map((w) => planMessage(planFor(w).spare))).toEqual([
    "On track, with 2 weeks to spare",
    "On track, with 2 weeks to spare",
    "Flag it now: only 1 week to spare",
    "Flag it now: no room left",
    "Too late by 1 week. This needed a flag earlier.",
    "Too late by 2 weeks. This needed a flag earlier.",
  ]);
});

it("one score moves the mean more than the median", () => {
  const shown = (own) => Object.values(summary(own)).map((n) => n.toFixed(1));
  expect(shown(0)).toEqual(["69.4", "72.0"]);
  expect(shown(74)).toEqual(["71.9", "72.5"]);
  expect(shown(100)).toEqual(["72.7", "72.5"]);
});

// The app works out the new ease first and uses it for the gap (deutsch-lernen, src/lib/srs.ts).
it("uses the ease of this answer for the next gap, like the app does", () => {
  const known = rate(rate(newCard(), 4), 4);
  expect(known.gap).toBe(6);
  expect(rate(known, 5).gap).toBe(16); // 6 × 2.6
  expect(rate(known, 3).gap).toBe(14); // 6 × 2.36
});

// ─── The wrong variants, for the hunt of the escaped bugs ────────────────────

it("the loose bug reminds an approver who has already decided", () => {
  const ok = setDay(decide(newClaim("ask"), "approve"), 7);
  const reminders = (view) => view.log.filter(([, text]) => text === "Reminder to the approver").map(([day]) => day);
  expect(reminders(claimView(ok))).toEqual([]);
  expect(reminders(claimView(ok, true))).toEqual([3, 6]);
  expect(claimView(ok, true).status).toBe("Approved");
});

// The demo plays itself to day 6, so most visitors decide after the usual two reminders.
it("the loose reminder can be seen whenever someone decides", () => {
  for (const [path, last] of [["ask", 7], ["pay", 13]]) {
    for (const action of ["approve", "reject"]) {
      for (let day = 0; day <= last; day += 1) {
        const decided = decide(setDay(newClaim(path), day), action);
        const wrong = (on) => {
          const right = claimView(setDay(decided, on)).log.map(String);
          return claimView(setDay(decided, on), true).log.map(String).filter((line) => !right.includes(line));
        };
        expect(wrong(day), `${path}, ${action} on day ${day}, that day`).toEqual([]);
        expect(wrong(20).length, `${path}, ${action} on day ${day}`).toBeGreaterThan(0);
      }
    }
  }
});

it("the loose bug leaves one wrong person in the search", () => {
  const names = (...args) => peopleWith(...args).map((p) => p.name);
  expect(names(["Laravel"], [], true)).toEqual(["Ayu", "Bagas", "Citra", "Eka", "Hadi"]);
  expect(names(["Figma"], [], true)).toEqual(names(["Figma"], []));
  expect(names(["Laravel"], ["Citra"], true)).not.toContain("Citra");
});

it("the loose bug puts the mean above 100 for every score, and leaves the median", () => {
  for (let own = 0; own <= 100; own += 1) expect(summary(own, true).mean, `${own}`).toBeGreaterThan(100);
  expect(summary(74, true).mean.toFixed(1)).toBe("113.5");
  expect(summary(74, true).median).toBe(summary(74).median);
});
