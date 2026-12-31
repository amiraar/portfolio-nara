/**
 * app/page.jsx — Public portfolio page.
 * Renders all portfolio sections + sticky nav + chat widget.
 */

"use client";

import { MotionConfig } from "motion/react";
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
import Footer from "@/components/portfolio/Footer";
import ChatWidget from "@/components/chat/ChatWidget";

export default function HomePage() {
  /**
   * Called by Hero's "Chat with Kaia" CTA button.
   * Programmatically opens the chat widget via custom event.
   */
  function handleChatOpen() {
    // The chat widget manages its own state; we dispatch a custom event
    window.dispatchEvent(new CustomEvent("open_chat_widget"));
  }

  return (
    // reducedMotion="user": Motion skips transform animations when the OS asks for reduced motion.
    <MotionConfig reducedMotion="user">
      <div className="site">
      <Nav />
      <main>
        <Hero onChatOpen={handleChatOpen} />
        <ApprovalRace />
        <BugHunt />
        <About />
        <Experience />
        <Projects />
        <Skills />
        <Education />
        <Certificates />
        <Contact />
      </main>
      <Footer />
      <ChatWidget />
      </div>
    </MotionConfig>
  );
}
