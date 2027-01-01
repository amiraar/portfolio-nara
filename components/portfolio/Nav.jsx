"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { useTheme } from "@/components/ThemeProvider";

/** `ground` names the section's colour, shown in full strength; Projects has the colours of its panels instead. */
const LINKS = [
  { id: "approve", label: "Play", ground: "green" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience", ground: "violet" },
  { id: "about", label: "About", ground: "cream" },
  { id: "skills", label: "Skills", ground: "night" },
  { id: "education", label: "Education", ground: "cream" },
  { id: "certificates", label: "Certificates", ground: "pink" },
];
const PANEL_COLOURS = "linear-gradient(90deg, #ff5233 25%, #00b871 0 50%, #ffb800 0 75%, #ff8ac4 0)";

/** The link that stands for a section. Both toys belong to "Play"; the hero and Contact have no link. */
const linkFor = (sectionId) => (sectionId === "bugs" ? "approve" : sectionId);

/** Id of the link for the section around the middle of the screen. */
function useCurrentLink() {
  const [current, setCurrent] = useState("");

  useEffect(() => {
    const sections = [...document.querySelectorAll("#main > section[id]")];
    // Entries only report changes, so remember which sections are in the band.
    const inBand = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) => (isIntersecting ? inBand.add(target) : inBand.delete(target)));
        const shown = sections.findLast((el) => inBand.has(el));
        if (shown) setCurrent(linkFor(shown.id));
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return current;
}

export default function Nav() {
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = useCurrentLink();

  // No `behavior`: the CSS decides, so reduced motion jumps instead of scrolling.
  function goTo(id) {
    document.getElementById(id)?.scrollIntoView();
    setMenuOpen(false);
  }

  const links = LINKS.map(({ id, label, ground }) => (
    <button
      key={id}
      type="button"
      onClick={() => goTo(id)}
      aria-current={current === id ? "true" : undefined}
      className={clsx(
        "flex min-h-[44px] items-center gap-3 text-left text-lg font-medium underline-offset-[5px] hover:underline",
        "lg:flex-col lg:items-stretch lg:justify-center lg:gap-0.5 lg:px-2.5 lg:text-[15px] lg:leading-snug",
        current === id ? "text-accent underline decoration-2" : "text-text-primary"
      )}
    >
      {/* The border is on its own element: a ground class changes the text colour too. */}
      <span
        aria-hidden="true"
        className={clsx(
          "h-5 w-5 flex-none overflow-hidden rounded-full border border-text-primary lg:w-auto",
          current === id ? "lg:h-2.5" : "lg:mt-1 lg:h-1.5"
        )}
      >
        <span
          data-swatch
          className={clsx("block h-full", ground && `ground-${ground}`)}
          style={ground ? { background: "var(--bright, rgb(var(--color-bg)))" } : { backgroundImage: PANEL_COLOURS }}
        />
      </span>
      {label}
    </button>
  ));

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-40 border-b border-border bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:z-[60] focus:bg-text-primary focus:px-4 focus:py-2.5 focus:text-base focus:font-bold focus:text-background"
      >
        Skip to content
      </a>

      <div className="site-width flex h-[calc(var(--nav-height)-1px)] items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => goTo("hero")}
          aria-label="Amirul, back to top"
          className="subhead min-h-[44px] text-2xl"
        >
          Amirul
        </button>

        <div className="hidden items-center lg:flex">{links}</div>

        <div className="-mr-2.5 flex items-center gap-1">
          <button
            type="button"
            onClick={toggle}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-11 w-11 items-center justify-center hover:text-accent"
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {theme === "dark" ? (
                <>
                  <circle cx="12" cy="12" r="5" />
                  <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                </>
              ) : (
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              )}
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="flex h-11 w-11 items-center justify-center lg:hidden"
          >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path d={menuOpen ? "M5 5l14 14M19 5L5 19" : "M3 6h18M3 12h18M3 18h18"} />
            </svg>
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!menuOpen}
        className="max-h-[calc(100dvh-var(--nav-height))] overflow-y-auto border-t border-border lg:hidden"
      >
        <div className="site-width flex flex-col py-3">{links}</div>
      </div>
    </nav>
  );
}
