/**
 * lib/projectDemos.js — what a main project offers to try, and the facts beside it.
 * Matched by the project's name; a project without an entry gets a panel without a demo.
 * `from` is the phrase, or the phrases, in the project's own text that backs the fact (see backedFacts.js).
 */

export const PROJECT_DEMOS = {
  "QA Automation Suite": {
    id: "colour",
    prompt: "Break 8 sections with 1 colour",
    facts: [
      { value: "9", text: "confirmed bugs, each re-checked by hand", from: ["9 confirmed bugs", "re-checked by hand"] },
      { value: "~160", text: "tests across 13 files", from: "About 160 tests across 13 files" },
      { value: "8", text: "sections hit by one shared styling issue", from: "one shared styling issue affecting 8 sections" },
    ],
  },
  "Reimbursement & Budget System": {
    id: "claim",
    prompt: "Let a receipt run late",
    facts: [
      { value: "2", text: "approval paths: ask first, or pay first", from: "Two approval paths" },
      { value: "1", text: "company sign-on, no extra password", from: "single sign-on instead of a separate password" },
      { value: "All", text: "changes to a request are logged", from: "every change to a request is logged" },
    ],
  },
  "Test Management Platform": {
    id: "save",
    prompt: "Lose results by saving",
    facts: [
      { value: "Kept", text: "step results survive a second save", from: "saving again no longer erases them" },
      { value: "Go", text: "new backend, moved one route at a time", from: "moved to it one route at a time" },
      { value: "Same", text: "validation messages before and after the move", from: "keeping the same validation messages" },
    ],
  },
  "Deutsch Lernen": {
    id: "recall",
    prompt: "Learn a German word",
    facts: [
      { value: "4", text: "levels, from A1 to B2", from: "(A1, A2, B1, B2)" },
      { value: "4", text: "exercise types mixed into the lessons", from: "four exercise types" },
      {
        value: "3",
        text: "AI providers: when one hits its limit, the next takes over",
        from: ["Gemini, Groq, and Claude", "next provider takes over when one hits its rate limit"],
      },
    ],
  },
};

/** @param {{ name?: string } | null | undefined} project */
export function demoFor(project) {
  const name = project?.name;
  return Object.hasOwn(PROJECT_DEMOS, name) ? PROJECT_DEMOS[name] : undefined;
}
