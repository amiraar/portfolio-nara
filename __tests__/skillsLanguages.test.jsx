import { render, screen } from "@testing-library/react";
import { vi, describe, it, expect } from "vitest";

let skillsData;
vi.mock("@/lib/usePortfolioContent", () => ({
  usePortfolioContent: (section) => ({ data: section === "projects" ? [] : skillsData }),
}));
vi.mock("@/components/shared/Reveal", () => ({
  default: ({ children }) => <div>{children}</div>,
}));

import Skills from "@/components/portfolio/Skills";

describe("languages in Skills", () => {
  it("shows the level in words, without a percentage", () => {
    skillsData = { skills: {}, stats: [], languages: [{ name: "English", level: "Intermediate", pct: 65 }] };
    const { container } = render(<Skills />);
    expect(screen.getByText("English")).toBeInTheDocument();
    expect(screen.getByText("Intermediate")).toBeInTheDocument();
    expect(container.textContent).not.toContain("%");
  });

  it("renders a language that has no level", () => {
    skillsData = { languages: [{ name: "Deutsch" }] };
    render(<Skills />);
    expect(screen.getByText("Deutsch")).toBeInTheDocument();
  });
});
