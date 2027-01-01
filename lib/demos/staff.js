/** lib/demos/staff.js — made-up people for the skills search of the bootcamp project. */

export const SKILLS = ["Laravel", "Vue", "MySQL", "Figma", "Research"];

export const PEOPLE = [
  { name: "Ayu", skills: ["Laravel", "Vue", "Figma"] },
  { name: "Bagas", skills: ["Laravel", "MySQL"] },
  { name: "Citra", skills: ["Figma", "Research"] },
  { name: "Dimas", skills: ["Vue", "MySQL"] },
  { name: "Eka", skills: ["Laravel", "Research"] },
  { name: "Fajar", skills: ["MySQL", "Figma"] },
  { name: "Gita", skills: ["Vue", "Research"] },
  { name: "Hadi", skills: ["Laravel", "Vue", "MySQL"] },
];

/** The row that an earlier search left behind, in the bug "filter" */
const LEFT_OVER = "Citra";

/**
 * People who know every one of `skills` and whose name isn't in `deleted`.
 *
 * @param {string[]} skills
 * @param {string[]} deleted
 * @param {boolean} loose DELIBERATELY WRONG when true: the bug "filter" of lib/escapedBugs.js
 */
export const peopleWith = (skills, deleted, loose = false) =>
  PEOPLE.filter(
    (person) =>
      !deleted.includes(person.name) &&
      ((loose && person.name === LEFT_OVER) || skills.every((skill) => person.skills.includes(skill)))
  );
