import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, afterEach } from "vitest";
import ContentEditor from "@/components/dashboard/ContentEditor";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";

const NAME_PLACEHOLDER = "Mohammad Amirul Kurniawan Putranto";
const saved = { ...PORTFOLIO_DEFAULTS.hero, name: "Saved Name" };
const portfolioResponse = (content) => ({ ok: true, json: async () => ({ content }) });

afterEach(() => vi.unstubAllGlobals());

function renderHeroEditor(onDirtyChange = vi.fn()) {
  render(<ContentEditor section="hero" apiSection="hero" onDirtyChange={onDirtyChange} />);
  return onDirtyChange;
}

describe("ContentEditor loading", () => {
  it("disables the toolbar until the section loads, then shows its content", async () => {
    const fetchMock = vi.fn(async () => portfolioResponse(saved));
    vi.stubGlobal("fetch", fetchMock);
    renderHeroEditor();

    expect(screen.getByRole("button", { name: "Reset" })).toBeDisabled();
    expect(await screen.findByDisplayValue("Saved Name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeEnabled();
    expect(fetchMock).toHaveBeenCalledWith("/api/portfolio?section=hero");
  });

  it("falls back to the code defaults when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    renderHeroEditor();
    expect(await screen.findByDisplayValue(PORTFOLIO_DEFAULTS.hero.name)).toBeInTheDocument();
  });

  it("Reset refetches, drops unsaved edits and clears the dirty flag", async () => {
    const fetchMock = vi.fn(async () => portfolioResponse(saved));
    vi.stubGlobal("fetch", fetchMock);
    const onDirtyChange = renderHeroEditor();

    fireEvent.change(await screen.findByPlaceholderText(NAME_PLACEHOLDER), { target: { value: "Edited" } });
    expect(screen.getByText("● Unsaved changes")).toBeInTheDocument();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(await screen.findByDisplayValue("Saved Name")).toBeInTheDocument();
    expect(screen.queryByText("● Unsaved changes")).not.toBeInTheDocument();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
