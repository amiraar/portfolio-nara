import { it, expect } from "vitest";
import { rolesTitle, educationTitle } from "../lib/sectionTitles.js";

it("counts the roles", () => {
  expect(rolesTitle([1, 2, 3, 4, 5])).toBe("Five roles so far");
  expect(rolesTitle([1, 2, 3, 4, 5, 6])).toBe("Six roles so far");
  expect(rolesTitle(Array(12).fill(1))).toBe("12 roles so far");
});

it("falls back to the plain label", () => {
  for (const items of [undefined, [], [1]]) expect(rolesTitle(items)).toBe("Experience");
});

it("names the degree and the GPA", () =>
  expect(educationTitle({ degree: "Informatics · S.Kom", gpa: "3.82 / 4.00" })).toBe("Informatics, GPA 3.82"));

it("leaves out what is missing", () => {
  expect(educationTitle({ degree: "Informatics · S.Kom" })).toBe("Informatics");
  expect(educationTitle({ gpa: "3.82 / 4.00" })).toBe("Education");
  expect(educationTitle({})).toBe("Education");
  expect(educationTitle({ degree: "Informatics", gpa: 3.82 })).toBe("Informatics, GPA 3.82");
});
