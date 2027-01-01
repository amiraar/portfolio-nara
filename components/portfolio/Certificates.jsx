"use client";

import { useState } from "react";
import Section from "@/components/shared/Section";
import CertificateDesk from "@/components/portfolio/CertificateDesk";
import CertificateViewer from "@/components/portfolio/CertificateViewer";

export default function Certificates() {
  const [open, setOpen] = useState(null);

  return (
    <>
      <Section id="certificates" ground="pink" title="Every certificate. Read the small print." loud>
        <CertificateDesk onOpen={setOpen} />
      </Section>

      {open ? <CertificateViewer key={open.id} certificate={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
