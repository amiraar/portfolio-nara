/** lib/projectText.js — what the project cards and the case-study dialog say about a project. */

export function linkLabel(url) {
  if (/figma\.com/i.test(url)) return "View in Figma";
  if (/github\.com/i.test(url)) return "View on GitHub";
  return "Visit project";
}

/** "Web App · Internal Tool · SoftwareSeni", without a company that only repeats the type. */
export function originOf(project) {
  const type = project.type ?? "";
  const company = project.company ?? "";
  const repeats = type.toLowerCase().includes(company.toLowerCase());
  return [type, repeats ? "" : company].filter(Boolean).join(" · ");
}

/**
 * The case study, or null when it has no text. The dashboard saves an empty one
 * as soon as a case-study field has been touched.
 */
export function caseStudyOf({ caseStudy }) {
  if (!caseStudy) return null;
  const { problem, approach, result } = caseStudy;
  return problem || approach?.length || result ? caseStudy : null;
}
