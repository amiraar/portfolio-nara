/**
 * __tests__/chatWidget.test.jsx — ChatWidget send failures and the Retry button.
 *
 * A failed send (network error, 5xx, 409) stays on screen as "Not sent" and can
 * be retried with the same clientTempId, the idempotency key of POST /api/chat.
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

/** Queue of responses for POST /api/chat; each entry is a function returning a Response or throwing. */
let chatResponses;
let fetchMock;

const json = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });

function chatPosts() {
  return fetchMock.mock.calls
    .filter(([url, init]) => url === "/api/chat" && init?.method === "POST")
    .map(([, init]) => JSON.parse(init.body));
}

beforeEach(() => {
  chatResponses = [];
  localStorage.setItem("nara_visitor", JSON.stringify({ conversationId: CONV_ID }));
  fetchMock = vi.fn(async (url) => {
    if (url === `/api/conversations/${CONV_ID}`) {
      return json(200, { conversation: { id: CONV_ID, mode: "ai", messages: [] } });
    }
    if (url === "/api/chat") {
      const next = chatResponses.shift();
      if (!next) throw new Error("unexpected /api/chat call");
      return next();
    }
    return json(404, {});
  });
  vi.stubGlobal("fetch", fetchMock);
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

async function openAndSend(text) {
  render(<ChatWidget />);
  act(() => {
    window.dispatchEvent(new Event("open_chat_widget"));
  });
  const input = await screen.findByPlaceholderText("Type a message...");
  fireEvent.change(input, { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
}

const okReply = (body) => () =>
  json(200, {
    message: { id: "m-1", role: "user", content: body.content, clientTempId: body.clientTempId, timestamp: new Date().toISOString() },
    aiReply: { id: "m-2", role: "assistant", content: "Hi from Kaia", timestamp: new Date().toISOString() },
  });

describe("ChatWidget send failure", () => {
  it("keeps a message that failed on the network and retries it with the same clientTempId", async () => {
    chatResponses.push(() => {
      throw new TypeError("Failed to fetch");
    });
    await openAndSend("Hello there");

    expect(await screen.findByText("Not sent")).toBeInTheDocument();
    expect(screen.getByText("Hello there")).toBeInTheDocument();

    const [first] = chatPosts();
    chatResponses.push(() => okReply(first)());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Hi from Kaia")).toBeInTheDocument();
    const posts = chatPosts();
    expect(posts).toHaveLength(2);
    expect(posts[1]).toEqual({ conversationId: CONV_ID, content: "Hello there", clientTempId: first.clientTempId });
    expect(screen.queryByText("Not sent")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(screen.getAllByText("Hello there")).toHaveLength(1);
  });

  it("offers Retry when the server says the send is still in progress (409)", async () => {
    chatResponses.push(() => json(409, { error: "This message is still being processed. Please retry shortly." }));
    await openAndSend("Hello there");

    expect(await screen.findByRole("button", { name: "Retry" })).toBeInTheDocument();
    expect(screen.getByText("Not sent")).toBeInTheDocument();
  });

  it("offers Retry on a 5xx", async () => {
    chatResponses.push(() => json(500, { error: "Internal server error" }));
    await openAndSend("Hello there");

    expect(await screen.findByRole("button", { name: "Retry" })).toBeInTheDocument();
  });

  it("dismissing the error discards the unsent message and does not re-send", async () => {
    chatResponses.push(() => {
      throw new TypeError("Failed to fetch");
    });
    await openAndSend("Hello there");
    await screen.findByText("Not sent");

    fireEvent.click(screen.getByRole("button", { name: "Dismiss error" }));

    await waitFor(() => expect(screen.queryByText("Hello there")).not.toBeInTheDocument());
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(chatPosts()).toHaveLength(1);
  });

  it("sending a new message discards the unsent one", async () => {
    chatResponses.push(() => {
      throw new TypeError("Failed to fetch");
    });
    await openAndSend("First try");
    await screen.findByText("Not sent");

    chatResponses.push(() => okReply(chatPosts()[0])());
    fireEvent.change(screen.getByPlaceholderText("Type a message..."), { target: { value: "Second message" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(screen.queryByText("First try")).not.toBeInTheDocument());
    expect(screen.queryByText("Not sent")).not.toBeInTheDocument();
  });

  it("removes the message and shows the error on a 429, without Retry", async () => {
    chatResponses.push(() => json(429, { error: "Too many messages. Please try again in 30 seconds." }));
    await openAndSend("Hello there");

    expect(await screen.findByText("Too many messages. Please try again in 30 seconds.")).toBeInTheDocument();
    expect(screen.queryByText("Hello there")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });
});
