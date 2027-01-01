"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { caseStudyOf, linkLabel, originOf } from "@/lib/projectText";

/**
 * A project's case study, or its description when it has none.
 *
 * @param {{
 *   active: { project: object, opener: HTMLElement } | null,
 *   onClose: () => void,
 * }} props `opener`, the button that opened the dialog, gets the focus back.
 */
export default function ProjectDialog({ active, onClose }) {
  return (
    // The conditional sits inside AnimatePresence so the dialog can animate out
    <AnimatePresence>
      {active ? (
        <OpenDialog key="project-dialog" project={active.project} opener={active.opener} onClose={onClose} />
      ) : null}
    </AnimatePresence>
  );
}

const SETTLE = { duration: 0.25, ease: [0.16, 1, 0.3, 1] };

function OpenDialog({ project, opener, onClose }) {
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
    // The backdrop fades and the panel rises and scales. AnimatePresence above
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
        className="relative flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-[20px] border border-border bg-surface"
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
            className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border border-current"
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
