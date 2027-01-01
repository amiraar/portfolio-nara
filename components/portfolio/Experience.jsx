"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { certificatesForExperience } from "@/lib/certificates";
import { workedOn } from "@/lib/demos/systems";
import { roleDemoFor } from "@/lib/roleDemos";
import { rolesTitle } from "@/lib/sectionTitles";
import Section from "@/components/shared/Section";
import CertificateViewer from "@/components/portfolio/CertificateViewer";
import ProjectDialog from "@/components/portfolio/ProjectDialog";
import CompareDemo from "@/components/portfolio/demos/CompareDemo";
import ScheduleDemo from "@/components/portfolio/demos/ScheduleDemo";
import ScoresDemo from "@/components/portfolio/demos/ScoresDemo";
import StaffDemo from "@/components/portfolio/demos/StaffDemo";
import SystemsDemo from "@/components/portfolio/demos/SystemsDemo";

const GROUNDS = ["yellow", "pink", "green", "tomato", "cream"];

/** The component behind each demo id in lib/roleDemos.js, except "systems", which needs the projects. */
const ROLE_DEMOS = { staff: StaffDemo, compare: CompareDemo, schedule: ScheduleDemo, scores: ScoresDemo };

export default function Experience() {
  const { data } = usePortfolioContent("experience", PORTFOLIO_DEFAULTS.experience);
  const { data: projects } = usePortfolioContent("projects", PORTFOLIO_DEFAULTS.projects);
  const items = data ?? [];
  // By position, so that content arriving late doesn't close the first folder.
  const [open, setOpen] = useState([0]);
  const [openCertificate, setOpenCertificate] = useState(null);
  const [activeProject, setActiveProject] = useState(null);
  const allOpen = items.every((_, i) => open.includes(i));

  const setFolder = (index, isOpen) =>
    setOpen((now) => (isOpen ? [...new Set([...now, index])] : now.filter((i) => i !== index)));

  const systems = workedOn(projects);
  const demos = items.map((exp) => {
    const id = roleDemoFor(exp);
    if (id === "systems") return systems.length ? <SystemsDemo projects={systems} onOpen={setActiveProject} /> : null;
    const Demo = ROLE_DEMOS[id];
    return Demo ? <Demo /> : null;
  });

  return (
    <>
      <Section id="experience" ground="violet" title={rolesTitle(items)} loud>
        {items.length > 0 ? (
          <div className="site-wide flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <p className="max-w-[34em] text-xl font-semibold leading-snug">
              {demos.every(Boolean)
                ? "Every folder holds the story, and one thing from that job to try."
                : "Open a folder for the story behind the role."}
            </p>
            <button type="button" data-needs-js className="push" onClick={() => setOpen(allOpen ? [] : items.map((_, i) => i))}>
              {allOpen ? "Close all folders" : "Open all folders"}
            </button>
          </div>
        ) : null}
        <div className="mt-10 pb-[clamp(90px,10vw,150px)]">
          {items.map((exp, i) => (
            <Folder
              key={i}
              exp={exp}
              index={i}
              demo={demos[i]}
              open={open.includes(i)}
              onToggle={(isOpen) => setFolder(i, isOpen)}
              onOpenCertificate={setOpenCertificate}
            />
          ))}
        </div>
      </Section>

      <ProjectDialog active={activeProject} onClose={() => setActiveProject(null)} />
      {openCertificate ? (
        <CertificateViewer
          key={openCertificate.id}
          certificate={openCertificate}
          onClose={() => setOpenCertificate(null)}
        />
      ) : null}
    </>
  );
}

/** One role. A native <details>: it opens without JavaScript, and find-in-page can look inside. */
function Folder({ exp, index, demo, open, onToggle, onOpenCertificate }) {
  const ground = `ground-${GROUNDS[index % GROUNDS.length]}`;

  return (
    <details
      open={open}
      onToggle={(e) => onToggle(e.currentTarget.open)}
      className={`folder ${ground}`}
      style={{ "--step": index % GROUNDS.length }}
    >
      <summary>
        {exp.period ? <span className="folder-tab">{exp.period}</span> : null}
        <h3 className="folder-title">{exp.role}</h3>
        {exp.company ? <span className="folder-company">{exp.company}</span> : null}
        <span aria-hidden="true" className="folder-sign">
          +
        </span>
      </summary>

      <div className="folder-inside">
        <div className={clsx("folder-sheet ground-paper", demo && "folder-sheet-split")}>
          <div className="max-w-[42em]">
            {exp.description ? <p>{exp.description}</p> : null}
            {exp.tags?.length ? (
              <ul aria-label="Used or practised" className="mt-5 flex flex-wrap gap-1.5">
                {exp.tags.map((tag) => (
                  <li key={tag} className={`${ground} border-2 border-[#0b0907] px-2.5 py-0.5 text-base font-semibold`}>
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}
            {certificatesForExperience(exp).map((cert) => (
              <button key={cert.id} type="button" data-needs-js className="push mt-6" onClick={() => onOpenCertificate(cert)}>
                {cert.pages.length > 1 ? `See the certificates (${cert.pages.length})` : "See the certificate"}
              </button>
            ))}
          </div>
          {demo}
        </div>
      </div>
    </details>
  );
}
