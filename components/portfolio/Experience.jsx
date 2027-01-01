"use client";

import { useState } from "react";
import { usePortfolioContent } from "@/lib/usePortfolioContent";
import { PORTFOLIO_DEFAULTS } from "@/lib/portfolioDefaults";
import Section from "@/components/shared/Section";
import { certificatesForExperience } from "@/lib/certificates";
import { rolesTitle } from "@/lib/sectionTitles";
import CertificateViewer from "@/components/portfolio/CertificateViewer";

export default function Experience() {
  const { data: items } = usePortfolioContent("experience", PORTFOLIO_DEFAULTS.experience);
  const [openCertificate, setOpenCertificate] = useState(null);

  return (
    <>
      <Section id="experience" ground="violet" title={rolesTitle(items)} loud>
        <div className="site-wide pb-[clamp(56px,7vw,104px)]">
        {(items ?? []).map((exp, i) => (
          <ExperienceItem
            key={`${exp.company}-${exp.role}-${i}`}
            exp={exp}
            onOpenCertificate={setOpenCertificate}
          />
        ))}
        </div>
      </Section>

      {openCertificate ? (
        <CertificateViewer
          key={openCertificate.id}
          certificate={openCertificate}
          onClose={() => setOpenCertificate(null)}
        />
      ) : null}
    </>
  );
}

function ExperienceItem({ exp, onOpenCertificate }) {
  return (
    <article className="grid gap-x-10 gap-y-3 border-t border-border py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <p className="font-mono text-sm text-text-muted">{exp.period}</p>
        <h3 className="subhead mt-2 text-2xl">{exp.role}</h3>
        <p className="mt-1 text-text-muted">{exp.company}</p>
      </div>
      <div>
        <p className="max-w-[42em]">{exp.description}</p>
        {exp.tags?.length ? <p className="mt-3 font-mono text-sm text-text-muted">{exp.tags.join(", ")}</p> : null}
        {certificatesForExperience(exp).map((cert) => (
          <button
            key={cert.id}
            type="button"
            onClick={() => onOpenCertificate(cert)}
            className="btn mt-4 border border-current"
          >
            {cert.pages.length > 1 ? `View certificates (${cert.pages.length})` : "View certificate"}
          </button>
        ))}
      </div>
    </article>
  );
}
