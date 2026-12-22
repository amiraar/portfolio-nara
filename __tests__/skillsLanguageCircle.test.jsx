import { render, act } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

let skillsData;
vi.mock("@/lib/usePortfolioContent", () => ({
  usePortfolioContent: () => ({ data: skillsData }),
}));
vi.mock("@/components/shared/Reveal", () => ({
  default: ({ children }) => <div>{children}</div>,
}));

import Skills from "@/components/portfolio/Skills";

const CIRCUMFERENCE = 157;
const offsetFor = (pct) => String(CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE);

let frames;
beforeEach(() => {
  frames = new Map();
  let id = 0;
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
    id += 1;
    frames.set(id, cb);
    return id;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation((fid) => frames.delete(fid));
});
afterEach(() => vi.restoreAllMocks());

function flushFrames() {
  act(() => {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach((cb) => cb(0));
  });
}

function progressRing(container) {
  return container.querySelector("circle[stroke-dasharray]");
}

function dataWith(pct) {
  return { skills: {}, stats: [], languages: [{ name: "English", level: "Fluent", pct }] };
}

describe("LanguageCircle progress ring", () => {
  it("starts empty and fills to pct on the next frame", () => {
    skillsData = dataWith(90);
    const { container } = render(<Skills />);
    expect(progressRing(container)).toHaveAttribute("stroke-dashoffset", offsetFor(0));
    flushFrames();
    expect(progressRing(container)).toHaveAttribute("stroke-dashoffset", offsetFor(90));
  });

  it("replays from empty when pct changes", () => {
    skillsData = dataWith(90);
    const { container, rerender } = render(<Skills />);
    flushFrames();

    skillsData = dataWith(40);
    rerender(<Skills />);
    expect(progressRing(container)).toHaveAttribute("stroke-dashoffset", offsetFor(0));
    flushFrames();
    expect(progressRing(container)).toHaveAttribute("stroke-dashoffset", offsetFor(40));
  });
});
