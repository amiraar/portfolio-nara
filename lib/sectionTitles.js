/**
 * lib/sectionTitles.js — section headings that state a fact from the dashboard's
 * content. When the fact is missing, the plain section name is used instead.
 */

const WORDS = ["Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** @param {unknown[] | undefined} items the roles in Experience */
export function rolesTitle(items) {
  const count = items?.length ?? 0;
  if (count < 2) return "Experience";
  return `${WORDS[count - 2] ?? count} roles so far`;
}

/** @param {{ degree?: string, gpa?: string }} education such as "Informatics · S.Kom" and "3.82 / 4.00" */
export function educationTitle({ degree, gpa }) {
  const field = String(degree ?? "").split("·")[0].trim();
  const score = String(gpa ?? "").split("/")[0].trim();
  if (!field) return "Education";
  return score ? `${field}, GPA ${score}` : field;
}
