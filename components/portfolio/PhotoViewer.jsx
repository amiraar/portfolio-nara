"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

/** Square button shared by the photo and certificate viewers. */
export const VIEWER_BUTTON =
  "flex h-11 w-11 flex-shrink-0 items-center justify-center border border-current text-2xl leading-none";

/**
 * Full-size photo viewer on the native <dialog> element (focus trap + Escape).
 * Render it only while open; `startIndex` picks the first photo shown.
 *
 * @param {{
 *   photos: { src: import("next/image").StaticImageData, alt: string, caption?: string }[],
 *   startIndex: number,
 *   title: string,
 *   onClose: () => void,
 * }} props
 */
export default function PhotoViewer({ photos, startIndex, title, onClose }) {
  const dialogRef = useRef(null);
  const [index, setIndex] = useState(startIndex);
  const current = photos[index];
  const hasMultiple = photos.length > 1;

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
    setIndex((i) => (i + delta + photos.length) % photos.length);
  }

  function handleKeyDown(e) {
    if (!hasMultiple) return;
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      // A click on the dialog element itself (not its content) is a backdrop click.
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-3xl bg-transparent p-0 text-text-primary backdrop:bg-black/85"
    >
      <figure className="border border-border bg-surface">
        <Image
          key={index}
          src={current.src}
          alt={current.alt}
          placeholder="blur"
          sizes="(min-width: 800px) 768px, 100vw"
          className="mx-auto h-auto max-h-[72vh] w-auto max-w-full object-contain"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3 pl-4">
          <figcaption className="text-base leading-snug">{current.caption ?? current.alt}</figcaption>
          <div className="ml-auto flex items-center gap-2">
            {hasMultiple ? (
              <>
                <span className="mr-1 font-mono text-sm tabular-nums" aria-live="polite">
                  {index + 1} / {photos.length}
                </span>
                <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={VIEWER_BUTTON}>
                  ‹
                </button>
                <button type="button" onClick={() => step(1)} aria-label="Next photo" className={VIEWER_BUTTON}>
                  ›
                </button>
              </>
            ) : null}
            <button type="button" onClick={close} aria-label="Close photo" className={VIEWER_BUTTON}>
              ×
            </button>
          </div>
        </div>
      </figure>
    </dialog>
  );
}
