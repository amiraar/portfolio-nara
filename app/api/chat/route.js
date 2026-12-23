/**
 * app/api/chat/route.js — Handle inbound visitor messages.
 * POST { conversationId, content, clientTempId? } → saves message, calls Gemini if mode="ai"
 * Emits Pusher events for realtime delivery.
 *
 * Idempotency: a valid clientTempId is the idempotency key, unique per
 * conversation. Re-sending a key replays the stored result (no Gemini call,
 * no rate-limit use, no realtime events), or returns 409 while the first send
 * is still waiting for Kaia. See docs/superpowers/specs/2026-12-23-chat-idempotency-key-design.md.
 *
 * Security:
 *  - Rate limit: 10 messages per minute per conversationId (fallback to IP).
 *  - Input validation: message must be a string of 1–1000 characters (stored verbatim; React escapes on render).
 *  - Graceful Gemini fallback: returns a helpful message if the AI is down.
 */

import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import prisma from "@/lib/prisma";
import { logError } from "@/lib/logger";
import { getKaiaReply } from "@/lib/gemini";
import { checkMultiRateLimit } from "@/lib/rateLimit";
import pusher, { emitConversationEvent } from "@/lib/pusher";
import {
  findVisitorByToken,
  getClientIP,
  touchConversation,
  PUBLIC_VISITOR_SELECT,
} from "@/lib/apiRouteUtils";

/** Maximum allowed message length (characters). */
const MAX_CONTENT_LENGTH = 1000;

/** Messages per IP per day across all visitor identities. */
const CHAT_IP_DAILY_LIMIT = 30;

/** Fallback reply shown to visitors when Gemini is unavailable. */
const AI_FALLBACK_MESSAGE =
  process.env.AI_FALLBACK_MESSAGE ??
  "Sorry, Kaia is unavailable right now. Please email Amirul directly at amrlkurniawn19@gmail.com.";

function getCorrelationId(req) {
  // Always generate server-side — never trust the client-supplied header for
  // logging integrity. Ignoring it prevents log injection via newlines/ANSI codes.
  return randomUUID();
}

function normalizeClientTempId(value) {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  if (!normalized || normalized.length > 120) return null;
  if (!/^[a-zA-Z0-9:_-]+$/.test(normalized)) return null;
  return normalized;
}

/**
 * An unanswered AI-mode send younger than this is treated as still in progress.
 * After it, the first request is assumed to have died: the send is replayed
 * without a reply rather than calling Gemini a second time.
 */
const REPLAY_IN_PROGRESS_MS = 2 * 60 * 1000;
/** Seconds a client should wait before retrying an in-progress send. */
const IN_PROGRESS_RETRY_AFTER_SEC = 5;

/** Prisma error code for a unique-constraint violation. */
const PRISMA_UNIQUE_VIOLATION = "P2002";

function inProgressResponse(correlationId) {
  return withCorrelation(NextResponse.json(
    { error: "This message is still being processed. Please retry shortly." },
    { status: 409, headers: { "Retry-After": String(IN_PROGRESS_RETRY_AFTER_SEC) } }
  ), correlationId);
}

function withCorrelation(response, correlationId) {
  response.headers.set("X-Correlation-Id", correlationId);
  return response;
}

/**
 * Persist a visitor chat message and optional AI reply.
 * @param {Request} req
 * @returns {Promise<import("next/server").NextResponse>}
 */
export async function POST(req) {
  const correlationId = getCorrelationId(req);
  const startedAt = Date.now();

  try {
    const body = await req.json();
    const { conversationId, content, clientTempId: rawClientTempId } = body;
    const clientTempId = normalizeClientTempId(rawClientTempId);

    console.info("[chat] Incoming request", {
      correlationId,
      conversationId,
      hasClientTempId: Boolean(clientTempId),
    });

    // Type check first: a non-string value would throw on .trim() and surface as a 500.
    if (typeof conversationId !== "string" || typeof content !== "string" || !conversationId || !content.trim()) {
      return withCorrelation(NextResponse.json(
        { error: "conversationId and content are required" },
        { status: 400 }
      ), correlationId);
    }

    // --- Verify visitor identity via HttpOnly cookie (not request body) ---
    const visitorToken = req.cookies.get("visitor-token")?.value;
    console.info("[chat] Cookie validation", {
      correlationId,
      hasVisitorToken: Boolean(visitorToken),
    });

    if (!visitorToken) {
      return withCorrelation(NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ), correlationId);
    }

    // Resolve visitor from the server-issued token (hashed lookup, expiry enforced)
    const tokenOwner = await findVisitorByToken(visitorToken);
    console.info("[chat] Cookie owner lookup", {
      correlationId,
      resolved: Boolean(tokenOwner),
    });

    if (!tokenOwner) {
      return withCorrelation(NextResponse.json({ error: "Unauthorized" }, { status: 401 }), correlationId);
    }

    // --- Input length validation ---
    // Stored verbatim: output encoding is React's job (every renderer escapes
    // text; no dangerouslySetInnerHTML on messages). Stripping quotes here only
    // corrupted ordinary text such as "don't".
    const trimmed = content.trim();
    if (trimmed.length > MAX_CONTENT_LENGTH) {
      return withCorrelation(NextResponse.json(
        { error: `Message too long. Maximum ${MAX_CONTENT_LENGTH} characters allowed.` },
        { status: 400 }
      ), correlationId);
    }

    // --- Idempotency: replay a send this visitor already made with this key ---
    // Runs before rate limiting so a retry never spends quota.
    if (clientTempId) {
      const existing = await prisma.message.findUnique({
        where: { conversationId_clientTempId: { conversationId, clientTempId } },
        include: {
          reply: true,
          conversation: { select: { visitorId: true, mode: true } },
        },
      });

      if (existing) {
        // Same 404 as the ownership check below: never reveal another visitor's thread.
        if (existing.conversation.visitorId !== tokenOwner.id) {
          return withCorrelation(NextResponse.json({ error: "Conversation not found" }, { status: 404 }), correlationId);
        }

        const { reply, conversation: existingConversation, ...storedMessage } = existing;
        const ageMs = Date.now() - new Date(storedMessage.timestamp).getTime();
        if (!reply && existingConversation.mode === "ai" && ageMs < REPLAY_IN_PROGRESS_MS) {
          return inProgressResponse(correlationId);
        }

        console.info("[chat] Idempotent replay", { correlationId, conversationId, hasReply: Boolean(reply) });
        return withCorrelation(NextResponse.json({
          correlationId,
          message: storedMessage,
          aiReply: reply ?? null,
          replayed: true,
        }), correlationId);
      }
    }

    // --- Rate limiting ---
    // Keyed per-visitor globally (not per-conversation) to prevent limit bypass
    // via multiple conversations. Limits are conservative to protect Gemini free
    // tier quota (5 RPM / 20 RPD).
    const rateLimitKey = `visitor:${tokenOwner.id}`;
    const { allowed, remaining, retryAfter, limitedBy } = await checkMultiRateLimit(rateLimitKey, [
      { maxRequests: 4,  windowSec: 60,          scope: "chat:rpm" },  // 4/min  (Gemini free: 5 RPM)
      { maxRequests: 15, windowSec: 24 * 60 * 60, scope: "chat:rpd" }, // 15/day (Gemini free: 20 RPD)
    ]);

    // Per-IP daily ceiling: visitor limits alone can be multiplied by registering
    // many email addresses, each of which would get its own Gemini quota.
    const ipLimit = allowed
      ? await checkMultiRateLimit(`ip:${getClientIP(req)}`, [
          { maxRequests: CHAT_IP_DAILY_LIMIT, windowSec: 24 * 60 * 60, scope: "chat:ip-rpd" },
        ])
      : null;
    if (ipLimit && !ipLimit.allowed) {
      return withCorrelation(NextResponse.json(
        { error: "Daily message limit reached. Please try again tomorrow." },
        {
          status: 429,
          headers: {
            "Retry-After": String(ipLimit.retryAfter),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Window": "day",
          },
        }
      ), correlationId);
    }

    if (!allowed) {
      const isDaily = limitedBy === "chat:rpd";
      const errorMsg = isDaily
        ? `Daily message limit reached. Please try again tomorrow.`
        : `Too many messages. Please try again in ${retryAfter} seconds.`;
      return withCorrelation(NextResponse.json(
        { error: errorMsg },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
            "X-RateLimit-Limit": isDaily ? "15" : "4",
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Window": isDaily ? "day" : "minute",
          },
        }
      ), correlationId);
    }

    // Fetch conversation with the visitor's details
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        visitor: { select: PUBLIC_VISITOR_SELECT },
        messages: { orderBy: { timestamp: "asc" } },
      },
    });

    // --- Ownership check: return 404 whether the conversation is missing or not owned ---
    // Responding with 403 on ownership failure leaks that the ID exists (enumeration).
    if (!conversation || conversation.visitorId !== tokenOwner.id) {
      return withCorrelation(NextResponse.json({ error: "Conversation not found" }, { status: 404 }), correlationId);
    }

    const emittedKeys = new Set();
    async function emitOnce(emitKey, emitter) {
      if (emittedKeys.has(emitKey)) {
        console.warn("[chat] Duplicate emit blocked", {
          correlationId,
          conversationId,
          emitKey,
        });
        return false;
      }

      emittedKeys.add(emitKey);
      await emitter();
      return true;
    }

    /** Run a realtime emit; log and continue if it fails. */
    async function guardRealtime(type, emit) {
      try {
        await emit();
      } catch (emitError) {
        await logError("chat realtime emit", emitError, { correlationId, conversationId, type });
      }
    }

    // Save the visitor's message. With a key, a concurrent send of the same
    // key loses the unique constraint and is told to retry.
    let userMessage;
    try {
      userMessage = await prisma.message.create({
        data: {
          conversationId,
          role: "user",
          content: trimmed,
          ...(clientTempId ? { clientTempId } : {}),
        },
      });
    } catch (createError) {
      if (clientTempId && createError?.code === PRISMA_UNIQUE_VIOLATION) {
        return inProgressResponse(correlationId);
      }
      throw createError;
    }

    // Update conversation timestamp
    await touchConversation(conversationId);

    // Notify dashboard of the new visitor message in realtime. The message is
    // already saved, so a realtime failure must not fail the request: a 500
    // here would make the widget retry a send that can then only replay.
    await guardRealtime("user:new_message", () => emitOnce(`user:new_message:${userMessage.id}`, async () => {
      const eventId = randomUUID();
      await emitConversationEvent(conversationId, "new_message", {
        correlationId,
        eventId,
        conversationId,
        message: userMessage,
        clientTempId,
        visitor: conversation.visitor,
      });
      console.info("[chat] Realtime emitted", {
        correlationId,
        eventId,
        type: "user:new_message",
      });
    }));

    // If mode is "human", do not call Gemini — owner handles this
    if (conversation.mode === "human") {
      const res = NextResponse.json({ correlationId, message: userMessage, aiReply: null });
      res.headers.set("X-RateLimit-Remaining", String(remaining));
      return withCorrelation(res, correlationId);
    }

    // --- AI mode: call Kaia ---

    // Emit typing indicator to the visitor's conversation channel
    const typingEventId = randomUUID();
    await guardRealtime("assistant:typing", () => emitOnce(`assistant:typing:${conversationId}`, async () => {
      await pusher.trigger(
        `private-conversation-${conversationId}`,
        "kaia_typing",
        { correlationId, eventId: typingEventId, conversationId }
      );
      console.info("[chat] Realtime emitted", {
        correlationId,
        eventId: typingEventId,
        type: "assistant:typing",
      });
    }));

    // Build history (all previous messages, new one already in DB)
    const history = conversation.messages; // messages before the new one

    let replyText;
    try {
      replyText = await getKaiaReply(history, trimmed, { correlationId });
    } catch (aiError) {
      await logError("Kaia fallback triggered", aiError, {
        correlationId,
        conversationId,
        model: process.env.AI_MODEL ?? "unset",
        status: aiError?.status ?? aiError?.response?.status ?? "unknown",
        code: aiError?.code ?? "unknown",
      });
      replyText = AI_FALLBACK_MESSAGE;
    }

    // Save Kaia's reply
    const assistantMessage = await prisma.message.create({
      data: {
        conversationId,
        role: "assistant",
        content: replyText,
        replyToId: userMessage.id,
      },
    });

    // ChatWidget sends an optimistic message with a temporary id. If Pusher
    // arrives before the HTTP response, the client replaces the optimistic row
    // by optimistic id; once API data returns, duplicate-by-id guards keep the
    // final list stable without double-appending persisted messages.
    let assistantRealtimeDelivered = true;
    try {
      await emitOnce(`assistant:new_message:${assistantMessage.id}`, async () => {
        const eventId = randomUUID();
        await emitConversationEvent(conversationId, "new_message", {
          correlationId,
          eventId,
          conversationId,
          message: assistantMessage,
        });
        console.info("[chat] Realtime emitted", {
          correlationId,
          eventId,
          type: "assistant:new_message",
        });
      });
    } catch (emitError) {
      assistantRealtimeDelivered = false;
      await logError("chat realtime emit", emitError, {
        correlationId,
        conversationId,
        messageId: assistantMessage.id,
      });
    }

    console.info("[chat] Request completed", {
      correlationId,
      conversationId,
      assistantRealtimeDelivered,
      durationMs: Date.now() - startedAt,
    });

    const res = NextResponse.json({
      correlationId,
      message: userMessage,
      aiReply: assistantMessage,
      realtime: { assistantDelivered: assistantRealtimeDelivered },
    });
    res.headers.set("X-RateLimit-Remaining", String(remaining));
    return withCorrelation(res, correlationId);
  } catch (error) {
    await logError("POST /api/chat", error, { correlationId });
    return withCorrelation(NextResponse.json({ error: "Internal server error" }, { status: 500 }), correlationId);
  }
}
