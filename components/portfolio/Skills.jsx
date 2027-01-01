"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { projectsFor } from "@/lib/skillProjects";
import Section from "@/components/shared/Section";

export default function Skills() {
  const { data } = usePortfolioContent("skills", PORTFOLIO_DEFAULTS.skills);
  const { data: projects } = usePortfolioContent("projects", PORTFOLIO_DEFAULTS.projects);
  const [chosen, setChosen] = useState(null);

  const groups = Object.entries(data.skills ?? {});
  const languages = data.languages ?? [];
  const stats = data.stats ?? [];
  const used = chosen ? projectsFor(chosen, projects) : [];

  return (
    <Section id="skills" ground="night" title="Pick a tool. See where I used it.">
      <p className="max-w-[38em] text-xl leading-snug">
        Choose a skill to see the projects that used it. The ones in plain text are not listed on a project here.
      </p>

      <div className="mt-10 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <dl>
          {groups.map(([category, items]) => (
            <SkillGroup
              key={category}
              category={category}
              skills={items ?? []}
              projects={projects}
              chosen={chosen}
              used={used}
              onChoose={(skill) => setChosen(skill === chosen ? null : skill)}
            />
          ))}
        </dl>

        <ul data-testid="project-slips" className="grid content-start gap-3 sm:grid-cols-2">
          {(projects ?? []).map((project, i) => (
            <li
              key={`${project.name}-${i}`}
              data-used={used.includes(project) || undefined}
              className={clsx(
                "rounded-[16px] border border-text-primary px-4 py-3 leading-tight transition-transform duration-200 motion-reduce:transition-none",
                used.includes(project) && "-translate-y-1.5 bg-text-primary text-background"
              )}
            >
              <p className="font-bold [overflow-wrap:anywhere]">{project.name}</p>
              {project.type ? <p className="mt-1 font-mono text-sm">{project.type}</p> : null}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-14 grid gap-x-16 gap-y-12 sm:grid-cols-2">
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
    </Section>
  );
}

/**
 * The answer stands right under the group, because on a phone the project slips are far below.
 * If it's still below the screen's edge, it's scrolled into view.
 */
function SkillGroup({ category, skills, projects, chosen, used, onChoose }) {
  const answer = skills.includes(chosen) && used.length ? `${chosen}: ${used.map((p) => p.name).join(", ")}` : "";
  const answerRef = useRef(null);

  useEffect(() => {
    if (answer) answerRef.current.scrollIntoView({ block: "nearest" });
  }, [answer]);

  return (
    <div className="grid gap-x-6 gap-y-2 border-t border-border py-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <dt className="font-bold sm:pt-2">{category}</dt>
      <dd>
        <ul className="flex flex-wrap items-center gap-x-2 gap-y-2">
          {skills.map((skill) => (
            <li key={skill}>
              {projectsFor(skill, projects).length ? (
                <button
                  type="button"
                  aria-pressed={skill === chosen}
                  onClick={() => onChoose(skill)}
                  className={clsx(
                    "min-h-[44px] rounded-full border border-text-primary px-4 text-base font-medium",
                    skill === chosen ? "bg-accent text-background" : "hover:underline hover:underline-offset-4"
                  )}
                >
                  {skill}
                </button>
              ) : (
                <span className="px-1 text-base">{skill}</span>
              )}
            </li>
          ))}
        </ul>
        <p ref={answerRef} aria-live="polite" className={clsx("scroll-mb-6", answer && "mt-3 font-medium leading-snug")}>
          {answer}
        </p>
      </dd>
    </div>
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
