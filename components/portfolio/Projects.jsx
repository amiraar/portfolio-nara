"use client";

import { useState } from "react";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { splitProjects } from "@/lib/featuredProjects";
import { caseStudyOf, linkLabel, originOf } from "@/lib/projectText";
import { restTitle } from "@/lib/sectionTitles";
import Section from "@/components/shared/Section";
import ProjectDialog from "@/components/portfolio/ProjectDialog";

export default function Projects() {
  const { data } = usePortfolioContent("projects", PORTFOLIO_DEFAULTS.projects);
  const { featured, others } = splitProjects(data);
  const [active, setActive] = useState(null);

  return (
    <>
      <Section id="projects" ground="cream" title="The real work. Go on, touch it." loud>
        <div className="site-wide pb-[clamp(56px,7vw,104px)]">
        {featured.map((project, i) => (
          <FeaturedProject key={`${project.name}-${i}`} project={project} onOpen={setActive} />
        ))}

        {others.length > 0 ? (
          <>
            <p className="subhead mt-16 text-3xl">{restTitle(others.length)}</p>
            <ul className="mt-5 grid gap-x-10 md:grid-cols-2">
              {others.map((project, i) => (
                <li key={`${project.name}-${i}`}>
                  <OtherProject project={project} onOpen={setActive} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
        </div>
      </Section>

      <ProjectDialog active={active} onClose={() => setActive(null)} />
    </>
  );
}

/** The project's name. Its click area covers the nearest `relative` parent, so the whole card opens. */
function OpenButton({ project, onOpen }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={(e) => onOpen({ project, opener: e.currentTarget })}
      className="text-left underline-offset-4 [font-stretch:inherit] after:absolute after:inset-0 after:content-[''] group-hover:underline"
    >
      {project.name}
    </button>
  );
}

function FeaturedProject({ project, onOpen }) {
  const caseStudy = caseStudyOf(project);
  const result = caseStudy?.result;
  const origin = originOf(project);

  return (
    <article className="group relative grid cursor-pointer gap-x-10 gap-y-5 border-t-2 border-border py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:py-10">
      <div>
        <h3 className="subhead text-[clamp(30px,3.6vw,48px)]">
          <OpenButton project={project} onOpen={onOpen} />
        </h3>
        {project.metric ? (
          <p className="ground-yellow mt-4 inline-block px-3 py-1 text-base font-bold">{project.metric}</p>
        ) : null}
        {origin ? <p className="mt-4 font-mono text-sm text-text-muted">{origin}</p> : null}
        {project.link ? (
          <a
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${linkLabel(project.link)}: ${project.name}`}
            className="btn relative z-10 mt-5 border border-current"
          >
            {linkLabel(project.link)}
          </a>
        ) : (
          <p className="mt-1 font-mono text-sm text-text-muted">Proprietary, no public link</p>
        )}
      </div>

      <div className="max-w-[42em] space-y-5">
        <dl className="space-y-5">
          {project.description ? (
            <div>
              <dt className="font-bold">What it is</dt>
              <dd className="mt-1">{project.description}</dd>
            </div>
          ) : null}
          {result ? (
            <div>
              <dt className="font-bold">Result</dt>
              <dd className="mt-1">{result}</dd>
            </div>
          ) : null}
        </dl>
        {/* A hint for the eye only: the button in the heading already says this to screen readers. */}
        <p aria-hidden="true" className="font-bold underline underline-offset-4">
          {caseStudy ? "Read the case study" : "See the details"}
        </p>
      </div>
    </article>
  );
}

function OtherProject({ project, onOpen }) {
  return (
    <article className="group relative flex h-full cursor-pointer flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-border py-4">
      <div className="min-w-0">
        <h3 className="text-xl font-bold leading-tight [overflow-wrap:anywhere]">
          <OpenButton project={project} onOpen={onOpen} />
        </h3>
        <p className="mt-1 font-mono text-sm text-text-muted">{project.type}</p>
      </div>
      {project.metric ? <p className="text-base">{project.metric}</p> : null}
    </article>
  );
}
