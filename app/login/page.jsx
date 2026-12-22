/**
 * app/login/page.jsx — Owner login page.
 * Uses next-auth signIn with credentials provider.
 */

"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totp, setTotp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      totp,
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      // One generic message: never reveal which factor failed.
      setError("Invalid email, password, or 2FA code.");
      setTotp("");
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="font-display text-2xl font-medium text-text-primary">
            Nara <span className="text-accent">Dashboard</span>
          </h1>
          <p className="text-sm text-text-muted mt-2">Sign in to manage conversations</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono text-xs text-text-muted mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-sm text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors"
              placeholder="your@email.com"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-text-muted mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-sm text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors"
              placeholder="••••••••"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block font-mono text-xs text-text-muted mb-1.5">2FA code</label>
            {/* Required in production (enforced server-side); optional in dev without OWNER_TOTP_SECRET. */}
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              value={totp}
              onChange={(e) => setTotp(e.target.value.replace(/\D/g, ""))}
              className="w-full bg-surface border border-border rounded-lg px-4 py-3 text-sm text-text-primary placeholder-text-muted outline-none focus:border-accent transition-colors font-mono tracking-widest"
              placeholder="123456"
              disabled={loading}
            />
          </div>

          {error && (
            <p className="text-sm text-danger text-center">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-accent text-background font-medium text-sm rounded-lg py-3 hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {loading ? "Signing in..." : "Sign In →"}
          </button>
        </form>

        <p className="text-center text-xs text-text-muted mt-8">
          <Link href="/" className="hover:text-accent transition-colors">← Back to portfolio</Link>
        </p>
      </div>
    </div>
  );
}
