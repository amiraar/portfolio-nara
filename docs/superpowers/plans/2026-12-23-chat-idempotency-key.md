# Chat Idempotency Key Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `POST /api/chat` idempotent on `clientTempId`, and give the chat widget a Retry button that re-sends with the same key.

**Architecture:**
- Two nullable columns on `Message`:
  - `clientTempId`, unique per conversation;
  - `replyToId`, a unique self-relation to the visitor message a reply answers.
- The route looks up the key before rate limiting and replays the stored result.
- The widget keeps a failed send on screen and retries with the same id.

**Tech Stack:** Next.js 16 route handler, Prisma 5.22 / PostgreSQL, React 19, Vitest + Testing Library.

**Spec:** docs/superpowers/specs/2026-12-23-chat-idempotency-key-design.md

## Global Constraints

- Replay window: a stored message with no reply, in `ai` mode, is "in progress" for 2 minutes. During that time the route returns 409 with `Retry-After: 5`.
- Replays and in-progress replies use no rate-limit quota, call Gemini 0 times, and send 0 Pusher events.
- Requests without a valid `clientTempId` behave exactly as before.
- Production schema change: the owner runs `npm run db:push` before deploy. Put this in the PR body.

## Review Focus

- Two concurrent first sends with the same key: one succeeds, the other gets 409 (P2002). There must never be a 500.
- A key from another visitor's conversation must not replay that conversation. The lookup is scoped by conversationId, and ownership is checked.
- A reply row created without `replyToId` (the human-mode or fallback path) must not break replay.
- Retention deletes (`deleteVisitorData`) still work with the self-relation, because `onDelete` is SetNull.
- Retry after dismissing the banner must not re-send.

---

### Task 1: Schema

**Files:** Modify `prisma/schema.prisma`.

- [ ] Add `clientTempId String?`, `replyToId String? @unique`, the relation pair `replyTo`/`reply` named `"MessageReply"` with `onDelete: SetNull`, and `@@unique([conversationId, clientTempId])`.
- [ ] Run `npx prisma validate`. Expected: valid.
- [ ] Run `npx prisma generate`. Expected: OK.
- [ ] Run `npx prisma migrate diff --from-schema-datamodel <main schema> --to-schema-datamodel prisma/schema.prisma --script`. Expected: only ADD COLUMN ×2, two unique indexes, and one FK with ON DELETE SET NULL.

### Task 2: Route replay (TDD, `__tests__/chat.test.js`)

The tests cover these cases, in order:

1. A new key is saved: `message.create` data includes `clientTempId`, and the reply's create data includes `replyToId: <user msg id>`.
2. A stored key that has a reply replays: 200, the same ids, `replayed: true`, Gemini not called, rate limit not called, `message.create` not called, no emits.
3. A stored key with no reply, in `ai` mode, under 2 minutes old returns 409 with `Retry-After: 5` and does not call Gemini.
4. A stored key with no reply, 2 minutes or older, returns 200 with `aiReply: null` and `replayed: true`.
5. A stored key with no reply, in `human` mode, returns 200 with `aiReply: null`.
6. A key found in a conversation owned by another visitor returns 404 and does not replay.
7. P2002 on the user-message create returns 409 with `Retry-After: 5`.
8. No key: no lookup call, and the flow is unchanged.

Implementation steps:
- [ ] Write each test, watch it fail, implement, watch it pass.
- [ ] Run `npm test`. Expected: all green.

### Task 3: Widget Retry (TDD, new `__tests__/chatWidget.test.jsx`)

The tests cover these cases:

1. A network failure keeps the message marked "Not sent", and the Retry button re-POSTs the same `clientTempId` and content.
2. A 409 also offers Retry.
3. Dismissing the banner removes the message and stops the retry.
4. A 429 removes the message and shows the error, as before.

Implementation steps:
- [ ] Write each test, watch it fail, implement, watch it pass.
- [ ] Run `npm test`, lint, and `npm run test:e2e`. Expected: all green.
