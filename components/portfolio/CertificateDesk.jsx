"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { clsx } from "clsx";
import { CERTIFICATE_GROUPS, CERTIFICATES } from "@/lib/certificates";
import { answered, fitLens, hit, piles, pointOn, QUESTIONS, scattered, SHEETS } from "@/lib/desk";
import { PushButton, Slider } from "@/components/portfolio/demos/kit";
import { prefersCalm } from "@/components/portfolio/demos/useAutoplay";

const SLIM_BELOW = 700;
const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Centres stay on the desk, so that nothing can be lost at its edge. */
const keep = (share) => Math.min(0.98, Math.max(0.02, share));
const startLens = (slim) => (slim ? { x: 0.7, y: 0.35 } : { x: 0.63, y: 0.3 });
const pct = (share) => `${+(share * 100).toFixed(3)}%`;
const sheetStyle = ({ x, y, turn, z }) => ({
  left: pct(x),
  top: pct(y),
  zIndex: z,
  transform: `translate(-50%, -50%) rotate(${turn}deg)`,
});

/**
 * The certificates on a desk, under a magnifier, with questions to answer with it.
 *
 * @param {{ onOpen: (certificate: typeof import("@/lib/certificates").CERTIFICATES[number]) => void }} props
 *   `onOpen` shows a certificate at full size.
 */
export default function CertificateDesk({ onOpen }) {
  const deskRef = useRef(null);
  const lensRef = useRef(null);
  const wasSlim = useRef(false);
  const [size, setSize] = useState(null); // px, known in the browser only
  const [places, setPlaces] = useState(() => scattered(false));
  const [lens, setLens] = useState(() => startLens(false));
  const [strength, setStrength] = useState(3);
  const [sorted, setSorted] = useState(false);
  const [note, setNote] = useState(null);
  const [glide, setGlide] = useState(false);
  const [found, setFound] = useState([]);
  const slim = size?.slim ?? false;

  function layOut(isSlim, pile = false) {
    setPlaces(pile ? piles(isSlim) : scattered(isSlim));
    setSorted(pile);
    const [first, second] = CERTIFICATE_GROUPS;
    setNote(pile ? `${isSlim ? "Top" : "Left"}: ${first.label}. ${isSlim ? "Bottom" : "Right"}: ${second.label}.` : null);
    if (!pile) setLens(startLens(isSlim));
  }

  /** Measures the desk, and lays it out again when it has become slim or wide. Returns what holds from now on. */
  function fit() {
    const next = measure(deskRef.current, lensRef.current);
    setSize(next);
    if (next.slim === wasSlim.current) return { ...next, places };
    wasSlim.current = next.slim;
    setGlide(false);
    layOut(next.slim);
    return { ...next, places: scattered(next.slim) };
  }

  const handleResize = useEffectEvent(() => {
    fit();
  });
  useEffect(() => {
    const observer = new ResizeObserver(() => handleResize());
    observer.observe(deskRef.current);
    return () => observer.disconnect();
  }, []);

  const under = size ? hit(lens, places, size.desk, size.cards) : null;
  const answer = answered(under);
  // An answer counts as soon as the magnifier is on it, whoever put it there.
  if (answer >= 0 && !found.includes(answer)) setFound([...found, answer]);

  let status = note;
  if (!status && answer >= 0) status = `Found it: ${QUESTIONS[answer].answer}`;
  if (!status) status = under ? `Under the magnifier: ${SHEETS[under.index].name}` : "Nothing under the magnifier";

  /** Moves a sheet, or the magnifier when `index` is null. */
  function moveTo(index, centre) {
    setNote(null);
    setGlide(false);
    if (index === null) setLens(centre);
    else setPlaces((all) => onTop(all, index, centre));
  }

  /** Puts the magnifier on a spot of a sheet. Near the desk's edge the sheet gives way, so that all of the glass is on the desk. */
  function look(index, u = 0.5, v = 0.5) {
    // Measured here too: a click can come before the observer's first call.
    const { desk, cards, radius, places: now } = fit();
    const place = now[index];
    const spot = pointOn(place, u, v, desk, cards[index]);
    const centre = fitLens(spot, radius, desk);
    setNote(null);
    setGlide(true);
    setPlaces(onTop(now, index, { x: place.x + centre.x - spot.x, y: place.y + centre.y - spot.y }));
    setLens(centre);
    return centre;
  }

  function magnify(index, u, v) {
    const centre = look(index, u, v);
    const box = deskRef.current.getBoundingClientRect();
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-height"));
    const room = window.innerHeight - nav;
    // The middle of the desk, or of the magnifier when the desk is higher than the room below the navigation
    const middle = box.top + box.height * (box.height > room ? centre.y : 0.5);
    window.scrollBy({ top: middle - nav - room / 2, behavior: prefersCalm() ? "instant" : "smooth" });
    lensRef.current.focus({ preventScroll: true });
  }

  return (
    <>
      <div data-needs-js className="site-wide">
        <ul data-testid="questions" className="questions">
          {QUESTIONS.map(({ question, answer: text, sheet, areas: [[left, top, right, bottom]] }, i) => {
            const done = found.includes(i);
            return (
              <li key={question} className="question ground-yellow">
                <p className="subhead pr-4 text-[22px]">{question}</p>
                <p className={clsx("mt-2 text-base leading-snug", done && "font-bold")}>
                  {done ? text : "Find it under the magnifier."}
                </p>
                <button
                  type="button"
                  aria-label={`${done ? "Look again" : "Show me"}: ${question}`}
                  onClick={() => magnify(sheet, (left + right) / 2, (top + bottom) / 2)}
                  className="text-button mt-auto pt-2"
                >
                  {done ? "Look again" : "Show me"}
                </button>
                {done ? (
                  <span aria-hidden="true" className="question-stamp slip-stamp">
                    Found
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>

      <div ref={deskRef} data-testid="desk" data-needs-js role="group" aria-label="Certificates on a desk" className={clsx("desk ground-violet", glide && "desk-glide")}>
        {SHEETS.map((sheet, i) => (
          <Movable
            key={sheet.page.src}
            aria-label={sheet.name}
            centre={places[i]}
            desk={size?.desk}
            onMove={(centre) => moveTo(i, centre)}
            onPick={() => look(i)}
            className="desk-sheet"
            style={sheetStyle(places[i])}
          >
            <SheetImage page={sheet.page} />
          </Movable>
        ))}
        <Movable
          ref={lensRef}
          aria-label="Magnifier. The arrow keys move it."
          centre={lens}
          desk={size?.desk}
          byFinger
          onMove={(centre) => moveTo(null, centre)}
          className="lens"
          style={{ left: pct(lens.x), top: pct(lens.y) }}
        >
          <span className="glass" aria-hidden="true">
            <span
              className="desk-copy"
              style={{ transform: `translate(${pct(-strength * lens.x)}, ${pct(-strength * lens.y)}) scale(${strength})` }}
            >
              {SHEETS.map((sheet, i) => (
                <span key={sheet.page.src} className="desk-sheet" style={sheetStyle(places[i])}>
                  <SheetImage page={sheet.page} />
                </span>
              ))}
            </span>
          </span>
        </Movable>
      </div>

      <div data-needs-js className="site-wide">
        <div className="desk-tools">
          <p data-testid="desk-status" aria-live="polite" className="subhead text-2xl">
            {status}
          </p>
          <Slider
            label={`Magnifier strength: ${strength}×`}
            value={strength}
            min={2}
            max={5}
            step={0.5}
            valueText={`${strength} times`}
            thumb="#FFB800"
            onChange={(value) => {
              setGlide(false);
              setStrength(value);
            }}
          />
          <div className="flex flex-wrap gap-3">
            <PushButton
              onClick={() => {
                setGlide(true);
                layOut(slim, !sorted);
              }}
            >
              {sorted ? "Scatter them" : "Sort into two piles"}
            </PushButton>
            <PushButton
              solid
              onClick={() => {
                setGlide(true);
                layOut(slim);
              }}
            >
              Put it all back
            </PushButton>
          </div>
        </div>
      </div>

      <ul data-testid="certificate-list" className="certificate-list site-wide">
        {CERTIFICATES.map((cert) => (
          <CertificateEntry key={cert.id} cert={cert} onOpen={() => onOpen(cert)} onMagnify={(sheet) => magnify(sheet)} />
        ))}
      </ul>
    </>
  );
}

/**
 * A sheet or the magnifier: moves with the mouse and with the arrow keys.
 * `byFinger` lets a finger drag it too; without it, a finger scrolls the page.
 * `onPick` is a click that didn't move it.
 */
function Movable({ centre, desk, byFinger = false, onMove, onPick, ...props }) {
  const drag = useRef(null);
  const dragged = useRef(false);
  const moveBy = (from, dx, dy) =>
    onMove({ x: keep(from.x + dx / desk.width), y: keep(from.y + dy / desk.height) });

  return (
    <button
      type="button"
      {...props}
      onPointerDown={(e) => {
        dragged.current = false;
        if (e.button || (e.pointerType === "touch" && !byFinger)) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { id: e.pointerId, left: e.clientX, top: e.clientY, x: centre.x, y: centre.y };
      }}
      onPointerMove={(e) => {
        const from = drag.current;
        if (!desk || from?.id !== e.pointerId) return;
        const [dx, dy] = [e.clientX - from.left, e.clientY - from.top];
        if (!dragged.current && Math.hypot(dx, dy) < 5) return; // still a click
        dragged.current = true;
        moveBy(from, dx, dy);
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
        dragged.current = false;
      }}
      onClick={() => {
        if (!dragged.current) onPick?.();
        dragged.current = false;
      }}
      onKeyDown={(e) => {
        const step = STEPS[e.key];
        if (!desk || !step) return;
        e.preventDefault();
        const px = e.shiftKey ? 60 : 16;
        moveBy(centre, step[0] * px, step[1] * px);
      }}
    />
  );
}

function CertificateEntry({ cert, onOpen, onMagnify }) {
  const several = cert.pages.length > 1;

  return (
    <li className="text-base leading-snug">
      <p className="font-mono text-sm">{cert.date}</p>
      <h3 className="subhead mt-1 text-[27px]">{cert.title}</h3>
      <p className="mt-1">{cert.issuer}</p>
      {cert.summary ? <p className="mt-2">{cert.summary}</p> : null}
      <div data-needs-js className="mt-1 flex flex-wrap gap-x-5">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`Open full size: ${cert.title}, ${cert.issuer}`}
          onClick={onOpen}
          className="text-button"
        >
          Open full size
        </button>
        {cert.pages.map((page) => {
          const label = several ? `Magnify: ${page.caption}` : "Magnify";
          return (
            <button
              key={page.src}
              type="button"
              aria-label={several ? `${label}, ${cert.title}` : `${label}: ${cert.title}`}
              onClick={() => onMagnify(SHEETS.findIndex((sheet) => sheet.page === page))}
              className="text-button"
            >
              {label}
            </button>
          );
        })}
      </div>
    </li>
  );
}

/** The original file: the sheet and its enlarged copy then share one download. */
function SheetImage({ page }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={page.src} alt="" width={page.width} height={page.height} loading="lazy" draggable={false} />
  );
}

const onTop = (places, index, centre) => {
  const top = Math.max(...places.map((p) => p.z));
  const z = places[index].z === top ? top : top + 1;
  return places.map((place, i) => (i === index ? { ...place, ...centre, z } : place));
};

/** Sizes in px. Every sheet is as wide as the first. */
function measure(desk, lens) {
  const width = desk.querySelector(".desk-sheet").offsetWidth;
  return {
    desk: { width: desk.clientWidth, height: desk.clientHeight },
    cards: SHEETS.map(({ page }) => ({ width, height: (width * page.height) / page.width })),
    radius: lens.offsetWidth / 2,
    slim: desk.clientWidth < SLIM_BELOW,
  };
}
