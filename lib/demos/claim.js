/**
 * lib/demos/claim.js — a made-up reimbursement request over twenty days.
 * A claim holds the day being looked at and the days on which someone acted. What the
 * system did in between (reminders, overdue) follows from those.
 */

export const LAST_DAY = 20;
const EVENT_DAY = 8;
const APPROVER_REMINDERS = [3, 6];
/** The ones that go on after a decision, in the bug "reminder" */
const LOOSE_REMINDERS = [9, 12, 15, 18];
const RECEIPT_REMINDERS = [11, 14];
const RECEIPT_DUE = 16;
/** Without a decision by this day, a request is overdue. */
const DECISION_DUE = { ask: 8, pay: 14 };

/** @param {"ask" | "pay"} path ask first, or pay first and claim later */
export const newClaim = (path) => ({ path, day: 0, approve: null, reject: null, receipt: null });

/** Looks at another day. Going back in time undoes what was done after that day. */
export function setDay(claim, day) {
  const kept = (on) => (on !== null && on <= day ? on : null);
  return { ...claim, day, approve: kept(claim.approve), reject: kept(claim.reject), receipt: kept(claim.receipt) };
}

/** Acts today. Returns the same claim when that isn't possible. @param {"approve" | "reject" | "receipt"} action */
export const decide = (claim, action) => (claimView(claim).can[action] ? { ...claim, [action]: claim.day } : claim);

/**
 * @param {ReturnType<typeof newClaim>} claim
 * @param {boolean} loose DELIBERATELY WRONG when true: the bug "reminder" of lib/escapedBugs.js
 * @returns {{ status: string, log: [number, string][], can: { approve: boolean, reject: boolean, receipt: boolean } }}
 */
export function claimView({ path, day, approve, reject, receipt }, loose = false) {
  const ask = path === "ask";
  const decided = approve ?? reject;
  const due = DECISION_DUE[path];
  // What the system does on a day comes before what people do on it, so it stays in the log.
  const undecidedOn = (d) => decided === null || decided >= d;
  const missingOn = (d) => receipt === null || receipt >= d;

  const log = [[0, ask ? "Submitted, before the event" : "Submitted, with the receipt"]];
  for (const d of APPROVER_REMINDERS) if (loose || undecidedOn(d)) log.push([d, "Reminder to the approver"]);
  if (loose) for (const d of LOOSE_REMINDERS) if (!undecidedOn(d)) log.push([d, "Reminder to the approver"]);
  if (ask && reject === null) log.push([EVENT_DAY, "The event takes place"]);
  if (undecidedOn(due)) log.push([due, "No decision in time: marked overdue"]);
  if (reject !== null) log.push([reject, "Rejected"]);
  if (approve !== null) log.push([approve, ask ? "Approved, funds released" : "Approved, paid back"]);
  if (ask && approve !== null) {
    for (const d of RECEIPT_REMINDERS) {
      if (missingOn(d)) log.push([d, "Reminder: the receipt is missing"]);
    }
    if (missingOn(RECEIPT_DUE)) log.push([RECEIPT_DUE, "Still no receipt: marked overdue"]);
    if (receipt !== null) log.push([receipt, "Receipt added"]);
  }

  const open = decided === null && day < due;
  return {
    status: statusOf(),
    // sort() keeps the order above for entries on the same day
    log: log.filter(([d]) => d <= day).sort(([a], [b]) => a - b),
    can: { approve: open, reject: open, receipt: ask && approve !== null && receipt === null && day >= EVENT_DAY },
  };

  function statusOf() {
    if (reject !== null) return "Rejected";
    if (approve === null) return open ? "Submitted" : "Overdue";
    if (!ask || receipt !== null) return "Completed";
    return day >= RECEIPT_DUE ? "Overdue" : "Approved";
  }
}
