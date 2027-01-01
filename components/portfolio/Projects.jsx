"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { splitProjects } from "@/lib/featuredProjects";
import Section from "@/components/shared/Section";

export default function Projects() {
  const { data } = usePortfolioContent("projects", PORTFOLIO_DEFAULTS.projects);
  const { featured, others } = splitProjects(data);
  // { project, opener }: the button that opened the dialog gets the focus back.
  const [active, setActive] = useState(null);

  return (
    <>
      <Section id="projects" ground="cream" title="The real work, with evidence">
        {featured.map((project, i) => (
          <FeaturedProject key={`${project.name}-${i}`} project={project} onOpen={setActive} />
        ))}

        {others.length > 0 ? (
          <>
            <p className="subhead mt-16 text-3xl">More projects</p>
            <ul className="mt-5 grid gap-x-10 md:grid-cols-2">
              {others.map((project, i) => (
                <li key={`${project.name}-${i}`}>
                  <OtherProject project={project} onOpen={setActive} />
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </Section>

      {/* The conditional sits inside AnimatePresence so the dialog can animate out */}
      <AnimatePresence>
        {active ? (
          <ProjectDialog
            key="project-dialog"
            project={active.project}
            opener={active.opener}
            onClose={() => setActive(null)}
          />
        ) : null}
      </AnimatePresence>
    </>
  );
}

function linkLabel(url) {
  if (/figma\.com/i.test(url)) return "View in Figma";
  if (/github\.com/i.test(url)) return "View on GitHub";
  return "Visit project";
}

/** "Web App · Internal Tool · SoftwareSeni", without a company that only repeats the type. */
function originOf(project) {
  const type = project.type ?? "";
  const company = project.company ?? "";
  const repeats = type.toLowerCase().includes(company.toLowerCase());
  return [type, repeats ? "" : company].filter(Boolean).join(" · ");
}

/**
 * The case study, or null when it has no text. The dashboard saves an empty one
 * as soon as a case-study field has been touched.
 */
function caseStudyOf({ caseStudy }) {
  if (!caseStudy) return null;
  const { problem, approach, result } = caseStudy;
  return problem || approach?.length || result ? caseStudy : null;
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

const SETTLE = { duration: 0.25, ease: [0.16, 1, 0.3, 1] };

function ProjectDialog({ project, opener, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    // showModal keeps Tab inside the dialog and puts the focus on Close, its first button.
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
      // Runs once the exit has finished: until then the page behind can't take focus.
      opener.focus({ preventScroll: true });
    };
    // One set-up per opening: the parent makes a new `onClose` on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const caseStudy = caseStudyOf(project);
  const tags = project.tags ?? [];
  const screenshots = project.screenshots ?? [];
  const origin = originOf(project);

  return (
    // The backdrop fades and the panel rises and scales. AnimatePresence in Projects
    // keeps the dialog mounted until these exits finish. The root's own `exit` (staying
    // at opacity 1) registers it with AnimatePresence, which marks it inert while it exits.
    <motion.dialog
      ref={dialogRef}
      role="dialog"
      aria-label={`${project.name} ${caseStudy ? "case study" : "details"}`}
      // Escape or Android Back. Closing natively would skip the exit animation.
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      exit={{ opacity: 1 }}
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center bg-transparent p-4 text-text-primary sm:p-6"
    >
      <motion.div
        className="fixed inset-0 bg-black/80"
        onClick={onClose}
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={SETTLE}
      />

      <motion.div
        className="relative flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden border border-border bg-surface"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={SETTLE}
      >
        {/* Header: stays in place while the body below scrolls */}
        <div className="flex flex-shrink-0 items-start justify-between gap-4 border-b border-border px-5 py-5 sm:px-8">
          <div className="min-w-0">
            <h3 className="subhead text-3xl sm:text-4xl">{project.name}</h3>
            {origin ? <p className="mt-2 font-mono text-sm text-text-muted">{origin}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center border border-current"
          >
            <svg width="16" height="16" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M1 1L11 11M11 1L1 11" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>

        {/* Body: the only part that scrolls. Focusable so the arrow keys can scroll it. */}
        <div tabIndex={0} className="space-y-6 overflow-y-auto px-5 py-6 -outline-offset-4 sm:px-8">
          {caseStudy ? (
            <>
              <DialogPart title="Problem">{caseStudy.problem}</DialogPart>
              <DialogPart title="Approach">
                {!caseStudy.approach?.length ? null : Array.isArray(caseStudy.approach) ? (
                  <ul className="list-disc space-y-2 pl-5">
                    {caseStudy.approach.map((point, i) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                ) : (
                  caseStudy.approach
                )}
              </DialogPart>
              <DialogPart title="Result">{caseStudy.result}</DialogPart>
            </>
          ) : (
            <DialogPart title="Overview">{project.description}</DialogPart>
          )}

          {tags.length > 0 ? <DialogPart title="Built with">{tags.join(", ")}</DialogPart> : null}

          {project.link ? (
            <a href={project.link} target="_blank" rel="noopener noreferrer" className="btn border border-current">
              {linkLabel(project.link)}
            </a>
          ) : (
            <p className="font-mono text-sm text-text-muted">Proprietary, no public link</p>
          )}

          {screenshots.length > 0 ? (
            <DialogPart title="Screenshots">
              <div className="mt-3 grid grid-cols-2 gap-3">
                {screenshots.map((src, i) => (
                  <a key={src} href={src} target="_blank" rel="noopener noreferrer" className="block border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`${project.name} screenshot ${i + 1}`}
                      className="aspect-[4/3] w-full object-cover object-top"
                      loading="lazy"
                    />
                  </a>
                ))}
              </div>
            </DialogPart>
          ) : null}
        </div>
      </motion.div>
    </motion.dialog>
  );
}

/** One titled part of the dialog; nothing when the project has no text for it. */
function DialogPart({ title, children }) {
  if (!children) return null;
  return (
    <section>
      <h4 className="font-bold">{title}</h4>
      <div className="mt-1">{children}</div>
    </section>
  );
}
