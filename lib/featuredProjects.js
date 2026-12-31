const FEATURED_FALLBACK = 4;

/**
 * Splits the project list into the ones shown in full and the ones listed below them.
 * Featured is the dashboard's `highlight` switch; when none is on, the first four are featured.
 *
 * @param {{ highlight?: boolean }[] | undefined} projects
 */
export function splitProjects(projects) {
  const all = projects ?? [];
  if (!all.some((p) => p.highlight)) {
    return { featured: all.slice(0, FEATURED_FALLBACK), others: all.slice(FEATURED_FALLBACK) };
  }
  return { featured: all.filter((p) => p.highlight), others: all.filter((p) => !p.highlight) };
}
