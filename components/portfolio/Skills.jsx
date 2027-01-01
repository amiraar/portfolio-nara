"use client";

import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import Section from "@/components/shared/Section";

export default function Skills() {
  const { data } = usePortfolioContent("skills", PORTFOLIO_DEFAULTS.skills);
  const groups = Object.entries(data.skills ?? {});
  const languages = data.languages ?? [];
  const stats = data.stats ?? [];

  return (
    <Section id="skills" ground="night" title="Pick a tool. See where I used it.">
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <dl>
          {groups.map(([category, items]) => (
            <div key={category} className="grid gap-x-6 gap-y-1 border-t border-border py-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <dt className="font-bold">{category}</dt>
              <dd>{(items ?? []).join(", ")}</dd>
            </div>
          ))}
        </dl>

        <div className="space-y-12">
          {languages.length > 0 ? (
            <div>
              <h3 className="subhead text-3xl">Languages</h3>
              <dl className="mt-4">
                {languages.map(({ name, level }) => (
                  <Row key={name} label={name} value={level} />
                ))}
              </dl>
            </div>
          ) : null}

          {stats.length > 0 ? (
            <div>
              <h3 className="subhead text-3xl">In numbers</h3>
              <dl className="mt-4">
                {stats.map(({ label, value }) => (
                  <Row key={label} label={label} value={value} />
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      </div>
    </Section>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-6 border-t border-border py-3">
      <dt>{label}</dt>
      <dd className="text-right font-bold">{value}</dd>
    </div>
  );
}
