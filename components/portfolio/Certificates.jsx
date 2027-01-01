"use client";

import { useState } from "react";
import Image from "next/image";
import { CERTIFICATES, CERTIFICATE_GROUPS } from "@/lib/certificates";
import Section from "@/components/shared/Section";
import CertificateViewer from "@/components/portfolio/CertificateViewer";

export default function Certificates() {
  const [open, setOpen] = useState(null);

  return (
    <>
      <Section id="certificates" ground="pink" title="Every certificate. Read the small print." loud>
        <div className="site-wide space-y-14 pb-[clamp(56px,7vw,104px)]">
          {CERTIFICATE_GROUPS.map((group) => {
            const items = CERTIFICATES.filter((cert) => cert.group === group.id);
            if (!items.length) return null;
            return (
              <div key={group.id}>
                <h3 className="subhead text-3xl">{group.label}</h3>
                <div className="mt-6 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((cert) => (
                    <CertificateCard key={cert.id} cert={cert} onOpen={() => setOpen(cert)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {open ? <CertificateViewer key={open.id} certificate={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function CertificateCard({ cert, onOpen }) {
  const count = cert.pages.length;

  return (
    // Compact row on phones so six cards don't become a very long scroll
    <article className="group relative flex gap-4 border-t border-border pt-4 text-base leading-snug sm:flex-col">
      <div className="relative aspect-[1.414] w-28 flex-shrink-0 self-start overflow-hidden bg-white sm:w-full">
        <Image
          src={cert.pages[0].src}
          alt=""
          fill
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 112px"
          className="object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <p className="font-mono text-sm text-text-muted">
          {cert.date}
          {count > 1 ? ` · ${count} certificates` : ""}
        </p>
        <h4 className="mt-1 text-lg font-bold leading-snug">{cert.title}</h4>
        <p className="mt-1">{cert.issuer}</p>
        {cert.summary ? <p className="mt-2 text-text-muted">{cert.summary}</p> : null}
        {/* ::after makes the whole card clickable */}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`View certificate: ${cert.title}, ${cert.issuer}`}
          onClick={onOpen}
          className="mt-auto pt-3 font-bold underline underline-offset-4 after:absolute after:inset-0 after:content-[''] group-hover:text-accent"
        >
          View certificate
        </button>
      </div>
    </article>
  );
}
