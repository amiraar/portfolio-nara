/** lib/demos/schedule.js — a made-up programme whose funding can come late. Weeks count from 0. */

export const WEEKS = 14;
/** The event has to start by this week. */
export const AGREED_WEEK = 11;
const PLANNED_EVENT = 9;

/** @param {number} weeksLate */
export function planFor(weeksLate) {
  const funding = { start: 2, length: 3 + weeksLate };
  const prepare = { start: funding.start + funding.length, length: 3 };
  const event = { start: Math.max(PLANNED_EVENT, prepare.start + prepare.length), length: 1 };
  return { funding, prepare, event, spare: AGREED_WEEK - event.start };
}

export const weeks = (count) => `${count} ${count === 1 ? "week" : "weeks"}`;

/** @param {number} spare weeks between the event and the agreed date; below 0 is too late */
export function planMessage(spare) {
  if (spare >= 2) return `On track, with ${weeks(spare)} to spare`;
  if (spare > 0) return `Flag it now: only ${weeks(spare)} to spare`;
  if (spare === 0) return "Flag it now: no room left";
  return `Too late by ${weeks(-spare)}. This needed a flag earlier.`;
}
