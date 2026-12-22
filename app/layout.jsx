/**
 * app/layout.jsx — Root layout: sets metadata, fonts, and wraps app with SessionProvider.
 */

import "./globals.css";
import { headers } from "next/headers";
import NextAuthSessionProvider from "@/components/SessionProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { validateGeminiConfig } from "@/lib/gemini";

if (process.env.NODE_ENV !== "test") {
  validateGeminiConfig();
  if (!process.env.NEXTAUTH_SECRET) {
    throw new Error(
      "[auth] NEXTAUTH_SECRET environment variable is not set. " +
      "Set it in your .env file to a long random string."
    );
  }
}

/** @type {import('next').Metadata} */
export const metadata = {
  title: "Amirul — Software Developer",
  description:
    "Portfolio of Mohammad Amirul Kurniawan Putranto — backend developer and QA automation engineer based in Yogyakarta, building internal business tools and the automated tests that check them.",
  openGraph: {
    title: "Amirul — Software Developer",
    description: "Backend Developer · QA Automation · Yogyakarta",
    type: "website",
  },
};

export default async function RootLayout({ children }) {
  // Per-request CSP nonce set by proxy.js. Reading headers() also opts every
  // route into dynamic rendering, which nonce-based CSP requires.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="en" className="scroll-smooth dark">
      <head>
        {/* Anti-flash: apply saved theme before first paint */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=localStorage.getItem('nara-theme');var p=t==='light'||t==='dark'?t:(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.classList.remove('light','dark');document.documentElement.classList.add(p);})();`,
          }}
        />
        {/* Preconnect for Google Fonts (loaded via globals.css @import) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;0,9..144,700;1,9..144,400;1,9..144,500&family=Inter:wght@300;400;500&family=JetBrains+Mono:wght@400;500&display=swap"
        />
        <meta name="theme-color" content="#0B0907" />
        {/* Motion renders entrance/reveal start states (opacity 0) into the HTML;
            without JavaScript nothing animates them in, so show them as-is. */}
        <noscript>
          <style>{"[data-hero-item],[data-reveal-section]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
      </head>
      <body className="bg-background text-text-primary font-sans antialiased">
        <NextAuthSessionProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </NextAuthSessionProvider>
      </body>
    </html>
  );
}
