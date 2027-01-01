/**
 * lib/slips.js — the made-up budget requests in the hero, and the rule that
 * decides which stamp they get.
 */

/** Up to and including this amount, a request is approved. */
export const LIMIT = 2_000_000;

/** @typedef {{ id: number, title: string, amount: number }} Slip */

/** @type {Slip[]} */
export const SLIPS = [
  { id: 1041, title: "Team lunch, 12 people", amount: 960_000 },
  { id: 1042, title: "Workshop room", amount: 1_750_000 },
  { id: 1043, title: "Hotel for an offsite", amount: 4_200_000 },
  { id: 1044, title: "Printed name badges", amount: 320_000 },
  { id: 1045, title: "Projector rental", amount: 2_000_000 },
  { id: 1046, title: "Concert tickets", amount: 2_600_000 },
  { id: 1047, title: "Train to Semarang", amount: 540_000 },
  { id: 1048, title: "New office sofa", amount: 7_900_000 },
];

/** @param {number} amount */
export const rupiah = (amount) => `Rp ${amount.toLocaleString("en-US")}`;

/**
 * @param {number} amount
 * @param {boolean} loose DELIBERATELY WRONG when true: the bug "limit" of lib/escapedBugs.js
 * @returns {"approved" | "rejected"}
 */
export const decide = (amount, loose = false) => ((loose ? amount < LIMIT : amount <= LIMIT) ? "approved" : "rejected");

/**
 * What the last click did, in words.
 *
 * @param {Slip} slip
 * @param {boolean} stamped false when the click removed the stamp
 * @param {boolean} loose see `decide`
 */
export function slipMessage({ title, amount }, stamped, loose = false) {
  if (!stamped) return `${title}: stamp removed.`;
  if (decide(amount, loose) === "approved") return `${title}: approved, within the limit.`;
  return `${title}: rejected, ${rupiah(amount - LIMIT)} over the limit.`;
}
