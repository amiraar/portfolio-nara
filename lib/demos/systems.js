/** lib/demos/systems.js — the projects behind the Software Developer role, by name. */

import { countWord } from "@/lib/sectionTitles";

const NAMES = [
  "Reimbursement & Budget System",
  "Test Management Platform",
  "QA Automation Suite",
  "Company Website",
  "Internal AI Prompt Library",
  "AI Meeting Brief Generator",
  "Client Marketing Site",
];

/** Those that are in the content, in the order above. @param {{ name?: string }[] | undefined} projects */
export const workedOn = (projects) =>
  NAMES.map((name) => projects?.find((project) => project.name === name)).filter(Boolean);

export const systemsTitle = (count) =>
  count === 1 ? "One thing I worked on." : `${countWord(count)} things I worked on. Pick one.`;
