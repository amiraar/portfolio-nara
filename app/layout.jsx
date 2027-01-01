/**
 * app/layout.jsx — Root layout: sets metadata, fonts, and wraps app with SessionProvider.
 */

import "./globals.css";
import { Archivo, JetBrains_Mono } from "next/font/google";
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

// Self-hosted by next/font: the files are downloaded at build time and served
// from this site, so visitors' browsers never contact Google. tailwind.config.js
// maps font-display / font-sans / font-mono to these CSS variables.
// The width axis gives the headings their narrow cut (.headline in globals.css).
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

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
    <html
      lang="en"
      className={`dark ${archivo.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* Anti-flash: apply saved theme before first paint */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=localStorage.getItem('nara-theme');var p=t==='light'||t==='dark'?t:(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.classList.remove('light','dark');document.documentElement.classList.add(p);})();`,
          }}
        />
        <meta name="theme-color" content="#0B0907" />
        {/* Motion renders entrance/reveal start states (opacity 0) into the HTML;
            without JavaScript nothing animates them in, so show them as-is.
            The slips in the hero are then only a picture, and whatever can only be
            used with JavaScript (data-needs-js) is left out. */}
        <noscript>
          <style>{"[data-hero-item],[data-reveal-section]{opacity:1!important;transform:none!important}.slip-track,.tape-track{animation:none!important}[data-slip-controls],[data-needs-js]{display:none!important}#main>section{content-visibility:visible!important}"}</style>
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
