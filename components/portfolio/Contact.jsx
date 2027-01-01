"use client";

import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import ParcelLabel from "@/components/portfolio/ParcelLabel";
import Section from "@/components/shared/Section";

export default function Contact() {
  const { data } = usePortfolioContent("education", PORTFOLIO_DEFAULTS.education);

  return (
    <Section id="contact" ground="tomato" title={data.contactHeading || "Contact"}>
      <div className="grid gap-x-16 gap-y-10 lg:grid-cols-2">
        <div>
          {data.contactSubtext ? <p className="max-w-[30em] text-2xl leading-snug">{data.contactSubtext}</p> : null}
          <p className="mt-6 font-bold text-accent">Open to opportunities</p>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("open_chat_widget"))}
            className="btn mt-8 bg-text-primary text-background"
          >
            Chat with Kaia
          </button>
          <p className="mt-3 text-base">Kaia is an AI assistant that answers questions about my work.</p>
        </div>

        <dl>
          {data.email ? (
            <ContactRow label="Email" href={`mailto:${data.email}`}>
              {data.email}
            </ContactRow>
          ) : null}
          {data.linkedin ? (
            <ContactRow label="LinkedIn" href={data.linkedin} external>
              {data.linkedinLabel || "Profile"}
            </ContactRow>
          ) : null}
        </dl>
      </div>
      <ParcelLabel />
    </Section>
  );
}

function ContactRow({ label, href, external = false, children }) {
  return (
    <div className="border-t border-border py-5">
      <dt className="font-mono text-sm">{label}</dt>
      <dd className="mt-1 text-xl font-bold [overflow-wrap:anywhere]">
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="underline decoration-1 underline-offset-4 hover:decoration-[3px]"
        >
          {children}
        </a>
      </dd>
    </div>
  );
}
