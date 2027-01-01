/**
 * components/chat/MessageInput.jsx — Text input + send button for visitor messages.
 * Supports Enter to send (Shift+Enter for newline).
 * Enforces a 1000-character limit matching the server-side validation.
 */

"use client";

import { useState, useRef } from "react";

const MAX_LENGTH = 1000;
const WARN_THRESHOLD = 900; // show counter when approaching limit

/**
 * @param {{
 *   onSend: (content: string) => void,
 *   disabled?: boolean
 * }} props
 */
export default function MessageInput({ onSend, disabled = false }) {
  const [value, setValue] = useState("");
  const textareaRef = useRef(null);

  function handleSend() {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleInput(e) {
    const newValue = e.target.value.slice(0, MAX_LENGTH);
    setValue(newValue);
    // Auto-grow textarea
    const el = e.target;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }

  const remaining = MAX_LENGTH - value.length;
  const showCounter = value.length >= WARN_THRESHOLD;

  return (
    <div className="p-3 border-t border-border bg-surface">
      <div className="flex items-end gap-2 rounded-[18px] border border-text-primary bg-background py-1 pl-3 pr-1">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          disabled={disabled}
          maxLength={MAX_LENGTH}
          className="min-w-0 flex-1 resize-none self-center bg-transparent text-base leading-normal text-text-primary placeholder-text-muted disabled:opacity-50"
          style={{ height: "auto", maxHeight: "120px", overflowY: "auto" }}
        />
        <button
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-accent text-background hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-30"
          aria-label="Send message"
        >
          <svg width="18" height="18" viewBox="0 0 14 14" fill="none">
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
      <div className="flex items-center justify-between mt-1.5 px-0.5">
        <p className="text-sm text-text-muted">
          Powered by Kaia · AI Assistant
        </p>
        {showCounter && (
          <p className={`font-mono text-sm ${remaining <= 50 ? "text-danger" : "text-text-muted"}`}>
            {remaining}
          </p>
        )}
      </div>
    </div>
  );
}
