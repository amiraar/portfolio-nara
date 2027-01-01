/**
 * lib/skillProjects.js — which projects used a skill. A project used it when one
 * of its tags has the skill's name, ignoring case.
 */

// Skills whose name differs from the tag that the projects use.
const OTHER_TAGS = { "Prisma ORM": ["Prisma"], Laravel: ["Laravel 12"] };

/**
 * @template {{ name: string, tags?: string[] | null }} Project
 * @param {string} skill
 * @param {Project[] | undefined} projects
 * @returns {Project[]} in list order
 */
export function projectsFor(skill, projects) {
  const wanted = [skill, ...(OTHER_TAGS[skill] ?? [])].map((tag) => tag.toLowerCase());
  return (projects ?? []).filter((project) => project.tags?.some((tag) => wanted.includes(tag.toLowerCase())));
}
