"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { HUES, SATURATION, checkSamples } from "@/lib/demos/colour";
import { DemoBox, HowTo, Note, PushButton, Slider } from "@/components/portfolio/demos/kit";
import { prefersCalm, useAutoplay } from "@/components/portfolio/demos/useAutoplay";

/** Lightness of the shared colour, in percent */
const START = 20;
const FIXED = 18;
const BROKEN = 56;

const css = (hue, lightness) => `hsl(${hue} ${SATURATION * 100}% ${lightness}%)`;

/** One shared colour, eight sections: changing it once breaks or repairs them all. */
export default function ColourDemo() {
  const [hue, setHue] = useState(HUES[0].hue);
  const [lightness, setLightness] = useState(START);
  const samplesRef = useRef(null);
  const frame = useRef(0);

  const halt = () => cancelAnimationFrame(frame.current);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  /** Moves the colour there in under a second, or at once with reduced motion. */
  function glide(to) {
    halt();
    if (prefersCalm()) {
      setLightness(to);
      return halt;
    }
    const from = lightness;
    let begun;
    const step = (now) => {
      begun ??= now;
      const share = Math.min(1, (now - begun) / 900);
      setLightness(Math.round(from + (to - from) * (1 - (1 - share) ** 3)));
      if (share < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
    return halt;
  }

  const stop = useAutoplay(samplesRef, () => glide(BROKEN));
  const samples = checkSamples(hue, lightness / 100);
  const failing = samples.filter(({ passes }) => !passes).length;
  const title = failing
    ? `One colour. ${failing} of ${samples.length} sections ${failing === 1 ? "fails" : "fail"}.`
    : `One colour. All ${samples.length} sections pass.`;

  return (
    <DemoBox id="colour" title={title} onUse={stop}>
      <HowTo>
        In this made-up app, eight sections share one text colour. Change it once and every section is checked again for
        contrast.
      </HowTo>
      <div className="mt-2 grid items-end gap-x-5 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Slider
          label="Shared colour, dark to light"
          min={8}
          max={92}
          value={lightness}
          valueText={`${lightness}% light`}
          onChange={(value) => {
            halt();
            setLightness(value);
          }}
        />
        <div role="group" aria-label="Hue" className="flex gap-3 py-2">
          {HUES.map((option) => (
            <button
              key={option.name}
              type="button"
              aria-label={option.name}
              aria-pressed={option.hue === hue}
              onClick={() => setHue(option.hue)}
              className="hue"
              style={{ background: css(option.hue, 38) }}
            />
          ))}
        </div>
      </div>

      <ul ref={samplesRef} data-testid="colour-samples" className="samples">
        {samples.map(({ name, ground, ratio, passes }) => (
          <li key={name} className={clsx(!passes && "is-failing")} style={{ background: ground }}>
            <span className="text-sm font-bold">{name}</span>
            <span className="sample-text" style={{ color: css(hue, lightness) }}>
              Save changes
            </span>
            <span className="sample-result">
              {passes ? "Pass" : "Fail"} {ratio}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex flex-wrap gap-3">
        <PushButton solid onClick={() => glide(FIXED)}>
          Fix it once
        </PushButton>
        <PushButton onClick={() => glide(BROKEN)}>Break it again</PushButton>
      </div>
      <Note>The contrast is really calculated in your browser. Text needs at least 4.5 to 1.</Note>
    </DemoBox>
  );
}
