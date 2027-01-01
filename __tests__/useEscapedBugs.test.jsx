// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

// The store keeps its state for as long as the page lives, so each test loads it anew.
let store;
beforeEach(async () => {
  vi.resetModules();
  localStorage.clear();
  store = await import("../components/portfolio/useEscapedBugs.js");
});

it("a demo is drawn again only when its own bug changes", () => {
  let drawn = 0;
  function Demo() {
    drawn += 1;
    return <p>{store.useLoose("limit") ? "loose" : "right"}</p>;
  }
  render(<Demo />);
  act(() => {
    store.dispatch({ type: "place", place: "slips", here: true });
    store.dispatch({ type: "place", place: "claim", here: true });
  });
  expect(drawn).toBe(1);
  act(() => store.dispatch({ type: "start" }));
  expect(screen.getByText("loose")).toBeInTheDocument();
  act(() => store.dispatch({ type: "report", place: "claim" }));
  expect(drawn).toBe(2);
  act(() => store.dispatch({ type: "report", place: "slips" }));
  expect(screen.getByText("right")).toBeInTheDocument();
});

it("remembers the caught bugs, and nothing else", () => {
  store.dispatch({ type: "start" });
  expect(localStorage.getItem("nara-escaped-bugs")).toBeNull();
  store.dispatch({ type: "report", place: "claim" });
  expect(localStorage.getItem("nara-escaped-bugs")).toBe('["reminder"]');
});
