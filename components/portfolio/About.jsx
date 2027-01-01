"use client";

import Image from "next/image";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import Section from "@/components/shared/Section";
import outdoorPhoto from "@/public/profile/outdoor.webp";
import portrait from "@/public/profile/portrait.webp";

export default function About() {
  const { data } = usePortfolioContent("about", PORTFOLIO_DEFAULTS.about);
  const info = data.info ?? [];

  return (
    // No padding below: the portrait stands on the section's lower edge.
    <Section id="about" ground="green" title="Who checks the slips" className="!pb-0">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-rows-[auto_auto_1fr]">
        <h3 className="subhead text-[clamp(30px,3.6vw,48px)]">
          {data.heading}
          {data.headingAccent ? <span className="text-accent"> {data.headingAccent}</span> : null}
        </h3>

        <div className="lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:pb-[clamp(56px,7vw,104px)]">
          <div className="max-w-[42em] space-y-5">
            {(data.paragraphs ?? []).map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          <Image
            src={outdoorPhoto}
            alt="Mohammad Amirul outdoors in a hiking jacket"
            placeholder="blur"
            sizes="240px"
            className="mt-10 h-auto w-[240px]"
          />
        </div>

        {info.length > 0 ? (
          <dl>
            {info.map((row) => (
              <div key={row.label} className="grid gap-x-6 gap-y-1 border-t border-border py-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
                <dt className="font-bold">{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {/* The photo is cut off on its right side, so on small screens it touches the screen edge. */}
        <Image
          src={portrait}
          alt="Mohammad Amirul Kurniawan Putranto at graduation"
          sizes="(min-width: 1024px) 440px, 90vw"
          className="-mr-[clamp(20px,5.5vw,80px)] ml-auto h-auto w-[88%] max-w-[440px] self-end lg:col-start-1 lg:row-start-3 lg:mx-0 lg:w-full"
        />
      </div>
    </Section>
  );
}
