import { render, screen, act, waitFor, fireEvent } from "@testing-library/react";
import { vi, it, expect, beforeEach, afterEach } from "vitest";

const handlers = {};
vi.mock("@/lib/pusherClient", () => ({
  getPusherClient: () => ({
    subscribe: () => ({ bind: (name, fn) => (handlers[name] = fn), unbind: () => {} }),
    unsubscribe: () => {},
  }),
}));

import ChatWidget from "@/components/chat/ChatWidget";

beforeEach(() => {
  localStorage.setItem("nara_visitor", JSON.stringify({ conversationId: "conv-1" }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ status: 200, ok: true, json: async () => ({ conversation: { id: "conv-1", mode: "ai", messages: [] } }) }))
  );
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("opening the chat from Contact marks the replies as read", async () => {
  render(<ChatWidget />);
  await waitFor(() => expect(handlers.new_message).toBeTypeOf("function"));
  const bubble = await screen.findByRole("button", { name: "Open chat with Kaia" }, { timeout: 4000 });
  act(() =>
    handlers.new_message({ message: { id: "m-9", role: "assistant", content: "New reply", timestamp: new Date().toISOString() } })
  );
  expect(bubble).toHaveTextContent("1");

  act(() => {
    window.dispatchEvent(new Event("open_chat_widget"));
  });
  fireEvent.click(screen.getByRole("button", { name: "Close chat" }));
  expect(screen.getByRole("button", { name: "Open chat with Kaia" })).not.toHaveTextContent("1");
});
