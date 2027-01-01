/**
 * components/chat/VisitorForm.jsx — Collect visitor name + email before chat starts.
 * Shown only once; subsequent visits resume via the stored conversation id + HttpOnly cookie.
 */

"use client";

import { useState } from "react";

/**
 * @param {{ onSubmit: (visitor: object, conversation: object) => void }} props
 */
export default function VisitorForm({ onSubmit }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState("");

  /** Validate any valid email address (not restricted to Gmail). */
  function isValidEmail(value) {
    return /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/.test(value.trim());
  }

  function validateName(val) {
    if (!val.trim()) return "Please enter your name.";
    if (val.trim().length < 2) return "Please enter at least 2 characters.";
    return "";
  }

  function validateEmail(val) {
    if (!val.trim()) return "Please enter your email.";
    if (!isValidEmail(val)) return "Please enter a valid email address.";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const ne = validateName(name);
    const ee = validateEmail(email);
    const ce = consent ? "" : "Please tick the consent box to continue.";
    setNameError(ne);
    setEmailError(ee);
    setConsentError(ce);
    if (ne || ee || ce) return;

    setLoading(true);
    try {
      const res = await fetch("/api/visitor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), consent: true }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start chat");

      // Persist only the conversation id — no name/email (PII) in browser storage.
      // Identity is proven by the HttpOnly visitor-token cookie.
      localStorage.setItem(
        "nara_visitor",
        JSON.stringify({ conversationId: data.conversation.id })
      );

      onSubmit(data.visitor, data.conversation);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 overflow-y-auto p-5">
      <div>
        <p className="text-xl font-bold leading-snug">
          Hi! I&apos;m Kaia 👋
        </p>
        <p className="mt-1 text-base">
          Tell me a little about yourself first.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        {/* Name field */}
        <div className="flex flex-col gap-1">
          <label htmlFor="visitor-name" className="text-base font-bold">Name</label>
          <div className="relative">
            <input
              id="visitor-name"
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => { setName(e.target.value); if (nameError) setNameError(validateName(e.target.value)); }}
              onBlur={(e) => setNameError(validateName(e.target.value))}
              className={`min-h-[48px] w-full rounded-[10px] border bg-background px-3 text-base text-text-primary placeholder-text-muted ${
                nameError ? "border-danger" : "border-text-primary"
              }`}
              disabled={loading}
              autoFocus
              maxLength={60}
            />
            {name.length > 0 && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 bg-background pl-2 font-mono text-sm text-text-muted">
                {name.length}/60
              </span>
            )}
          </div>
          {nameError && <p className="text-sm text-danger">{nameError}</p>}
        </div>

        {/* Email field */}
        <div className="flex flex-col gap-1">
          <label htmlFor="visitor-email" className="text-base font-bold">Email</label>
          <input
            id="visitor-email"
            type="email"
            placeholder="Your email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); if (emailError) setEmailError(validateEmail(e.target.value)); }}
            onBlur={(e) => setEmailError(validateEmail(e.target.value))}
            className={`min-h-[48px] w-full rounded-[10px] border bg-background px-3 text-base text-text-primary placeholder-text-muted ${
              emailError ? "border-danger" : "border-text-primary"
            }`}
            disabled={loading}
            autoComplete="email"
          />
          {emailError && <p className="text-sm text-danger">{emailError}</p>}
        </div>

        {/* Consent (UU PDP): explicit, never pre-checked */}
        <div className="flex flex-col gap-1">
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-snug">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => { setConsent(e.target.checked); if (e.target.checked) setConsentError(""); }}
              disabled={loading}
              className="mt-0.5 h-5 w-5 flex-shrink-0 accent-accent"
            />
            <span>
              I agree that my name, email, and chat messages are stored so I can get a reply, and are
              deleted automatically 90 days after my last activity. Messages are processed by Google
              Gemini; Google may use them to improve its products and human reviewers may read them, so
              don&apos;t share personal or sensitive information. Details in the{" "}
              <a href="/privacy" target="_blank" rel="noopener" className="text-accent underline underline-offset-2">
                Privacy Policy
              </a>
              .
            </span>
          </label>
          {consentError && <p className="text-sm text-danger">{consentError}</p>}
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-[10px] border border-danger px-3 py-2">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="flex-shrink-0 text-danger">
              <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.4"/>
              <path d="M6 4v3M6 8.5v.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <p className="text-sm text-danger">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !consent}
          className="btn w-full gap-2 bg-accent text-background hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <svg className="animate-spin text-background" width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.3"/>
                <path d="M7 1.5A5.5 5.5 0 0112.5 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              Connecting...
            </>
          ) : "Start chat →"}
        </button>
      </form>

      <p className="text-sm text-text-muted">
        Your email is only used to reply to you.{" "}
        Any email provider works.
      </p>
    </div>
  );
}
