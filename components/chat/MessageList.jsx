/**
 * components/chat/MessageList.jsx — Renders all chat messages + typing indicator.
 * Handles role-based bubble styling: user (right), assistant/owner (left).
 */

"use client";

import { useEffect, useMemo, useRef } from "react";
import { format } from "date-fns";

/**
 * @param {{
 *   messages: Array<{ id: string, role: string, content: string, timestamp: string, _failed?: boolean }>,
 *   isTyping: boolean
 * }} props
 */
export default function MessageList({ messages, isTyping }) {
  const bottomRef = useRef(null);

  function getMessageTimeValue(message) {
    if (!message?.timestamp) return Number.NaN;
    const timeValue = new Date(message.timestamp).getTime();
    return Number.isNaN(timeValue) ? Number.NaN : timeValue;
  }

  const orderedMessages = useMemo(() => {
    return messages
      .map((message, index) => ({ message, index }))
      .sort((a, b) => {
        const aTime = getMessageTimeValue(a.message);
        const bTime = getMessageTimeValue(b.message);
        const aHasValidTime = Number.isFinite(aTime);
        const bHasValidTime = Number.isFinite(bTime);

        if (aHasValidTime && bHasValidTime && aTime !== bTime) {
          return aTime - bTime;
        }

        // For same timestamp: if one is an optimistic message with _insertOrder, use it.
        // This prevents clock-skew from reordering a just-sent message behind its
        // server-echoed confirmation when both carry the same millisecond timestamp.
        const aOrder = a.message?._insertOrder;
        const bOrder = b.message?._insertOrder;
        if (typeof aOrder === "number" && typeof bOrder === "number") {
          return aOrder - bOrder;
        }
        if (typeof aOrder === "number") return 1;  // optimistic messages go last in ties
        if (typeof bOrder === "number") return -1;

        // For same timestamp, keep user message before assistant/owner.
        const aRole = String(a.message?.role || "");
        const bRole = String(b.message?.role || "");
        if (aRole !== bRole) {
          if (aRole === "user") return -1;
          if (bRole === "user") return 1;
        }

        // Stable fallback order.
        return a.index - b.index;
      })
      .map(({ message }) => message);
  }, [messages]);

  function getMessageKey(message, index) {
    if (message?.id !== undefined && message?.id !== null && String(message.id).trim()) {
      return `id:${String(message.id)}`;
    }
    if (typeof message?.clientTempId === "string" && message.clientTempId.trim()) {
      return `temp:${message.clientTempId.trim()}`;
    }
    return `fallback:${index}`;
  }

  // Auto-scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 min-h-0">
      {messages.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-6 flex-1 py-8 text-center">
          <div>
            <p className="text-xl font-bold">Hi! I&apos;m Kaia 👋</p>
            <p className="mt-1 max-w-[260px] text-base leading-snug">
              What would you like to know about Amirul?
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            {["Ask about Amirul →", "Is he available? →"].map((q) => (
              <button
                key={q}
                onClick={() => {
                  const ev = new CustomEvent("kaia_suggested_message", { detail: q });
                  window.dispatchEvent(ev);
                }}
                className="min-h-[44px] rounded-full border border-text-primary px-4 text-base hover:bg-text-primary hover:text-background"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {orderedMessages.map((msg, index) => (
        <MessageBubble key={getMessageKey(msg, index)} message={msg} />
      ))}

      {/* Typing indicator */}
      {isTyping && (
        <div className="flex items-end gap-2">
          <Avatar letter="K" />
          <div className="rounded-[18px] bg-surface-2 px-4 py-3">
            <TypingDots />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const isOwner = message.role === "owner";
  const time = message.timestamp
    ? format(new Date(message.timestamp), "HH:mm")
    : "";

  if (isUser) {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="max-w-[80%] rounded-[18px] bg-accent px-4 py-2.5 text-background">
          <p className="text-base leading-normal [overflow-wrap:anywhere]">{message.content}</p>
        </div>
        {message._failed ? (
          <span className="text-sm font-bold text-danger">Not sent</span>
        ) : (
          <span className="text-sm text-text-muted">{time}</span>
        )}
      </div>
    );
  }

  return (
      <div className="flex items-end gap-2">
        {/* Avatar */}
        <Avatar letter={isOwner ? "A" : "K"} />
        <div className="flex flex-col gap-1 max-w-[80%]">
          {isOwner && (
            <span className="text-sm font-bold">Amirul</span>
          )}
          <div className="rounded-[18px] bg-surface-2 px-4 py-2.5">
            <p className="whitespace-pre-wrap text-base leading-normal [overflow-wrap:anywhere]">
              {message.content}
            </p>
          </div>
          <span className="text-sm text-text-muted">{time}</span>
        </div>
      </div>
  );
}

function Avatar({ letter }) {
  return (
    <span aria-hidden="true" className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-background">
      {letter}
    </span>
  );
}

function TypingDots() {
  return (
    <div className="flex gap-1 items-center h-4">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-2 w-2 rounded-full animate-pulse-dot bg-text-muted motion-reduce:animate-none"
          style={{ animationDelay: `${i * 0.16}s` }}
        />
      ))}
    </div>
  );
}
