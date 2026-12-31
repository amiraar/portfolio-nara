/**
 * lib/approvalRace.js — the rule behind "Try to approve this twice".
 *
 * Two approvers decide on the same request. With the stage check on, the first
 * decision to arrive wins and the second is refused. With it off, the second
 * replaces the first and nobody is told. Pure functions: the component owns the
 * timers and sends an `arrive` event when a decision reaches the "server".
 *
 * @typedef {"approve" | "reject"} Action
 * @typedef {{ phase: "idle" | "sent" | "done", action?: Action, accepted?: boolean }} Person
 * @typedef {{
 *   round: number,
 *   checkOn: boolean,
 *   request: { stage: "waiting" | "approved" | "rejected", by: 0 | 1 | 2, lost: 0 | 1 },
 *   people: { 1: Person, 2: Person },
 *   log: string[],
 * }} Race
 */

/** Milliseconds each approver's decision takes to arrive. */
export const ARRIVAL_MS = { 1: 900, 2: 1500 };

const STAGE_AFTER = { approve: "approved", reject: "rejected" };
const capitalize = (word) => word[0].toUpperCase() + word.slice(1);

/** @returns {Race} */
function newRound(round, checkOn) {
  return {
    round,
    checkOn,
    request: { stage: "waiting", by: 0, lost: 0 },
    people: { 1: { phase: "idle" }, 2: { phase: "idle" } },
    log: [],
  };
}

/** @returns {Race} */
export function initialRace() {
  return newRound(1, true);
}

function send(race, id, action) {
  if (race.people[id].phase !== "idle") return race;
  return { ...race, people: { ...race.people, [id]: { phase: "sent", action } } };
}

function arrive(race, id) {
  const { action } = race.people[id];
  const { stage, by } = race.request;
  const first = stage === "waiting";
  const accepted = first || !race.checkOn;

  let entry;
  if (first) entry = `Approver ${id} got there first. The request is now ${STAGE_AFTER[action]}.`;
  else if (accepted) entry = `Approver ${id} arrived second and replaced approver ${by}’s decision. Nobody was told.`;
  else entry = `Approver ${id} arrived second. The request was already ${stage}, so the server refused.`;

  return {
    ...race,
    request: accepted ? { stage: STAGE_AFTER[action], by: id, lost: first ? 0 : 1 } : race.request,
    people: { ...race.people, [id]: { phase: "done", action, accepted } },
    log: [...race.log, entry],
  };
}

/**
 * @param {Race} race
 * @param {{ type: "send", id: 1 | 2, action: Action }
 *   | { type: "sendBoth" }
 *   | { type: "arrive", id: 1 | 2, round: number }
 *   | { type: "newRequest" }
 *   | { type: "toggleCheck" }} event
 * @returns {Race}
 */
export function raceReducer(race, event) {
  switch (event.type) {
    case "send":
      return send(race, event.id, event.action);
    case "sendBoth": {
      const untouched = race.people[1].phase === "idle" && race.people[2].phase === "idle";
      const start = untouched ? race : newRound(race.round + 1, race.checkOn);
      return send(send(start, 1, "approve"), 2, "reject");
    }
    case "arrive":
      // A decision from an earlier round must not touch the new request.
      if (event.round !== race.round || race.people[event.id].phase !== "sent") return race;
      return arrive(race, event.id);
    case "newRequest":
      return newRound(race.round + 1, race.checkOn);
    case "toggleCheck":
      return newRound(race.round + 1, !race.checkOn);
    default:
      return race;
  }
}

/**
 * @param {Race} race
 * @returns {"" | "Refused." | "Lost."}
 */
export function resultWord(race) {
  if (race.request.lost) return "Lost.";
  const refused = [1, 2].some((id) => race.people[id].phase === "done" && !race.people[id].accepted);
  return refused ? "Refused." : "";
}

/**
 * What one approver sees.
 * @param {Race} race
 * @param {1 | 2} id
 * @returns {{ title: string, note: string }}
 */
export function screenFor(race, id) {
  const { phase, action, accepted } = race.people[id];
  const { stage, by } = race.request;

  if (phase === "done") {
    if (!accepted) return { title: `Already ${stage}`, note: `Refused. Approver ${by} was first.` };
    if (by === id) return { title: capitalize(stage), note: "The server accepted it." };
    return { title: `You ${STAGE_AFTER[action]} this`, note: "This screen doesn’t know it was replaced." };
  }

  const title = "Waiting for approval";
  if (phase === "sent") return { title, note: "On its way to the server…" };
  if (stage !== "waiting") return { title, note: "This screen is out of date. Press a button anyway." };
  return { title, note: id === 1 ? "Faster connection." : "Slower connection." };
}
