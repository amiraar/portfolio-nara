/**
 * lib/sectionTitles.js — section headings that state a fact from the dashboard's
 * content. When the fact is missing, the plain section name is used instead.
 */

const WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

/** "Seven", or the digits above twelve. */
export const countWord = (count) => WORDS[count - 1] ?? String(count);

/** @param {unknown[] | undefined} items the roles in Experience */
export function rolesTitle(items) {
  const count = items?.length ?? 0;
  if (count < 2) return "Experience";
  return `${countWord(count)} roles so far`;
}

/** @param {number} count the projects that don't get a panel of their own */
export function restTitle(count) {
  return `${countWord(count)} more, in plain sight`;
}

/** @param {{ degree?: string, gpa?: string }} education such as "Informatics · S.Kom" and "3.82 / 4.00" */
export function educationTitle({ degree, gpa }) {
  const field = String(degree ?? "").split("·")[0].trim();
  const score = String(gpa ?? "").split("/")[0].trim();
  if (!field) return "Education";
  return score ? `${field}, GPA ${score}` : field;
}
