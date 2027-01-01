/**
 * lib/skillProjects.js — which projects used a skill. A project used it when one
 * of its tags has the skill's name, ignoring case.
 */

// Skills whose name differs from the tag that the projects use.
const OTHER_TAGS = { "Prisma ORM": ["Prisma"], Laravel: ["Laravel 12"] };

const lower = (text) => String(text ?? "").toLowerCase();

/**
 * @template {{ name: string, tags?: string[] | null }} Project
 * @param {string} skill
 * @param {Project[] | undefined} projects
 * @returns {Project[]} in list order
 */
export function projectsFor(skill, projects) {
  const wanted = [skill, ...(OTHER_TAGS[skill] ?? [])].map(lower);
  return (projects ?? []).filter((project) => Array.isArray(project?.tags) && project.tags.some((tag) => wanted.includes(lower(tag))));
}
