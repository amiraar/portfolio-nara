/**
 * lib/roleDemos.js — which demo belongs to an Experience entry: same company, and a role that
 * contains `role`. Like the certificates, it survives small wording edits in the dashboard.
 */
const ROLES = [
  { id: "systems", company: "softwareseni", role: "developer" },
  { id: "staff", company: "softwareseni", role: "bootcamp" },
  { id: "compare", company: "rsu mitra paramedika", role: "designer" },
  { id: "schedule", company: "lazismu yogyakarta", role: "project manager" },
  { id: "scores", company: "ahmad dahlan university", role: "lab assistant" },
];

/**
 * @param {{ company?: string, role?: string }} exp
 * @returns {"systems" | "staff" | "compare" | "schedule" | "scores" | null}
 */
export function roleDemoFor(exp) {
  const company = (exp.company ?? "").toLowerCase();
  const role = (exp.role ?? "").toLowerCase();
  return ROLES.find((entry) => entry.company === company && role.includes(entry.role))?.id ?? null;
}
