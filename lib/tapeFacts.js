import { backedFacts } from "@/lib/backedFacts";
import { CERTIFICATES } from "@/lib/certificates";
import { isKind } from "@/lib/projectKinds";

/**
 * lib/tapeFacts.js — the short facts on the moving tapes. `from` is the phrase in the
 * content that backs a fact; without it, the fact is left out (see backedFacts.js).
 */

const PROJECT_FACTS = [
  { text: "9 confirmed bugs", from: "9 confirmed bugs" },
  { text: "about 160 tests in 13 files", from: "About 160 tests across 13 files" },
  { text: "two approval paths", from: "Two approval paths" },
  { text: "a Go backend, one route at a time", from: "moved to it one route at a time" },
  { text: "German from A1 to B2", from: "from A1 to B2" },
];

const EXPERIENCE_FACTS = [
  { text: "user research with 50 people at a hospital", from: "user research with 50 participants" },
  { text: "around 30 students per class", from: "around 30 students per class" },
  { text: "teams of three to six", from: "teams of three to six" },
  { text: "lab sessions for five courses", from: "Five courses over three semesters" },
  { text: "an admin system built with a team of about ten", from: "team of about ten" },
  { text: "planning schedules and budgets", from: "planning schedules and budgets" },
];

/** @param {object[] | null | undefined} projects @returns {string[]} */
export function projectTape(projects) {
  const all = projects ?? [];
  const live = all.filter((project) => isKind(project, "Live to try")).length;
  return [
    ...backedFacts(PROJECT_FACTS, all).map(({ text }) => text),
    ...(all.length > 1 ? [`${all.length} projects`] : []),
    ...(live > 1 ? [`${live} apps live to try`] : []),
  ];
}

/** @param {object[] | null | undefined} experience @returns {string[]} */
export function experienceTape(experience) {
  return backedFacts(EXPERIENCE_FACTS, [experience ?? [], CERTIFICATES]).map(({ text }) => text);
}

/** Widest screen that a tape must fill, in px, and the least room that a fact takes there. */
const WIDEST = 3440 * 1.06;
const roomFor = (fact) => 100 + fact.length * 10;

/** How often the facts stand side by side: enough to fill the screen after moving on by one copy. */
export function copiesFor(facts) {
  return 1 + Math.ceil(WIDEST / facts.reduce((sum, fact) => sum + roomFor(fact), 0));
}
