/**
 * components/chat/ChatWidget.jsx — Main chat widget: bubble + window + state machine.
 *
 * Behavior:
 * - Bubble appears after 3s delay with fade-in animation
 * - Tooltip "Chat with Kaia" shown before first click
 * - VisitorForm shown once; result cached in localStorage
 * - Realtime messages via Pusher Channels
 * - Typing indicator emitted as "kaia_typing" event
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { clsx } from "clsx";
import VisitorForm from "./VisitorForm";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import { getPusherClient } from "@/lib/pusherClient";

function createClientTempId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `tmp-${crypto.randomUUID()}`;
  }
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// Monotonically-increasing counter for ordering optimistic messages when
// their timestamp equals or is close to a server response timestamp.
let _insertOrderCounter = 0;

function getStableMessageKey(message, clientTempId) {
  const messageId = message?.id;
  if (messageId !== undefined && messageId !== null && String(messageId).trim()) {
    return `id:${String(messageId)}`;
  }

  const tempId =
    clientTempId ||
    message?.clientTempId ||
    message?.tempId ||
    null;

  if (typeof tempId === "string" && tempId.trim()) {
    return `temp:${tempId.trim()}`;
  }

  return null;
}

function mergeIncomingMessage(prev, incoming, clientTempId) {
  if (!incoming || typeof incoming !== "object") return prev;

  const incomingId = incoming?.id !== undefined && incoming?.id !== null
    ? String(incoming.id)
    : "";
  const normalizedTempId =
    typeof clientTempId === "string" && clientTempId.trim()
      ? clientTempId.trim()
      : typeof incoming?.clientTempId === "string" && incoming.clientTempId.trim()
        ? incoming.clientTempId.trim()
        : null;

  let withoutOptimistic = prev;
  if (normalizedTempId) {
    withoutOptimistic = prev.filter((m) => {
      const sameTemp =
        (typeof m.clientTempId === "string" && m.clientTempId === normalizedTempId) ||
        (typeof m.tempId === "string" && m.tempId === normalizedTempId) ||
        String(m.id || "") === normalizedTempId;
      return !sameTemp;
    });
  }

  const normalizedIncoming = normalizedTempId
    ? { ...incoming, clientTempId: normalizedTempId }
    : incoming;

  if (incomingId) {
    const existingIndex = withoutOptimistic.findIndex((m) => String(m.id || "") === incomingId);
    if (existingIndex >= 0) {
      return withoutOptimistic.map((m, idx) => (idx === existingIndex ? { ...m, ...normalizedIncoming } : m));
    }
  }

  if (normalizedTempId) {
    const existingTempIndex = withoutOptimistic.findIndex(
      (m) =>
        (typeof m.clientTempId === "string" && m.clientTempId === normalizedTempId) ||
        (typeof m.tempId === "string" && m.tempId === normalizedTempId)
    );
    if (existingTempIndex >= 0) {
      return withoutOptimistic.map((m, idx) => (idx === existingTempIndex ? { ...m, ...normalizedIncoming } : m));
    }
  }

  return [...withoutOptimistic, normalizedIncoming];
}

export default function ChatWidget() {
  /*
   * Valid widget transitions:
   * hidden -> bubble -> open
   * open -> bubble
   * bubble -> open
   */
  /** @type {["hidden"|"bubble"|"open"]} */
  const [widgetState, setWidgetState] = useState("hidden");
  const [hasSession, setHasSession] = useState(false);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  /** The message whose send failed and can be retried: { clientTempId, content } | null */
  const [failedSend, setFailedSend] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [sessionNotice, setSessionNotice] = useState(null);
  const handleSendRef = useRef(null);
  const widgetStateRef = useRef(widgetState);
  const seenEventKeysRef = useRef(new Set());
  // Cleared when a new_message arrives; auto-expires after 15s to avoid stuck indicators.
  const typingTimeoutRef = useRef(null);

  // Show bubble after 3 seconds, unless the visitor already opened the chat.
  useEffect(() => {
    const timer = setTimeout(() => setWidgetState((s) => (s === "hidden" ? "bubble" : s)), 3000);
    return () => clearTimeout(timer);
  }, []);

  // Listen for programmatic open from Hero CTA
  useEffect(() => {
    function onOpenRequest() {
      setWidgetState("open");
    }
    window.addEventListener("open_chat_widget", onOpenRequest);
    return () => window.removeEventListener("open_chat_widget", onOpenRequest);
  }, []);

  useEffect(() => {
    widgetStateRef.current = widgetState;
  }, [widgetState]);

  // Handle suggested message click from empty state with a stable listener.
  useEffect(() => {
    function onSuggested(e) {
      if (e.detail && typeof handleSendRef.current === "function") {
        handleSendRef.current(e.detail);
      }
    }
    window.addEventListener("kaia_suggested_message", onSuggested);
    return () => window.removeEventListener("kaia_suggested_message", onSuggested);
  }, []);

  // Check localStorage for existing session on mount
  useEffect(() => {
    const stored = localStorage.getItem("nara_visitor");
    if (stored) {
      (async () => {
        try {
          const { visitor: legacyVisitor, conversationId } = JSON.parse(stored);
          if (!conversationId) throw new Error("No conversation id stored");

          // Older versions also stored name/email (and a token) here. Rewrite the
          // entry so no personal data stays in browser storage.
          if (legacyVisitor) {
            localStorage.setItem("nara_visitor", JSON.stringify({ conversationId }));
          }
          setHasSession(true);

          // The HttpOnly visitor-token cookie proves identity. If it is gone
          // (expired or cleared), the endpoint returns 401 (or 404 when the
          // stored id is not theirs) and the visitor simply fills in the form again.
          try {
            const r = await fetch(`/api/conversations/${conversationId}`);
            if (r.status === 401 || r.status === 403 || r.status === 404) {
              localStorage.removeItem("nara_visitor");
              setHasSession(false);
              return;
            }
            const { conversation: c } = await r.json();
            if (c) {
              setConversation(c);
              setMessages(c.messages || []);
            }
          } catch (err) {
            console.error(err);
          }
        } catch {
          localStorage.removeItem("nara_visitor");
        }
      })();
    }
  }, []);

  // Set up Pusher listeners when conversation is available
  useEffect(() => {
    if (!conversation?.id) return;

    const pusher = getPusherClient();
    const channelName = `private-conversation-${conversation.id}`;
    const channel = pusher.subscribe(channelName);

    function rememberEvent(eventKey) {
      if (!eventKey) return false;
      if (seenEventKeysRef.current.has(eventKey)) return true;

      seenEventKeysRef.current.add(eventKey);
      if (seenEventKeysRef.current.size > 400) {
        const [firstKey] = seenEventKeysRef.current;
        if (firstKey) seenEventKeysRef.current.delete(firstKey);
      }
      return false;
    }

    function onNewMessage({ message, clientTempId, eventId, correlationId }) {
      const stableEventKey =
        (typeof eventId === "string" && eventId.trim()) ||
        getStableMessageKey(message, clientTempId);

      if (rememberEvent(stableEventKey)) {
        return;
      }

      setMessages((prev) => {
        return mergeIncomingMessage(prev, message, clientTempId);
      });
      clearTimeout(typingTimeoutRef.current);
      setIsTyping(false);

      if (correlationId) {
        console.info("[chatWidget] Realtime message received", {
          correlationId,
          eventId: eventId ?? null,
          messageId: message?.id ?? null,
          clientTempId: clientTempId ?? null,
        });
      }

      // Increment unread badge only when widget is closed
      if (widgetStateRef.current !== "open") {
        setUnreadCount((c) => c + 1);
      }
    }

    function onKaiaTyping({ correlationId }) {
      clearTimeout(typingTimeoutRef.current);
      setIsTyping(true);
      // Auto-clear after 15 s in case the follow-up new_message never arrives
      typingTimeoutRef.current = setTimeout(() => setIsTyping(false), 15_000);
      if (correlationId) {
        console.info("[chatWidget] Typing event received", { correlationId });
      }
    }

    function onSubscriptionError(error) {
      console.error("[chatWidget] Pusher subscription error", {
        conversationId: conversation.id,
        error,
      });
      setSendError("Live updates are having trouble. Your messages will still be sent.");
    }

    channel.bind("new_message", onNewMessage);
    channel.bind("kaia_typing", onKaiaTyping);
    channel.bind("pusher:subscription_error", onSubscriptionError);

    return () => {
      channel.unbind("new_message", onNewMessage);
      channel.unbind("kaia_typing", onKaiaTyping);
      channel.unbind("pusher:subscription_error", onSubscriptionError);
      pusher.unsubscribe(channelName);
      clearTimeout(typingTimeoutRef.current);
    };
  }, [conversation?.id]);

  /** Called when VisitorForm submits successfully */
  function handleVisitorSubmit(_visitor, conv) {
    setConversation(conv);
    setMessages(conv.messages || []);
    setHasSession(true);
    setSessionNotice(null);
  }

  /**
   * POST one visitor message. clientTempId is the idempotency key of
   * POST /api/chat, so a retry with the same id never stores or answers the
   * message twice. On a network error, 5xx or 409 (still in progress) the
   * message stays on screen as "Not sent" and can be retried; other errors
   * remove it.
   */
  const deliverMessage = useCallback(
    async (content, clientTempId) => {
      setSendError(null);
      setFailedSend(null);
      setSending(true);

      function markFailed(errorText) {
        setMessages((prev) =>
          prev.map((m) => (m.clientTempId === clientTempId ? { ...m, _failed: true } : m))
        );
        setFailedSend({ clientTempId, content });
        setSendError(errorText);
      }

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            conversationId: conversation.id,
            content,
            clientTempId,
          }),
        });

        // Token cookie missing or expired. Identity is never re-established
        // silently (that would also re-submit consent on the visitor's behalf):
        // return to the form so the visitor starts a new session explicitly.
        if (res.status === 401) {
          handleReset();
          setSessionNotice("Your chat session has ended. Fill in the form again to continue.");
          return;
        }

        const data = await res.json().catch(() => ({}));

        if (res.status === 409 || res.status >= 500) {
          markFailed("Your message wasn't sent. Tap Retry to send it again.");
          return;
        }

        if (!res.ok) {
          // Remove optimistic message and show error
          setMessages((prev) => prev.filter((m) => m.clientTempId !== clientTempId));
          setSendError(data.error ?? "Couldn't send your message. Please try again.");
          return;
        }

        if (data?.correlationId) {
          console.info("[chatWidget] Chat request completed", {
            correlationId: data.correlationId,
            assistantDelivered: Boolean(data?.realtime?.assistantDelivered),
            replayed: Boolean(data?.replayed),
          });
        }

        if (data.message) {
          setMessages((prev) => {
            return mergeIncomingMessage(prev, data.message, clientTempId);
          });
        }

        // Fallback for missing/delayed Pusher assistant event.
        if (data.aiReply) {
          setMessages((prev) => mergeIncomingMessage(prev, data.aiReply, null));
          setIsTyping(false);
        }
      } catch (err) {
        console.error("Send error:", err);
        markFailed("Couldn't send your message. Check your internet connection, then tap Retry.");
      } finally {
        setSending(false);
      }
    },
    [conversation?.id]
  );

  /** Send a new visitor message. An earlier unsent message is discarded. */
  const handleSend = useCallback(
    async (content) => {
      if (!conversation?.id || sending) return;

      if (failedSend) {
        setMessages((prev) => prev.filter((m) => m.clientTempId !== failedSend.clientTempId));
      }

      // Optimistic UI: add visitor message immediately
      const clientTempId = createClientTempId();
      const optimistic = {
        id: clientTempId,
        clientTempId,
        role: "user",
        content,
        timestamp: new Date().toISOString(),
        _insertOrder: ++_insertOrderCounter,
      };
      setMessages((prev) => [...prev, optimistic]);

      await deliverMessage(content, clientTempId);
    },
    [conversation?.id, sending, failedSend, deliverMessage]
  );

  /** Re-send the unsent message with its original clientTempId. */
  const handleRetry = useCallback(async () => {
    if (!conversation?.id || sending || !failedSend) return;
    const { clientTempId, content } = failedSend;
    setMessages((prev) =>
      prev.map((m) => (m.clientTempId === clientTempId ? { ...m, _failed: false } : m))
    );
    await deliverMessage(content, clientTempId);
  }, [conversation?.id, sending, failedSend, deliverMessage]);

  /** Close the error banner; an unsent message is discarded with it. */
  function dismissSendError() {
    if (failedSend) {
      setMessages((prev) => prev.filter((m) => m.clientTempId !== failedSend.clientTempId));
      setFailedSend(null);
    }
    setSendError(null);
  }

  useEffect(() => {
    handleSendRef.current = handleSend;
  }, [handleSend]);

  function openWidget() {
    setWidgetState("open");
    setUnreadCount(0);
  }

  function closeWidget() {
    setWidgetState("bubble");
    setShowResetConfirm(false);
  }

  function handleReset() {
    localStorage.removeItem("nara_visitor");
    setConversation(null);
    setMessages([]);
    setFailedSend(null);
    setHasSession(false);
    setUnreadCount(0);
    setShowResetConfirm(false);
  }

  /**
   * The Reset button: close the session on the server too. The visitor-token
   * cookie is HttpOnly, so only the server can expire it; otherwise the next
   * person to fill in the form on this browser resumes this visitor's thread.
   */
  async function handleCloseSession() {
    try {
      await fetch("/api/visitor", { method: "DELETE" });
    } catch (err) {
      console.error("Couldn't close the chat session on the server:", err);
    }
    handleReset();
  }

  /** Download a copy of the visitor's own data (UU PDP right of access). */
  async function handleDownloadData() {
    try {
      const res = await fetch("/api/visitor/me");
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "data-chat-kaia.json";
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setSendError("Couldn't download your data. Please try again.");
    }
    setShowResetConfirm(false);
  }

  /** Permanently delete the visitor's data and withdraw consent (UU PDP right to erasure). */
  async function handleDeleteData() {
    if (!window.confirm("Permanently delete your name, email, and all your conversations? This can't be undone.")) return;
    try {
      const res = await fetch("/api/visitor/me", { method: "DELETE" });
      if (!res.ok) throw new Error(String(res.status));
      handleReset();
      setSessionNotice("Your data has been deleted.");
    } catch {
      setSendError("Couldn't delete your data. Try again, or email the address in the Privacy Policy.");
      setShowResetConfirm(false);
    }
  }

  // --- Bubble ---
  if (widgetState === "hidden") return null;

  return (
    <>
      {/* Chat window — full-screen on mobile, floating on desktop */}
      {widgetState === "open" && (
        <div
          className="fixed z-50 bg-surface border border-border shadow-2xl flex flex-col overflow-hidden animate-slide-up font-sans
            inset-0 rounded-none
            sm:inset-auto sm:bottom-24 sm:right-5 sm:w-[360px] sm:max-w-[calc(100vw-20px)] sm:h-[520px] sm:max-h-[calc(100vh-120px)] sm:rounded-2xl"
          style={{ boxShadow: "0 20px 60px rgb(var(--color-bg) / 0.5), 0 0 0 1px rgb(var(--color-accent) / 0.1)" }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3.5 glass-card bg-gradient-to-r from-surface/80 via-surface/60 to-accent/10 flex-shrink-0">
            <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-accent to-accent-2 flex items-center justify-center">
              <span className="font-mono text-white text-sm">K</span>
              {/* Online dot */}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-success border-2 border-surface" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display text-sm font-medium text-text-primary leading-none">
                Kaia · AI Assistant
              </p>
              <p className="text-[11px] text-text-muted mt-0.5">Replies instantly</p>
            </div>
            {/* Reset conversation */}
            {hasSession && (
              <div className="relative">
                {showResetConfirm ? (
                  <div className="absolute right-0 top-8 z-10 bg-surface border border-border rounded-xl shadow-xl p-3 w-44">
                    <p className="text-[11px] text-text-muted mb-2 leading-snug">Close this chat session? Your history stays on the server; use &quot;Delete my data&quot; to remove it.</p>
                    <div className="flex gap-2">
                      <button onClick={handleCloseSession}
                        className="flex-1 text-[11px] font-mono bg-danger/15 text-danger border border-danger/20 rounded-lg py-1 hover:bg-danger/25 transition-colors">
                        Reset
                      </button>
                      <button onClick={() => setShowResetConfirm(false)}
                        className="flex-1 text-[11px] font-mono border border-border text-text-muted rounded-lg py-1 hover:border-accent/30 transition-colors">
                        Cancel
                      </button>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-border flex flex-col gap-1.5">
                      <button onClick={handleDownloadData}
                        className="text-left text-[11px] text-text-muted hover:text-accent transition-colors">
                        Download my data
                      </button>
                      <button onClick={handleDeleteData}
                        className="text-left text-[11px] text-danger/80 hover:text-danger transition-colors">
                        Delete my data
                      </button>
                    </div>
                  </div>
                ) : null}
                <button
                  onClick={() => setShowResetConfirm((v) => !v)}
                  className="w-7 h-7 rounded-lg hover:bg-border flex items-center justify-center transition-colors text-text-muted"
                  aria-label="Chat options"
                  title="Chat options"
                >
                  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                    <path d="M11.5 2A6 6 0 101 6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                    <path d="M1 3.5V6.5H4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            )}
            <button
              onClick={closeWidget}
              className="w-7 h-7 rounded-lg hover:bg-border flex items-center justify-center transition-colors flex-shrink-0 text-text-muted"
              aria-label="Close chat"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path
                  d="M1 1l10 10M11 1L1 11"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          {/* Body */}
          {hasSession && conversation ? (
            <>
              <MessageList messages={messages} isTyping={isTyping} />
              {sendError && (
                <div className="mx-3 mb-1 px-3 py-2 bg-danger/10 border border-danger/20 rounded-lg flex items-start justify-between gap-2">
                  <p className="text-[11px] text-danger leading-snug">{sendError}</p>
                  {failedSend && (
                    <button
                      onClick={handleRetry}
                      disabled={sending}
                      className="flex-shrink-0 text-[11px] font-medium text-danger underline underline-offset-2 hover:no-underline disabled:opacity-50"
                    >
                      Retry
                    </button>
                  )}
                  <button
                    onClick={dismissSendError}
                    className="flex-shrink-0 text-danger/60 hover:text-danger transition-colors"
                    aria-label="Dismiss error"
                  >
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
              )}
              <MessageInput onSend={handleSend} disabled={sending} />
            </>
          ) : (
            <>
              {sessionNotice && (
                <p className="mx-5 mt-4 -mb-1 px-3 py-2 text-[11px] text-text-muted bg-accent/6 border border-border rounded-lg leading-snug">
                  {sessionNotice}
                </p>
              )}
              <VisitorForm onSubmit={handleVisitorSubmit} />
            </>
          )}
        </div>
      )}

      {/* Floating bubble — hidden on mobile when chat is open */}
      <div className={clsx(
        "fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2",
        widgetState === "open" ? "hidden sm:flex" : "flex"
      )}>
        <button
          onClick={widgetState === "open" ? closeWidget : openWidget}
          className={clsx(
            "relative rounded-full flex items-center gap-3 bg-surface border border-border shadow-xl shadow-black/20 transition-all animate-fade-in",
            "hover:border-accent/40 hover:-translate-y-0.5",
            "w-12 h-12 p-0 justify-center sm:w-auto sm:h-auto sm:px-5 sm:py-3 sm:justify-start"
          )}
          aria-label={widgetState === "open" ? "Close chat" : "Open chat"}
        >
          <span className="hidden sm:inline-flex items-center justify-center">
            {unreadCount > 0 && widgetState !== "open" ? (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-success text-[10px] font-mono font-bold text-background flex items-center justify-center leading-none">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            ) : (
              <span className="w-2 h-2 bg-success rounded-full animate-pulse" />
            )}
          </span>
          <span className="hidden sm:inline-flex text-sm text-text-primary font-medium">
            Chat with Kaia
          </span>
          <span className="w-6 h-6 rounded-full bg-accent/20 flex items-center justify-center">
            <span className="text-accent text-[10px] font-mono">K</span>
          </span>
        </button>
      </div>
    </>
  );
}
