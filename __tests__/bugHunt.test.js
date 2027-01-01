import { describe, it, expect } from "vitest";
import { BUGS, huntReducer, initialHunt, knownBugs } from "@/lib/bugHunt";

const hunt = (...events) => events.reduce(huntReducer, initialHunt());
const pick = (id) => ({ type: "pick", id });
const five = { search: "a", promo: "b", photo: "c", email: "d", link: "e" };
const scan = [{ type: "scanStart" }, { type: "scanDone", run: 1, hits: five }];

describe("bug hunt", () => {
  it("has seven bugs", () => {
    expect(BUGS.map((bug) => bug.id)).toEqual(["search", "promo", "photo", "soldout", "total", "email", "link"]);
  });

  it("opens the bug just found and marks a fine part", () => {
    expect(hunt(pick("total"))).toMatchObject({ openId: "total", say: "Caught: The total is wrong." });
    expect(hunt(pick("price"))).toMatchObject({ wrong: { price: true }, openId: null, say: "That part is fine." });
    expect(hunt(pick("total"), pick("total")).say).toBe("You already caught that one.");
  });

  it("says how many bugs still need a person", () => {
    expect(hunt(...scan)).toMatchObject({
      say: "The scanner found 5. 2 more need a person. Can you see them?",
      openId: null,
    });
    expect(hunt(pick("total"), ...scan).say).toBe("The scanner found 5. 1 more needs a person. Can you see it?");
    expect(hunt(pick("total"), pick("soldout"), ...scan).say).toBe("The scanner found 5. You caught the 2 it can’t see.");
  });

  it("asks for nothing more when every bug is already listed", () => {
    const again = hunt(...scan, { type: "reveal" }, ...scan);
    expect(again.say).toBe("The scanner found 5. All 7 are listed.");
  });

  it("ignores clicks while scanning", () => {
    const scanning = hunt({ type: "scanStart" });
    expect(scanning.say).toBe("Scanning…");
    expect(huntReducer(scanning, pick("total"))).toBe(scanning);
  });

  it("ignores a scan that finishes after Start over", () => {
    const clean = hunt({ type: "scanStart" }, { type: "restart" });
    expect(huntReducer(clean, { type: "scanDone", run: 1, hits: five })).toBe(clean);
  });

  it("names who found each known bug", () => {
    const done = hunt(pick("total"), pick("search"), ...scan, { type: "reveal" });
    expect(done.say).toBe("Those are all 7.");
    expect(Object.fromEntries(knownBugs(done).map((bug) => [bug.id, bug.who]))).toEqual({
      search: "You + scanner",
      promo: "Scanner",
      photo: "Scanner",
      soldout: "Missed",
      total: "You",
      email: "Scanner",
      link: "Scanner",
    });
    expect(knownBugs(initialHunt())).toEqual([]);
  });

  it("shows the scanner's own note when it found the bug", () => {
    const notes = Object.fromEntries(knownBugs(hunt(pick("total"), ...scan)).map((bug) => [bug.id, bug.note]));
    expect(notes).toMatchObject({ promo: "b", total: "2 × Rp 25,000 is Rp 50,000" });
  });
});
