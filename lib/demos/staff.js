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

/** People who know every one of `skills` and whose name isn't in `deleted`. */
export const peopleWith = (skills, deleted) =>
  PEOPLE.filter((person) => !deleted.includes(person.name) && skills.every((skill) => person.skills.includes(skill)));
