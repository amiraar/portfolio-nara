"use client";

import { useState } from "react";
import Image from "next/image";
import { clsx } from "clsx";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import { educationTitle } from "@/lib/sectionTitles";
import Section from "@/components/shared/Section";
import PhotoViewer from "@/components/portfolio/PhotoViewer";
import cutout from "@/public/graduation/cutout-cum-laude.webp";
import screens from "@/public/graduation/campus-screens.webp";
import wall from "@/public/graduation/campus-wall.webp";
import stage from "@/public/graduation/commencement-stage.webp";

// Graduation details are static (not dashboard-editable): they come from the
// commencement itself, Ahmad Dahlan University, 9 November 2024.
const GRADUATION_DATE = "9 Nov 2024";

// A curated three: the large tile plus two stacked beside it. The garden shot
// is left out because the cutout beside the degree comes from it.
// `position` keeps the face in frame when a tile crops the photo.
const PHOTOS = [
  { src: screens, alt: "Amirul leaning on a carved white screen wall, arms crossed, wearing a cum laude sash", caption: "Cum laude, Ahmad Dahlan University", position: "62% 60%" },
  { src: stage, alt: "Amirul in a graduation gown pointing at his diploma in front of the commencement stage", caption: "Commencement, 9 November 2024", position: "50% 30%" },
  { src: wall, alt: "Amirul in a graduation cap leaning on a red granite wall and looking aside", caption: "Campus, Yogyakarta", position: "45% 55%" },
];

export default function Education() {
  const [openPhoto, setOpenPhoto] = useState(null);
  const { data } = usePortfolioContent("education", PORTFOLIO_DEFAULTS.education);

  const facts = [
    ["GPA", data.gpa],
    ["Honours", "Cum laude"],
    ["Studied", data.period],
    ["Graduated", GRADUATION_DATE],
    ["Location", data.location],
  ].filter(([, value]) => value);

  return (
    <>
      <Section id="education" ground="cream" title={educationTitle(data)}>
        <div className="grid items-end gap-x-16 gap-y-10 border-b border-border md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="md:pb-12">
            <h3 className="subhead text-[clamp(30px,3.6vw,48px)]">{data.university}</h3>
            <p className="mt-2 text-xl">{data.degree}</p>
            <dl className="mt-8">
              {facts.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-6 border-t border-border py-3">
                  <dt className="font-bold">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Image
            src={cutout}
            alt="Amirul at graduation in a batik shirt and cap, wearing the cum laude sash and medal"
            placeholder="blur"
            sizes="(min-width: 1024px) 280px, 240px"
            className="mx-auto h-auto w-[240px] lg:w-[280px]"
          />
        </div>

        <div className="mt-14 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="subhead text-3xl">Graduation day</h3>
          <p className="font-mono text-sm text-text-muted">9 November 2024 · Yogyakarta</p>
        </div>

        {/* Large tile + two stacked from md up, two columns on phones */}
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:grid-rows-[repeat(2,220px)] md:gap-4 lg:grid-rows-[repeat(2,300px)]">
          {PHOTOS.map((photo, i) => (
            <li key={photo.src.src} className={clsx(i === 0 && "col-span-2 row-span-2")}>
              <button
                type="button"
                onClick={() => setOpenPhoto(i)}
                aria-label={`View photo: ${photo.alt}`}
                className="relative block aspect-[4/5] h-full w-full cursor-zoom-in overflow-hidden rounded-[18px] bg-surface-2 md:aspect-auto"
              >
                <Image
                  src={photo.src}
                  alt=""
                  fill
                  placeholder="blur"
                  sizes={i === 0 ? "(min-width: 1280px) 750px, (min-width: 768px) 66vw, 100vw" : "(min-width: 1280px) 370px, (min-width: 768px) 33vw, 50vw"}
                  style={{ objectPosition: photo.position }}
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      </Section>

      {openPhoto !== null ? (
        <PhotoViewer
          photos={PHOTOS}
          startIndex={openPhoto}
          title="Graduation photos"
          onClose={() => setOpenPhoto(null)}
        />
      ) : null}
    </>
  );
}
