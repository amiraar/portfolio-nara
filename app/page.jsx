/**
 * app/page.jsx — Public portfolio page.
 * Renders all portfolio sections + sticky nav + chat widget.
 */

"use client";

import { MotionConfig } from "motion/react";
import BugCounter from "@/components/portfolio/BugCounter";
import Nav from "@/components/portfolio/Nav";
import Hero from "@/components/portfolio/Hero";
import ApprovalRace from "@/components/portfolio/ApprovalRace";
import BugHunt from "@/components/portfolio/BugHunt";
import About from "@/components/portfolio/About";
import Experience from "@/components/portfolio/Experience";
import Projects from "@/components/portfolio/Projects";
import Skills from "@/components/portfolio/Skills";
import Education from "@/components/portfolio/Education";
import Certificates from "@/components/portfolio/Certificates";
import Contact from "@/components/portfolio/Contact";
import Tape from "@/components/portfolio/Tape";
import Footer from "@/components/portfolio/Footer";
import ChatWidget from "@/components/chat/ChatWidget";
import { useIdleLayout } from "@/components/portfolio/useIdleLayout";

export default function HomePage() {
  useIdleLayout();

  return (
    // reducedMotion="user": Motion skips transform animations when the OS asks for reduced motion.
    <MotionConfig reducedMotion="user">
      <div className="site">
        <Nav />
        <main id="main" tabIndex={-1} className="focus-visible:!outline-none">
          <Hero />
          <ApprovalRace />
          <BugHunt />
          <Projects />
          <Tape section="projects" />
          <Experience />
          <Tape section="experience" />
          <About />
          <Skills />
          <Education />
          <Certificates />
          <Contact />
        </main>
        <Footer />
        <BugCounter />
        <ChatWidget />
      </div>
    </MotionConfig>
  );
}
