"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { VIEWER_BUTTON } from "@/components/portfolio/PhotoViewer";

/**
 * Full-size certificate viewer built on the native <dialog> element, which
 * handles focus trapping and Escape. Render it only while a certificate is
 * open, with key={certificate.id}, so the page index resets per certificate.
 *
 * @param {{ certificate: import("@/lib/certificates").CERTIFICATES[number], onClose: () => void }} props
 */
export default function CertificateViewer({ certificate, onClose }) {
  const dialogRef = useRef(null);
  const [page, setPage] = useState(0);
  const pages = certificate.pages;
  const current = pages[page];
  const hasMultiple = pages.length > 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // No dialog.close() here: its async "close" event would call onClose again
    // (e.g. on React Strict Mode's re-run). Unmounting removes the dialog anyway.
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // Closing natively gives the focus back to the opener; its "close" event then calls onClose.
  function close() {
    dialogRef.current.close();
  }

  function step(delta) {
    setPage((p) => (p + delta + pages.length) % pages.length);
  }

  function handleKeyDown(e) {
    if (!hasMultiple) return;
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="certificate-viewer-title"
      onClose={onClose}
      onKeyDown={handleKeyDown}
      // A click on the dialog element itself (not its content) is a backdrop click.
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-4xl bg-transparent p-0 text-text-primary backdrop:bg-black/85"
    >
      <div className="border border-border bg-surface">
        <div className="flex items-start justify-between gap-4 p-4">
          <div className="min-w-0">
            <h3 id="certificate-viewer-title" className="text-xl font-bold leading-snug">
              {certificate.title}
            </h3>
            <p className="mt-1 font-mono text-sm text-text-muted">
              {certificate.issuer} · {certificate.date}
            </p>
          </div>
          <button type="button" onClick={close} aria-label="Close certificate" className={VIEWER_BUTTON}>
            ×
          </button>
        </div>

        <div className="bg-white">
          <Image
            key={current.src}
            src={current.src}
            width={current.width}
            height={current.height}
            alt={`${certificate.title} certificate — ${current.caption}`}
            sizes="(min-width: 960px) 896px, 100vw"
            className="h-auto max-h-[62vh] w-full object-contain"
          />
        </div>

        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 p-4">
          <div className="min-w-0">
            <p className="text-base leading-snug">{current.caption}</p>
            {current.courses?.length ? (
              <ul className="mt-2 space-y-1" aria-label="Courses assisted">
                {current.courses.map((course) => (
                  <li key={course.name} className="flex flex-wrap items-baseline gap-x-2 text-base">
                    <span>{course.name}</span>
                    <span className="font-mono text-sm text-text-muted">{course.lab}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          {hasMultiple ? (
            <div className="ml-auto flex items-center gap-2">
              <span className="mr-1 font-mono text-sm tabular-nums" aria-live="polite">
                {page + 1} / {pages.length}
              </span>
              <button type="button" onClick={() => step(-1)} aria-label="Previous certificate" className={VIEWER_BUTTON}>
                ‹
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next certificate" className={VIEWER_BUTTON}>
                ›
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
