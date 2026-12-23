/**
 * __tests__/chatWidgetReset.test.jsx — Reset must end the session on the server.
 *
 * The visitor-token cookie is HttpOnly, so only the server can expire it. If
 * Reset only cleared localStorage, the next person to fill in the form on the
 * same browser would resume the previous visitor's thread.
 */

import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/pusherClient", () => ({
  getPusherClient: () => ({
    subscribe: () => ({ bind: () => {}, unbind: () => {} }),
    unsubscribe: () => {},
  }),
}));

import ChatWidget from "@/components/chat/ChatWidget";

const CONV_ID = "conv-1";
let fetchMock;

const json = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

beforeEach(() => {
  localStorage.setItem("nara_visitor", JSON.stringify({ conversationId: CONV_ID }));
  fetchMock = vi.fn(async (url, init) => {
    if (url === `/api/conversations/${CONV_ID}`) {
      return json(200, { conversation: { id: CONV_ID, mode: "ai", messages: [] } });
    }
    if (url === "/api/visitor" && init?.method === "DELETE") return json(200, { ok: true });
    return json(404, {});
  });
  vi.stubGlobal("fetch", fetchMock);
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("ChatWidget Reset", () => {
  it("asks the server to expire the session cookie and returns to the form", async () => {
    render(<ChatWidget />);
    act(() => {
      window.dispatchEvent(new Event("open_chat_widget"));
    });

    fireEvent.click(await screen.findByRole("button", { name: "Chat options" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/visitor", expect.objectContaining({ method: "DELETE" }))
    );
    expect(localStorage.getItem("nara_visitor")).toBeNull();
    expect(await screen.findByPlaceholderText("Your name")).toBeInTheDocument();
  });
});
