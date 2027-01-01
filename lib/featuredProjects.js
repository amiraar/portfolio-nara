import { demoFor } from "@/lib/projectDemos";

const FEATURED_FALLBACK = 4;

/**
 * Splits the project list into the ones with a panel of their own and the ones in the grid below.
 * Featured is the dashboard's `highlight` switch. When none is on, up to four are featured:
 * first those with something to try, then the others, each in list order.
 *
 * @param {{ name?: string, highlight?: boolean }[] | undefined} projects
 */
export function splitProjects(projects) {
  const all = projects ?? [];
  let featured = all.filter((p) => p.highlight);
  if (!featured.length) {
    const withDemo = all.filter(demoFor);
    const without = all.filter((p) => !demoFor(p));
    featured = [...withDemo, ...without].slice(0, FEATURED_FALLBACK);
  }
  return { featured, others: all.filter((p) => !featured.includes(p)) };
}
