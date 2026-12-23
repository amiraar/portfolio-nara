/**
 * __tests__/chat.test.js — Integration tests for POST /api/chat
 *
 * The route under test authenticates visitors via an HttpOnly cookie,
 * validates input, applies rate limiting, saves messages, and calls
 * Gemini (or falls back to a static message when Gemini throws).
 *
 * All external I/O is mocked so these tests run without a live DB or API key.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Module mocks ─────────────────────────────────────────────────────────────

vi.mock("@/lib/prisma", () => ({
  default: {
    visitor: { findUnique: vi.fn() },
    conversation: { findUnique: vi.fn() },
    message: { create: vi.fn(), findUnique: vi.fn() },
  },
}));

vi.mock("@/lib/gemini", () => ({
  getKaiaReply: vi.fn(),
}));

vi.mock("@/lib/rateLimit", () => ({
  checkMultiRateLimit: vi.fn(),
}));

vi.mock("@/lib/pusher", () => ({
  default: { trigger: vi.fn() },
  emitConversationEvent: vi.fn(),
}));

vi.mock("@/lib/apiRouteUtils", () => ({
  // Token hashing/expiry is covered in apiRouteUtils.test.js; here the lookup
  // is delegated to the prisma mock so tests can control the resolved visitor.
  findVisitorByToken: vi.fn((token) => (token ? prisma.visitor.findUnique() : null)),
  touchConversation: vi.fn(),
  getClientIP: vi.fn(() => "127.0.0.1"),
  PUBLIC_VISITOR_SELECT: { id: true, name: true, email: true, createdAt: true },
}));

// ─── Imports (after mocks are registered) ─────────────────────────────────────

import prisma from "@/lib/prisma";
import { getKaiaReply } from "@/lib/gemini";
import { checkMultiRateLimit } from "@/lib/rateLimit";
import { emitConversationEvent } from "@/lib/pusher";
import pusher from "@/lib/pusher";
import { POST } from "../app/api/chat/route.js";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Build a minimal mock Request that satisfies what the chat route reads:
 *   req.json()           → body
 *   req.cookies.get(name) → { value } | undefined
 */
function makeRequest({ body, cookie = null } = {}) {
  return {
    json: () => Promise.resolve(body ?? {}),
    cookies: {
      get: (name) =>
        name === "visitor-token" && cookie ? { value: cookie } : undefined,
    },
  };
}

const VISITOR_TOKEN = "test-token-abc123";
const VISITOR_ID = "visitor-cuid";
const CONV_ID = "conv-cuid";

const MOCK_VISITOR = { id: VISITOR_ID, name: "Tester", email: "tester@example.com", token: VISITOR_TOKEN };
const MOCK_CONVERSATION = {
  id: CONV_ID,
  visitorId: VISITOR_ID,
  mode: "ai",
  status: "active",
  visitor: MOCK_VISITOR,
  messages: [],
};
const MOCK_SAVED_USER_MSG = { id: "msg-1", conversationId: CONV_ID, role: "user", content: "Hello" };
const MOCK_SAVED_ASSISTANT_MSG = { id: "msg-2", conversationId: CONV_ID, role: "assistant", content: "Hi there!" };

beforeEach(() => {
  vi.clearAllMocks();

  // Default happy-path stubs
  prisma.visitor.findUnique.mockResolvedValue(MOCK_VISITOR);
  prisma.conversation.findUnique.mockResolvedValue(MOCK_CONVERSATION);
  prisma.message.findUnique.mockResolvedValue(null);
  // mockReset: a test that consumes only one queued value (mode=human) must not
  // leak the other into the next test.
  prisma.message.create
    .mockReset()
    .mockResolvedValueOnce(MOCK_SAVED_USER_MSG)
    .mockResolvedValueOnce(MOCK_SAVED_ASSISTANT_MSG);

  checkMultiRateLimit.mockResolvedValue({ allowed: true, remaining: 3, retryAfter: 0, limitedBy: null });
  getKaiaReply.mockResolvedValue("Hi there!");
  emitConversationEvent.mockResolvedValue(undefined);
  pusher.trigger.mockResolvedValue(undefined);
});

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("POST /api/chat", () => {
  it("returns 200 with message and aiReply on the happy path (mode=ai)", async () => {
    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "Hello" },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.message).toMatchObject({ role: "user", content: "Hello" });
    expect(getKaiaReply).toHaveBeenCalledOnce();
  });

  it("returns 401 when visitor-token cookie is missing", async () => {
    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "Hello" },
      // no cookie
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 401 when visitor-token does not match any visitor", async () => {
    prisma.visitor.findUnique.mockResolvedValue(null);

    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "Hello" },
      cookie: "invalid-token",
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 404 when conversation does not exist", async () => {
    prisma.conversation.findUnique.mockResolvedValue(null);

    const req = makeRequest({
      body: { conversationId: "nonexistent-id", content: "Hello" },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it("returns 404 when conversation belongs to a different visitor", async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      ...MOCK_CONVERSATION,
      visitorId: "someone-else",
    });

    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "Hello" },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    expect(res.status).toBe(404);
  });

  it("returns 400 when content exceeds 1000 characters", async () => {
    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "x".repeat(1001) },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.error).toMatch(/too long/i);
  });

  it("returns 400 when content is whitespace only", async () => {
    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "   \n\t " },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 (not 500) for non-string content or conversationId", async () => {
    for (const body of [
      { conversationId: CONV_ID, content: 42 },
      { conversationId: { $ne: null }, content: "Hello" },
    ]) {
      const res = await POST(makeRequest({ body, cookie: VISITOR_TOKEN }));
      expect(res.status).toBe(400);
    }
  });

  it("stores message text verbatim, including quotes and angle brackets", async () => {
    const text = `Don't use <b>bold</b>, "quotes" are fine`;
    prisma.message.create.mockReset().mockImplementation(({ data }) => Promise.resolve({ id: "m", ...data }));

    const res = await POST(makeRequest({ body: { conversationId: CONV_ID, content: text }, cookie: VISITOR_TOKEN }));

    expect(res.status).toBe(200);
    expect(prisma.message.create.mock.calls[0][0].data.content).toBe(text);
  });

  it("returns 429 when rate limit is exceeded", async () => {
    checkMultiRateLimit.mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfter: 42,
      limitedBy: "chat:rpm",
    });

    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "Hello" },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(429);
    expect(data.error).toBeTruthy();
    expect(res.headers.get("Retry-After")).toBe("42");
  });

  it("falls back to AI_FALLBACK_MESSAGE when Gemini throws", async () => {
    getKaiaReply.mockRejectedValue(new Error("Gemini unavailable"));

    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "Hello" },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    // The assistant message content should be the fallback (not re-throw)
    expect(data.aiReply).toBeTruthy();
    // Gemini was attempted
    expect(getKaiaReply).toHaveBeenCalledOnce();
  });

  it("skips Gemini and returns aiReply=null when mode=human", async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      ...MOCK_CONVERSATION,
      mode: "human",
    });

    const req = makeRequest({
      body: { conversationId: CONV_ID, content: "Hello" },
      cookie: VISITOR_TOKEN,
    });

    const res = await POST(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.aiReply).toBeNull();
    expect(getKaiaReply).not.toHaveBeenCalled();
  });
});

// ─── Realtime failures ────────────────────────────────────────────────────────

describe("POST /api/chat realtime failures", () => {
  it("still answers with 200 and Kaia's reply when the visitor-message emit fails", async () => {
    emitConversationEvent.mockRejectedValueOnce(new Error("Pusher down"));

    const res = await POST(makeRequest({ body: { conversationId: CONV_ID, content: "Hello" }, cookie: VISITOR_TOKEN }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.aiReply).toMatchObject({ role: "assistant" });
    expect(getKaiaReply).toHaveBeenCalledOnce();
  });

  it("still answers with 200 and Kaia's reply when the typing indicator fails", async () => {
    pusher.trigger.mockRejectedValueOnce(new Error("Pusher down"));

    const res = await POST(makeRequest({ body: { conversationId: CONV_ID, content: "Hello" }, cookie: VISITOR_TOKEN }));
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.aiReply).toMatchObject({ role: "assistant" });
  });
});

// ─── Idempotency key (clientTempId) ───────────────────────────────────────────

describe("POST /api/chat idempotency key", () => {
  const KEY = "tmp-11111111-2222-3333-4444-555555555555";
  const keyedBody = { conversationId: CONV_ID, content: "Hello", clientTempId: KEY };

  /** A stored visitor message for KEY, as the route's lookup returns it. */
  function storedMessage({ reply = null, mode = "ai", visitorId = VISITOR_ID, ageMs = 0 } = {}) {
    return {
      ...MOCK_SAVED_USER_MSG,
      clientTempId: KEY,
      replyToId: null,
      timestamp: new Date(Date.now() - ageMs),
      reply,
      conversation: { visitorId, mode },
    };
  }

  const send = (body = keyedBody) => POST(makeRequest({ body, cookie: VISITOR_TOKEN }));

  it("stores the key on the visitor message and links Kaia's reply to it", async () => {
    const res = await send();

    expect(res.status).toBe(200);
    expect(prisma.message.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { conversationId_clientTempId: { conversationId: CONV_ID, clientTempId: KEY } },
      })
    );
    expect(prisma.message.create.mock.calls[0][0].data).toMatchObject({ role: "user", clientTempId: KEY });
    expect(prisma.message.create.mock.calls[1][0].data).toMatchObject({
      role: "assistant",
      replyToId: MOCK_SAVED_USER_MSG.id,
    });
  });

  it("replays a send that already has a reply, without Gemini, rate limit, writes or events", async () => {
    prisma.message.findUnique.mockResolvedValue(storedMessage({ reply: MOCK_SAVED_ASSISTANT_MSG }));

    const res = await send();
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.replayed).toBe(true);
    expect(data.message).toMatchObject({ id: "msg-1", role: "user", content: "Hello" });
    expect(data.message).not.toHaveProperty("reply");
    expect(data.message).not.toHaveProperty("conversation");
    expect(data.aiReply).toMatchObject({ id: "msg-2", role: "assistant" });
    expect(getKaiaReply).not.toHaveBeenCalled();
    expect(checkMultiRateLimit).not.toHaveBeenCalled();
    expect(prisma.message.create).not.toHaveBeenCalled();
    expect(emitConversationEvent).not.toHaveBeenCalled();
    expect(pusher.trigger).not.toHaveBeenCalled();
  });

  it("returns 409 with Retry-After while the first send is still waiting for Kaia", async () => {
    prisma.message.findUnique.mockResolvedValue(storedMessage({ ageMs: 10_000 }));

    const res = await send();

    expect(res.status).toBe(409);
    expect(res.headers.get("Retry-After")).toBe("5");
    expect(getKaiaReply).not.toHaveBeenCalled();
    expect(prisma.message.create).not.toHaveBeenCalled();
  });

  it("replays with aiReply=null once an unanswered send is 2 minutes old", async () => {
    prisma.message.findUnique.mockResolvedValue(storedMessage({ ageMs: 2 * 60 * 1000 }));

    const res = await send();
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.replayed).toBe(true);
    expect(data.aiReply).toBeNull();
    expect(getKaiaReply).not.toHaveBeenCalled();
    expect(prisma.message.create).not.toHaveBeenCalled();
  });

  it("replays with aiReply=null in human mode", async () => {
    prisma.message.findUnique.mockResolvedValue(storedMessage({ mode: "human" }));

    const res = await send();
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.replayed).toBe(true);
    expect(data.aiReply).toBeNull();
    expect(prisma.message.create).not.toHaveBeenCalled();
  });

  it("returns 404 and replays nothing when the key's conversation belongs to someone else", async () => {
    prisma.message.findUnique.mockResolvedValue(
      storedMessage({ reply: MOCK_SAVED_ASSISTANT_MSG, visitorId: "someone-else" })
    );

    const res = await send();
    const data = await res.json();

    expect(res.status).toBe(404);
    expect(data.aiReply).toBeUndefined();
    expect(prisma.message.create).not.toHaveBeenCalled();
  });

  it("returns 409 (not 500) when a concurrent send with the same key wins the unique constraint", async () => {
    const unique = Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
    prisma.message.create.mockReset().mockRejectedValueOnce(unique);

    const res = await send();

    expect(res.status).toBe(409);
    expect(res.headers.get("Retry-After")).toBe("5");
    expect(getKaiaReply).not.toHaveBeenCalled();
  });

  it("does not look up anything when no valid key is sent", async () => {
    for (const clientTempId of [undefined, "bad key with spaces"]) {
      vi.clearAllMocks();
      prisma.message.create
        .mockResolvedValueOnce(MOCK_SAVED_USER_MSG)
        .mockResolvedValueOnce(MOCK_SAVED_ASSISTANT_MSG);

      const res = await send({ conversationId: CONV_ID, content: "Hello", clientTempId });

      expect(res.status).toBe(200);
      expect(prisma.message.findUnique).not.toHaveBeenCalled();
      expect(prisma.message.create.mock.calls[0][0].data.clientTempId).toBeUndefined();
      expect(getKaiaReply).toHaveBeenCalledOnce();
    }
  });
});
