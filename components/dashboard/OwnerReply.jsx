/**
 * components/dashboard/OwnerReply.jsx — Reply input for owner manual messages.
 * Only active when conversation mode is "human".
 */

"use client";

import { useState, useRef } from "react";

/**
 * @param {{
 *   conversationId: string,
 *   disabled?: boolean,
 *   onSent?: (message: any) => void,
 * }} props
 */
export default function OwnerReply({ conversationId, disabled = false, onSent }) {
  const [value, setValue] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef(null);

  async function handleSend() {
    const trimmed = value.trim();
    if (!trimmed || sending || disabled) return;

    const clientTempId = `owner-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const optimisticMessage = {
      id: null,
      clientTempId,
      role: "owner",
      content: trimmed,
      timestamp: new Date().toISOString(),
      pending: true,
    };

    setSending(true);
    setError("");
    setValue("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    onSent?.(optimisticMessage);
    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, content: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send");
      onSent?.({ ...data.message, clientTempId, pending: false });
    } catch (err) {
      onSent?.({ clientTempId, _remove: true });
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleInput(e) {
    setValue(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }

  if (disabled) {
    return (
      <div className="p-4 border-t border-border bg-surface/40">
        <p className="text-xs text-text-muted text-center italic">
          Kaia is handling this conversation. Click &quot;Takeover&quot; to reply manually.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 border-t border-border bg-surface flex-shrink-0">
      {error && (
        <p className="text-xs text-danger mb-2">{error}</p>
      )}
      <div className="flex items-end gap-2 bg-background rounded-xl border border-border px-3 py-2 focus-within:border-accent/40 transition-colors">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Reply as Amirul... (Enter to send)"
          disabled={sending}
          className="flex-1 bg-transparent text-sm text-text-primary placeholder-text-muted outline-none resize-none leading-relaxed disabled:opacity-50"
          style={{ height: "auto", maxHeight: "120px", overflowY: "auto" }}
        />
        <button
          onClick={handleSend}
          disabled={sending || !value.trim()}
          className="flex-shrink-0 w-8 h-8 rounded-lg bg-accent-2/80 hover:bg-accent-2 text-background flex items-center justify-center transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Send reply"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M13 1L1 5.5L6.5 7.5M13 1L8 13L6.5 7.5M13 1L6.5 7.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      <p className="text-[10px] text-text-muted mt-1.5">
        Replying as{" "}
        <span className="text-accent-2">Amirul</span> · visible to visitor in realtime
      </p>
    </div>
  );
}
