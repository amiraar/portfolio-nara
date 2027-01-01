"use client";

import ReportBug from "@/components/portfolio/ReportBug";
import { useEscapedBugs } from "@/components/portfolio/useEscapedBugs";
import { isLoose } from "@/lib/escapedBugs";

/** A made-up label from the sample shop. It is only here while visitors hunt for the escaped bugs. */
export default function ParcelLabel() {
  const [escape] = useEscapedBugs();
  // DELIBERATELY WRONG while the bug "date" is loose: see lib/escapedBugs.js.
  const day = isLoose(escape, "date") ? "31 February 2027" : "28 February 2027";

  return (
    <div className="max-w-[420px]">
      {escape.hunting ? (
        <div
          data-testid="parcel"
          className="mt-14 bg-[#FFFDF8] px-5 py-4 font-mono text-base leading-snug text-[#0B0907] shadow-[5px_6px_0_rgb(11_9_7/0.22)] [rotate:-1.5deg]"
        >
          <p className="border-b border-dashed border-current pb-2 font-bold">Sample Stationery</p>
          <p className="mt-3">1 parcel: 2 notebooks</p>
          <p className="mt-1">
            Delivery: <strong data-testid="delivery-day">{day}</strong>
          </p>
          <p className="mt-3 text-sm">A made-up label from the shop above.</p>
        </div>
      ) : null}
      <ReportBug place="parcel" />
    </div>
  );
}
