"use client";

import { useId, useState } from "react";
import { clsx } from "clsx";
import ReportBug from "@/components/portfolio/ReportBug";

/**
 * The paper box around a project's demo, with its result as the heading.
 * `onUse` runs when a visitor changes something. Only from then on is the result
 * announced: a demo that plays by itself shouldn't talk over a screen reader.
 *
 * @param {{ id: string, title: string, onUse?: () => void, children: import("react").ReactNode }} props
 */
export function DemoBox({ id, title, onUse, children }) {
  const [used, setUsed] = useState(false);
  const handleUse = () => {
    setUsed(true);
    onUse?.();
  };

  return (
    <div data-testid={`demo-${id}`} data-needs-js onClickCapture={handleUse} onInputCapture={handleUse} className="demo-box ground-paper">
      <h4 className="demo-title" aria-live={used ? "polite" : undefined}>
        {title}
      </h4>
      {children}
      <ReportBug place={id} />
    </div>
  );
}

/** Something to try inside a role's folder, which is the paper box already. */
export function RoleDemo({ id, title, children }) {
  return (
    <div data-testid={`demo-${id}`} data-needs-js className="role-demo">
      <h4 className="role-demo-title">{title}</h4>
      {children}
      <ReportBug place={id} />
    </div>
  );
}

/** What the visitor's last change led to. */
export const Outcome = ({ colour, children }) => (
  <p aria-live="polite" className="subhead mt-3 text-2xl" style={colour ? { color: colour } : undefined}>
    {children}
  </p>
);

/** What to do, under the title. */
export const HowTo = ({ children }) => <p className="mt-3 max-w-[42em] text-base leading-snug">{children}</p>;

/** What is made up, or how it works, in small type at the end. */
export const Note = ({ children }) => <p className="mt-4 font-mono text-sm leading-snug">{children}</p>;

/**
 * `disabled` only says so and ignores the click. The button keeps the focus that a really
 * disabled one would lose at the moment it is used.
 *
 * @param {{ solid?: boolean, disabled?: boolean } & import("react").ComponentProps<"button">} props
 */
export function PushButton({ solid = false, disabled = false, onClick, ...props }) {
  return (
    <button
      type="button"
      {...props}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
      className={clsx("push", solid && "push-solid")}
    />
  );
}

/**
 * A row of buttons of which one is chosen.
 *
 * @param {{ label: string, options: { value: string, label: string }[], value: string, onChange: (value: string) => void }} props
 */
export function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="mt-4 flex flex-wrap gap-2.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="chip"
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/**
 * @param {{
 *   label: import("react").ReactNode, value: number, min: number, max: number, step?: number,
 *   onChange: (value: number) => void, valueText?: string, thumb?: string,
 * }} props `thumb` is the colour of the handle.
 */
export function Slider({ label, value, min, max, step = 1, onChange, valueText, thumb }) {
  const id = useId();
  return (
    <div className="mt-3">
      <label htmlFor={id} className="font-bold leading-snug">
        {label}
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(e) => onChange(Number(e.target.value))}
        className="slider"
        style={thumb ? { "--thumb": thumb } : undefined}
      />
    </div>
  );
}
