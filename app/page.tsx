import type { Metadata } from "next";
import Header from "@/components/site/Header";
import Footer from "@/components/site/Footer";
import Hero from "@/components/sections/Hero";
import Intro from "@/components/sections/Intro";
import Work from "@/components/sections/Work";
import Services from "@/components/sections/Services";
import Creator from "@/components/sections/Creator";
import Sports from "@/components/sections/Sports";
import Frequency from "@/components/sections/Frequency";
import Lab from "@/components/sections/Lab";
import Contact from "@/components/sections/Contact";
import Faq from "@/components/sections/Faq";

/** The canonical lives on the page, not in the root layout, so /404 and other routes do not inherit the home's. */
export const metadata: Metadata = { alternates: { canonical: "/" } };

/**
 * The eight chapters, in order. Each section brings its own id, container and top spacing:
 * 01 The Signal (Hero + Intro) · 02 Echo in Action · 03 The Constellation · 04 Creator Economy ·
 * 05 Echo Sports · 06 Our Frequency · 07 Signal Lab · 08 The Next Echo (Contact + FAQ).
 * The Header is fixed and blended, so it must stay outside <main>.
 */
export default function Home() {
  return (
    <>
      <Header />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <Hero />
        <Intro />
        <Work />
        <Services />
        <Creator />
        <Sports />
        <Frequency />
        <Lab />
        <Contact />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
