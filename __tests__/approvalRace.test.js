import { describe, it, expect, afterEach, vi } from "vitest";
import { initialRace, raceReducer, resultWord, screenFor } from "@/lib/approvalRace";
import { resultDelay } from "@/lib/resultDelay";

const play = (...events) => events.reduce(raceReducer, initialRace());
const both = [{ type: "sendBoth" }, { type: "arrive", id: 1, round: 1 }, { type: "arrive", id: 2, round: 1 }];

describe("approval race", () => {
  it("check on: refuses the second decision", () => {
    const race = play(...both);
    expect(race.request).toEqual({ stage: "approved", by: 1, lost: 0 });
    expect(resultWord(race)).toBe("Refused.");
    expect(screenFor(race, 1)).toEqual({ title: "Approved", note: "The server accepted it." });
    expect(screenFor(race, 2)).toEqual({ title: "Already approved", note: "Refused. Approver 1 was first." });
    expect(race.log).toEqual([
      "Approver 1 got there first. The request is now approved.",
      "Approver 2 arrived second. The request was already approved, so the server refused.",
    ]);
  });

  it("check off: replaces the first decision and loses it", () => {
    const race = play(
      { type: "toggleCheck" },
      { type: "sendBoth" },
      { type: "arrive", id: 1, round: 2 },
      { type: "arrive", id: 2, round: 2 }
    );
    expect(race.request).toEqual({ stage: "rejected", by: 2, lost: 1 });
    expect(resultWord(race)).toBe("Lost.");
    expect(screenFor(race, 1)).toEqual({ title: "You approved this", note: "This screen doesn’t know it was replaced." });
    expect(race.log[1]).toBe("Approver 2 arrived second and replaced approver 1’s decision. Nobody was told.");
  });

  it("has no result word until a second decision arrives", () => {
    expect(resultWord(initialRace())).toBe("");
    expect(resultWord(play(both[0], both[1]))).toBe("");
  });

  it("the later approver wins if they are the only one to have sent", () => {
    const race = play({ type: "send", id: 2, action: "reject" }, { type: "arrive", id: 2, round: 1 });
    expect(race.request).toEqual({ stage: "rejected", by: 2, lost: 0 });
    expect(screenFor(race, 1)).toEqual({
      title: "Waiting for approval",
      note: "This screen is out of date. Press a button anyway.",
    });
  });

  it("describes both screens before and while sending", () => {
    expect(screenFor(initialRace(), 1).note).toBe("Faster connection.");
    expect(screenFor(initialRace(), 2).note).toBe("Slower connection.");
    expect(screenFor(play(both[0]), 1)).toEqual({ title: "Waiting for approval", note: "On its way to the server…" });
  });

  it("ignores a second click from the same approver", () => {
    const once = play({ type: "send", id: 1, action: "approve" });
    expect(raceReducer(once, { type: "send", id: 1, action: "reject" })).toBe(once);
  });

  it("drops an arrival from an old round", () => {
    const fresh = play({ type: "sendBoth" }, { type: "newRequest" });
    expect(raceReducer(fresh, { type: "arrive", id: 1, round: 1 })).toBe(fresh);
  });

  it("sendBoth during a round starts a new one and keeps the switch", () => {
    const race = play({ type: "toggleCheck" }, { type: "sendBoth" }, { type: "sendBoth" });
    expect(race).toMatchObject({
      round: 3,
      checkOn: false,
      log: [],
      people: { 1: { phase: "sent", action: "approve" }, 2: { phase: "sent", action: "reject" } },
    });
  });
});

describe("resultDelay", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is short under reduced motion and unchanged otherwise", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    expect(resultDelay(1500)).toBe(120);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    expect(resultDelay(1500)).toBe(1500);
  });
});
