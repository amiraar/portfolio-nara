"use client";

import { useRef, useState } from "react";
import { newCard, rate } from "@/lib/demos/recall";
import { DemoBox, HowTo, Note, PushButton } from "@/components/portfolio/demos/kit";

const WORDS = [
  { german: "der Schlüssel", indonesian: "kunci" },
  { german: "die Brücke", indonesian: "jembatan" },
  { german: "das Fenster", indonesian: "jendela" },
  { german: "der Regenschirm", indonesian: "payung" },
  { german: "die Erdbeere", indonesian: "stroberi" },
];

const ANSWERS = [
  { label: "Forgot", quality: 1 },
  { label: "Hard", quality: 3 },
  { label: "Good", quality: 4 },
  { label: "Easy", quality: 5 },
];

const days = (count) => `${count} ${count === 1 ? "day" : "days"}`;

/** A flashcard whose next review moves further away the better the word is known. */
export default function RecallDemo() {
  const [index, setIndex] = useState(0);
  const [card, setCard] = useState(newCard);
  const [open, setOpen] = useState(false);
  const showRef = useRef(null);
  const goodRef = useRef(null);
  const { german, indonesian } = WORDS[index];
  const { past, gap } = card;

  function show() {
    setOpen(true);
    goodRef.current.focus();
  }

  function answer(quality) {
    setCard(rate(card, quality));
    setOpen(false);
    showRef.current.focus();
  }

  function nextWord() {
    setIndex((index + 1) % WORDS.length);
    setCard(newCard());
    setOpen(false);
  }

  return (
    <DemoBox id="recall" title={past.length ? `Back in ${days(gap)}` : "What does it mean?"}>
      <HowTo>The better you know a word, the longer it stays away. Rate yourself and watch the gaps.</HowTo>
      <div className="ground-pink mt-5 grid min-h-[200px] place-content-center gap-2 border-4 border-[#0b0907] p-4 text-center">
        <p lang="de" className="text-[clamp(40px,12cqi,104px)] font-extrabold leading-[0.95] [font-stretch:64%]">
          {german}
        </p>
        <p lang="id" aria-live="polite" className="min-h-[1.5em] text-[26px] font-bold leading-normal">
          {open ? indonesian : ""}
        </p>
      </div>

      <div role="group" aria-label="How well did you know it?" className="mt-5 flex flex-wrap gap-3">
        <PushButton ref={showRef} solid disabled={open} onClick={show}>
          Show the answer
        </PushButton>
        {ANSWERS.map(({ label, quality }) => (
          <PushButton
            key={label}
            ref={label === "Good" ? goodRef : undefined}
            disabled={!open}
            onClick={() => answer(quality)}
          >
            {label}
          </PushButton>
        ))}
        <PushButton onClick={nextWord}>Another word</PushButton>
      </div>

      <p className="mt-5 font-extrabold">Days between reviews</p>
      <div
        role="img"
        aria-label={past.length ? `${past.map((p) => p.gap).join(", ")}: the last one is still to come` : "No reviews yet"}
        className="gap-bars"
      >
        {past.length === 0 ? <span className="is-next">?</span> : null}
        {past.map((p, i) => (
          <span
            key={i}
            className={i === past.length - 1 ? "is-next" : p.quality < 3 ? "is-forgotten" : undefined}
            style={{ flexGrow: Math.max(1, p.gap) }}
          >
            {p.gap}
          </span>
        ))}
      </div>
      <Note>Uses SM-2, the same spaced-repetition algorithm as the app.</Note>
    </DemoBox>
  );
}
