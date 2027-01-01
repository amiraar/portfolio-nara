import { it, expect } from "vitest";
import { SLIPS, decide, rupiah, slipMessage } from "../lib/slips.js";

const slip = (title) => SLIPS.find((s) => s.title === title);

it("approves up to and including the limit", () => {
  expect(decide(1_999_999)).toBe("approved");
  expect(decide(2_000_000)).toBe("approved");
  expect(decide(2_000_001)).toBe("rejected");
});
it("says why", () => {
  expect(slipMessage(slip("Workshop room"), true)).toBe("Workshop room: approved, within the limit.");
  expect(slipMessage(slip("Hotel for an offsite"), true)).toBe("Hotel for an offsite: rejected, Rp 2,200,000 over the limit.");
  expect(slipMessage(slip("Workshop room"), false)).toBe("Workshop room: stamp removed.");
});
it("writes amounts like the rest of the page", () => expect(rupiah(960000)).toBe("Rp 960,000"));
it("has both outcomes and unique ids", () => {
  expect(new Set(SLIPS.map((s) => decide(s.amount)))).toEqual(new Set(["approved", "rejected"]));
  expect(new Set(SLIPS.map((s) => s.id)).size).toBe(SLIPS.length);
});
