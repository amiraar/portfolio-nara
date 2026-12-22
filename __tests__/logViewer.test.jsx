import { render, screen, fireEvent } from "@testing-library/react";
import { vi, describe, it, expect, afterEach } from "vitest";
import LogViewer from "@/components/dashboard/LogViewer";

const row = { id: "l1", at: "2026-12-01T10:00:00.000Z", source: "api/chat", message: "Boom", details: null };

function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
}

const okResponse = (body) => ({ ok: true, status: 200, json: async () => body });

afterEach(() => vi.unstubAllGlobals());

describe("LogViewer", () => {
  it("shows Loading on mount, then the fetched rows", async () => {
    const pending = deferred();
    vi.stubGlobal("fetch", vi.fn(() => pending.promise));
    render(<LogViewer />);

    expect(screen.getByRole("button", { name: "Loading…" })).toBeDisabled();
    pending.resolve(okResponse({ logs: [row] }));

    expect(await screen.findByText("Boom")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
  });

  it("reports a failed fetch", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })));
    render(<LogViewer />);
    expect(await screen.findByText(/Gagal memuat log/)).toBeInTheDocument();
  });

  it("clears the failure and shows Loading while refreshing", async () => {
    const retry = deferred();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
      .mockReturnValueOnce(retry.promise);
    vi.stubGlobal("fetch", fetchMock);
    render(<LogViewer />);
    fireEvent.click(await screen.findByRole("button", { name: "Refresh" }));

    expect(screen.queryByText(/Gagal memuat log/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Loading…" })).toBeDisabled();

    retry.resolve(okResponse({ logs: [row] }));
    expect(await screen.findByText("Boom")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
