"use client";

import { clsx } from "clsx";
import { finderOf } from "@/lib/bugHunt";

/**
 * The made-up shop page of the bug hunt. SEVEN OF ITS FAULTS ARE DELIBERATE:
 * don't fix them (see BUGS in lib/bugHunt.js). e2e/shop-bugs.spec.js proves that
 * each one is there and that its test passes once it is fixed.
 *
 * Every part has two layers: the sample itself, hidden from assistive technology
 * and out of the tab order, and a labelled button on top that visitors press.
 *
 * @param {{
 *   ref?: import("react").Ref<HTMLDivElement>,
 *   hunt: import("@/lib/bugHunt").Hunt,
 *   onPick: (id: string) => void,
 * }} props
 */
export default function SampleShop({ ref, hunt, onPick }) {
  const part = (id, label) => ({ id, label, hunt, onPick });

  return (
    <div
      ref={ref}
      data-testid="sample-shop"
      className="relative flex flex-col gap-4 overflow-clip rounded-[18px] bg-[#FFFDF8] p-[clamp(16px,2.4vw,32px)] text-[#0B0907]"
    >
      <div className="flex gap-3">
        <Part {...part("name", "Shop name: Sample Stationery")} className="flex-1">
          <p className="subhead text-[28px]">Sample Stationery</p>
        </Part>
        <Part {...part("search", "Button with a magnifying glass icon")}>
          <button type="button" tabIndex={-1} data-testid="search" className="block h-11 w-11 border border-[#0B0907] p-[9px]">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <circle cx="10" cy="10" r="6" />
              <path d="M15 15l6 6" />
            </svg>
          </button>
        </Part>
      </div>

      <Part {...part("promo", "Pale text: Free delivery on every order this week")}>
        <p data-testid="promo" className="text-[#CFC5B2]">
          Free delivery on every order this week
        </p>
      </Part>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Part {...part("photo", "Picture of a green notebook")}>
            <svg data-testid="photo" role="img" viewBox="0 0 160 110" className="block h-[110px] w-full bg-[#EFE4CF]">
              <rect x="48" y="14" width="66" height="84" fill="#0E4B3A" />
              <rect x="48" y="14" width="10" height="84" fill="#0B0907" />
              <rect x="70" y="32" width="32" height="14" fill="#F4ECDD" />
            </svg>
          </Part>
          <Part {...part("price", "Notebook, Rp 25,000")}>
            <p>
              <strong>Notebook</strong>
              <br />
              Rp 25,000
            </p>
          </Part>
        </div>
        <div className="flex flex-col gap-1.5">
          <div data-sample aria-hidden="true" className="px-2.5 py-2">
            <svg role="img" aria-label="Three pencils" viewBox="0 0 160 110" className="block h-[110px] w-full bg-[#EFE4CF]">
              <rect x="50" y="22" width="12" height="72" fill="#A32E16" />
              <rect x="74" y="22" width="12" height="72" fill="#E0A32E" />
              <rect x="98" y="22" width="12" height="72" fill="#0E4B3A" />
              <path d="M50 22l6-13 6 13zM74 22l6-13 6 13zM98 22l6-13 6 13z" fill="#0B0907" />
            </svg>
          </div>
          <Part {...part("soldout", "Pencil set, sold out, with an Add to cart button")}>
            <div data-testid="pencil-set">
              <p>
                <strong>Pencil set</strong>
                <br />
                Sold out
              </p>
              <button type="button" tabIndex={-1} className="mt-2 bg-[#0E4B3A] px-3.5 py-2 text-base font-bold text-[#FFFDF8]">
                Add to cart
              </button>
            </div>
          </Part>
        </div>
      </div>

      <Part {...part("total", "Cart: 2 notebooks at Rp 25,000 each, total Rp 45,000")} className="bg-[#EFE4CF]">
        <div className="flex flex-wrap justify-between gap-x-5">
          <p>2 × Notebook, Rp 25,000 each</p>
          <p>
            <strong data-testid="total">Total Rp 45,000</strong>
          </p>
        </div>
      </Part>

      <Part {...part("email", "Email field that only shows the hint: Your email")}>
        <input
          type="email"
          tabIndex={-1}
          readOnly
          placeholder="Your email"
          className="w-full border border-[#0B0907] bg-[#FFFDF8] px-3 py-2.5 placeholder:text-[#6B5842]"
        />
      </Part>

      <div className="flex flex-wrap gap-x-4 gap-y-2">
        <Part {...part("link", "Link: Delivery information")}>
          <a href="#" tabIndex={-1} className="underline underline-offset-4">
            Delivery information
          </a>
        </Part>
        <Part {...part("returns", "Link: Returns")}>
          <a href="#bugs" tabIndex={-1} className="underline underline-offset-4">
            Returns
          </a>
        </Part>
      </div>

      {hunt.scanning ? <div aria-hidden="true" className="scan-line absolute inset-x-0 top-full h-1.5 bg-[#A32E16]" /> : null}
    </div>
  );
}

function Part({ id, label, hunt, onPick, className, children }) {
  const finder = finderOf(hunt, id);
  const byVisitor = Boolean(hunt.found[id]);
  const mark = finder ?? (hunt.wrong[id] ? "Fine" : null);

  let border = "border-[3px] border-transparent hover:border-[#0B0907]";
  let tag = "bg-[#6B5842]";
  if (byVisitor) {
    border = "border-[3px] border-[#0E4B3A]";
    tag = "bg-[#0E4B3A]";
  } else if (finder) {
    border = "border-[3px] border-dashed border-[#A32E16]";
    tag = "bg-[#A32E16]";
  } else if (mark) {
    border = "border border-[#6B5842]";
  }

  return (
    <div data-spot={id} className={clsx("relative flex min-h-[44px] items-center px-2.5 py-2", className)}>
      <div data-sample aria-hidden="true" className="min-w-0 flex-1">
        {children}
      </div>
      <button type="button" aria-label={label} onClick={() => onPick(id)} className={clsx("spot absolute inset-0", border)} />
      {mark ? (
        <span
          className={clsx(
            "pointer-events-none absolute -top-3 right-0 whitespace-nowrap px-2 py-1 text-sm font-bold leading-none text-[#FFFDF8]",
            tag
          )}
        >
          {mark}
        </span>
      ) : null}
    </div>
  );
}
