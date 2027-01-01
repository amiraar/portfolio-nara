"use client";

import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";

export default function Footer() {
  const { data } = usePortfolioContent("education", PORTFOLIO_DEFAULTS.education);
  const links = [
    { label: "Privacy policy", href: "/privacy" },
    { label: "Email", href: data.email && `mailto:${data.email}` },
    { label: "LinkedIn", href: data.linkedin, external: true },
    { label: "GitHub", href: data.github, external: true },
  ].filter((link) => link.href);

  return (
    <footer className="ground-tomato">
      {/* The space below keeps the last line clear of the floating chat button. */}
      <div className="site-width pb-24">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-2 border-t border-border pt-5 text-base">
          <p>{data.footerCopy}</p>
          <ul className="flex flex-wrap gap-x-6">
            {links.map(({ label, href, external }) => (
              <li key={label}>
                <a
                  href={href}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="inline-flex min-h-[44px] items-center underline underline-offset-4 hover:text-accent"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
