import { render, screen, fireEvent, act } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: { user: { name: "Owner", email: "owner@example.com" } }, status: "authenticated" }),
  signOut: vi.fn(),
}));
vi.mock("@/lib/pusherClient", () => ({
  getPusherClient: () => ({
    subscribe: () => ({ bind: () => {}, unbind: () => {} }),
    unsubscribe: () => {},
  }),
}));

import DashboardPage from "@/app/dashboard/page";

function deferred() {
  let resolve;
  const promise = new Promise((r) => { resolve = r; });
  return { promise, resolve };
}

const json = (body) => ({ ok: true, status: 200, json: async () => body });

const conversation = (id, name) => ({
  id,
  status: "active",
  mode: "ai",
  unreadCount: 0,
  updatedAt: "2026-12-01T10:00:00.000Z",
  createdAt: "2026-12-01T09:00:00.000Z",
  visitor: { name },
  messages: [],
});

const detail = (id, name, content) => ({
  conversation: {
    ...conversation(id, name),
    messages: [{ id: `${id}-m1`, role: "user", content, timestamp: "2026-12-01T10:00:00.000Z" }],
  },
});

let detailResponses;
let fetchMock;

beforeEach(() => {
  detailResponses = {};
  fetchMock = vi.fn((url) => {
    const path = String(url);
    if (path.startsWith("/api/conversations/")) {
      const id = path.slice("/api/conversations/".length);
      return detailResponses[id]?.promise ?? Promise.resolve(json({}));
    }
    if (path.startsWith("/api/conversations")) {
      return Promise.resolve(json({
        conversations: [conversation("a", "Alice"), conversation("b", "Bob")],
        nextCursor: null,
      }));
    }
    if (path === "/api/analytics") return Promise.resolve(json({ totalConversations: 2 }));
    return Promise.resolve(json({ data: [] }));
  });
  vi.stubGlobal("fetch", fetchMock);
  // jsdom has no scrollIntoView or matchMedia; ConversationDetail scrolls to
  // its last message and handleSelect checks the viewport width.
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
});
afterEach(() => vi.unstubAllGlobals());

const fetchedUrls = () => fetchMock.mock.calls.map(([url]) => String(url));

describe("DashboardPage conversations", () => {
  it("loads conversations and analytics once authenticated", async () => {
    render(<DashboardPage />);
    expect(await screen.findByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(fetchedUrls()).toContain("/api/conversations");
    expect(fetchedUrls()).toContain("/api/analytics");
  });

  it("shows the messages of the selected conversation", async () => {
    detailResponses.a = deferred();
    render(<DashboardPage />);
    fireEvent.click(await screen.findByText("Alice"));
    await act(async () => detailResponses.a.resolve(json(detail("a", "Alice", "Message from Alice"))));
    expect(await screen.findAllByText("Message from Alice")).not.toHaveLength(0);
  });

  it("ignores a late response for a conversation that is no longer selected", async () => {
    detailResponses.a = deferred();
    detailResponses.b = deferred();
    render(<DashboardPage />);

    fireEvent.click(await screen.findByText("Alice"));
    fireEvent.click(screen.getByText("Bob"));
    await act(async () => detailResponses.b.resolve(json(detail("b", "Bob", "Message from Bob"))));
    expect(await screen.findAllByText("Message from Bob")).not.toHaveLength(0);

    await act(async () => detailResponses.a.resolve(json(detail("a", "Alice", "Message from Alice"))));
    expect(screen.queryAllByText("Message from Bob")).not.toHaveLength(0);
    // Message text also appears as the list preview once merged, hence *AllBy*.
    expect(screen.queryAllByText("Message from Alice")).toHaveLength(0);
  });

  it("does not leave the skeleton on when the selected conversation is clicked again", async () => {
    detailResponses.a = deferred();
    render(<DashboardPage />);
    const aliceRow = () => screen.getByRole("button", { name: /Alice/ });

    fireEvent.click(await screen.findByText("Alice"));
    expect(screen.getByRole("status", { name: "Loading messages" })).toBeInTheDocument();
    await act(async () => {
      detailResponses.a.resolve(json({ conversation: { ...conversation("a", "Alice"), messages: [] } }));
    });
    expect(screen.queryByRole("status", { name: "Loading messages" })).not.toBeInTheDocument();

    fireEvent.click(aliceRow());
    await act(async () => {});
    expect(screen.queryByRole("status", { name: "Loading messages" })).not.toBeInTheDocument();
  });
});
