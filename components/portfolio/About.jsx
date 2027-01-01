"use client";

import Image from "next/image";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import Section from "@/components/shared/Section";
import outdoorPhoto from "@/public/profile/outdoor.webp";

export default function About() {
  const { data } = usePortfolioContent("about", PORTFOLIO_DEFAULTS.about);
  const info = data.info ?? [];

  return (
    <Section id="about" ground="cream" title="Who checks the slips">
      <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div>
          <h3 className="subhead text-[clamp(30px,3.6vw,48px)]">
            {data.heading}
            {data.headingAccent ? ` ${data.headingAccent}` : null}
          </h3>
          {info.length > 0 ? (
            <dl className="mt-8">
              {info.map((row) => (
                <div key={row.label} className="grid gap-x-6 gap-y-1 border-t border-border py-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
                  <dt className="font-bold">{row.label}</dt>
                  <dd>{row.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>

        <div>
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
            className="mt-10 h-auto w-[240px] rounded-[18px]"
          />
        </div>
      </div>
    </Section>
  );
}
