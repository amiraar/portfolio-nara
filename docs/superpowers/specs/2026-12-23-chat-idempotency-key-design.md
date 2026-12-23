# Chat idempotency key — design

## Why

When a visitor sends the same message twice, it must be stored only once and Gemini must be called only once. Two things are at stake:

- duplicate rows in the owner's dashboard;
- Gemini's free-tier quota (5 requests per minute, 20 per day).

Today, if the network fails after the server has saved a message, the widget removes that message from the screen. The visitor then types it again, and the retype gets a new `clientTempId`. A server-side key alone therefore does not help; the widget must also re-send with the same key.

## Goals

- `POST /api/chat` treats `clientTempId` as an idempotency key, scoped per conversation.
- When a send fails, the widget offers a **Retry** button that re-sends the same content with the same `clientTempId`.

## Non-goals

- `POST /api/send` (owner replies).
- An `Idempotency-Key` header.
- A circuit breaker.

## Anti-goals

- A retry must not call Gemini again for a message that was already answered.
- A retry must not use up the visitor's rate-limit quota.

## Approaches

The user chose approach A.

- **A. Server key plus a Retry button that reuses the key.** This is the only option that covers the real failure: the network drops after the server has saved the message.
- **B. Server key only.** This protects only against other clients that retry. The widget never sends the same key twice, so it gets nothing from it.

## Behaviour

**Schema (`Message`):**
- `clientTempId String?` with `@@unique([conversationId, clientTempId])`. PostgreSQL treats NULLs as distinct, so requests without a key are unaffected.
- `replyToId String? @unique`, a self-relation that links Kaia's reply to the visitor message it answers.

**Route.** After the visitor is authenticated and the body validated, but before rate limiting, the route looks up a message with the same `(conversationId, clientTempId)` that belongs to this visitor:

| State | Response |
|---|---|
| Not found | Normal flow: rate limit, save the message (with the key), call Gemini, save the reply (with `replyToId`). |
| Found, has a reply | `200` with the same `message` and `aiReply`. No Gemini call, no Pusher emit, no rate-limit use. Includes `replayed: true`. |
| Found, no reply, conversation in `human` mode | `200` with `aiReply: null` and `replayed: true`. |
| Found, no reply, `ai` mode, less than 2 minutes old | `409` with `Retry-After: 5`. The first request is still running. |
| Found, no reply, `ai` mode, 2 minutes or older | `200` with `aiReply: null` and `replayed: true`. The first request died; Gemini is not called again. |
| A concurrent first request wins the unique constraint (Prisma `P2002`) | `409` with `Retry-After: 5`. |

Requests without a valid `clientTempId` keep today's behaviour.

**Widget:**
- When the network fails, or the server returns 5xx or 409:
  - the optimistic message stays on screen, marked "Not sent";
  - the error banner shows a **Retry** button, which re-sends the same content and `clientTempId`.
- Dismissing the banner removes the unsent message.
- Sending a new message while one is unsent discards the unsent one.
- 400, 404 and 429 keep today's behaviour: the message is removed and the error is shown.

## Constraints

- The schema reaches Neon only through `npm run db:push`; the build only runs `prisma generate`. The owner must run `db:push` against production **before** deploying this code. Until then, the route's queries would hit columns that do not exist.

## Left to the builder

- The exact wording of copy and banner layout, as long as the style matches the existing error banner.
