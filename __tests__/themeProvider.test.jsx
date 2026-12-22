import { render, screen, fireEvent } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";
import { ThemeProvider, useTheme } from "@/components/ThemeProvider";

function ThemeProbe() {
  const { theme, toggle } = useTheme();
  return <button onClick={toggle}>{theme}</button>;
}

function stubPrefersLight(prefersLight) {
  vi.stubGlobal("matchMedia", vi.fn((query) => ({
    matches: prefersLight && query === "(prefers-color-scheme: light)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })));
}

const root = document.documentElement;
const metaThemeColor = () => document.querySelector("meta[name='theme-color']").getAttribute("content");

beforeEach(() => {
  localStorage.clear();
  root.className = "";
  document.head.innerHTML = '<meta name="theme-color" content="#0B0907">';
  stubPrefersLight(false);
});
afterEach(() => vi.unstubAllGlobals());

const renderProvider = () => render(<ThemeProvider><ThemeProbe /></ThemeProvider>);

describe("ThemeProvider", () => {
  it("applies the saved theme to <html> and the theme-color meta", () => {
    localStorage.setItem("nara-theme", "light");
    renderProvider();
    expect(screen.getByRole("button")).toHaveTextContent("light");
    expect(root).toHaveClass("light");
    expect(root).not.toHaveClass("dark");
    expect(metaThemeColor()).toBe("#FCF8EE");
  });

  it("follows the OS preference on a first visit and persists it", () => {
    stubPrefersLight(true);
    renderProvider();
    expect(screen.getByRole("button")).toHaveTextContent("light");
    expect(localStorage.getItem("nara-theme")).toBe("light");
  });

  it("defaults to dark when nothing is saved and the OS has no light preference", () => {
    renderProvider();
    expect(screen.getByRole("button")).toHaveTextContent("dark");
    expect(root).toHaveClass("dark");
    expect(metaThemeColor()).toBe("#0B0907");
  });

  it("toggle flips the theme, persists it and swaps the <html> class", () => {
    localStorage.setItem("nara-theme", "dark");
    renderProvider();
    fireEvent.click(screen.getByRole("button"));

    expect(screen.getByRole("button")).toHaveTextContent("light");
    expect(localStorage.getItem("nara-theme")).toBe("light");
    expect(root).toHaveClass("light");
    expect(root).not.toHaveClass("dark");
    expect(metaThemeColor()).toBe("#FCF8EE");

    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toHaveTextContent("dark");
    expect(localStorage.getItem("nara-theme")).toBe("dark");
  });

  it("hydrates with the server fallback, then switches to the saved theme", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    localStorage.setItem("nara-theme", "light");
    const ui = <ThemeProvider><ThemeProbe /></ThemeProvider>;
    const container = document.createElement("div");
    container.innerHTML = renderToString(ui);
    document.body.appendChild(container);
    expect(container).toHaveTextContent("dark");

    render(ui, { container, hydrate: true });

    expect(screen.getByRole("button")).toHaveTextContent("light");
    expect(root).toHaveClass("light");
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });
});
