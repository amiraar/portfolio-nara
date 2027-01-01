"use client";

import { useState } from "react";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { splitProjects } from "@/lib/featuredProjects";
import { demoFor } from "@/lib/projectDemos";
import Section from "@/components/shared/Section";
import ProjectDialog from "@/components/portfolio/ProjectDialog";
import ProjectGrid from "@/components/portfolio/ProjectGrid";
import ProjectPanel, { DEMOS } from "@/components/portfolio/ProjectPanel";
import { brightGround } from "@/components/portfolio/brightGrounds";

export default function Projects() {
  const { data } = usePortfolioContent("projects", PORTFOLIO_DEFAULTS.projects);
  const { featured, others } = splitProjects(data);
  const [active, setActive] = useState(null);

  return (
    <>
      <Section id="projects" ground="cream" title="The real work. Go on, touch it." loud>
        <DemoTiles projects={featured} />
        {featured.map((project, i) => (
          <ProjectPanel key={`${project.name}-${i}`} project={project} index={i} onOpen={setActive} />
        ))}
        {others.length > 0 ? <ProjectGrid projects={others} onOpen={setActive} /> : null}
      </Section>

      <ProjectDialog active={active} onClose={() => setActive(null)} />
    </>
  );
}

/** One tile per demo, each a link to it. */
function DemoTiles({ projects }) {
  const tiles = projects
    .map((project, i) => ({ project, index: i, demo: demoFor(project) }))
    .filter(({ demo }) => demo && DEMOS[demo.id]);
  if (tiles.length < 2) return <div className="pb-[clamp(20px,3vw,40px)]" />;

  return (
    <nav aria-label="Projects with a demo" data-needs-js className="site-wide pb-[clamp(50px,6vw,90px)]">
      <ul className="demo-tiles">
        {tiles.map(({ project, index, demo }) => (
          <li key={index} className={`ground-${brightGround(index)}`}>
            <a href={`#try-${index}`}>
              <span className="font-semibold leading-tight">{project.name}</span>
              <strong>{demo.prompt}</strong>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
