/**
 * FAQ (#faq) — counted heading, then the questions as a Radix accordion of ruled rows in the right half.
 *
 * Answers are force-mounted, so they are in the server HTML while closed (crawlers, find-in-page tools).
 * Without JavaScript the accordion cannot open, so a <noscript> rule shows every answer.
 * Also emits the FAQPage and Services ItemList structured data.
 */
import { SITE_URL } from "@/lib/brand";
import { FAQ } from "@/lib/content";
import { VERTICALS } from "@/lib/verticals";
import { Accordion, AccordionItem, Col, Container, CountHeading, Grid, Lede } from "@/components/ui";

const ld = (o: object) => ({ __html: JSON.stringify(o).replace(/</g, "\\u003c") });

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const servicesLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Verticais estratégicas da Echo Digital",
  itemListElement: VERTICALS.map((v, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item: { "@type": "Service", name: v.name, description: v.line, provider: { "@id": `${SITE_URL}/#org` }, areaServed: "BR" },
  })),
};

const two = (n: number) => String(n).padStart(2, "0");

export default function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-titulo">
      <Container className="pt-section">
        <CountHeading as="h2" id="faq-titulo" count={two(FAQ.length)} countLabel={`${FAQ.length} perguntas`}>
          Perguntas frequentes
        </CountHeading>

        <Grid className="mt-[1.4rem] gap-y-[1.6rem] border-t-2 pt-[0.9rem] md:mt-[2rem] md:border-t-0 md:pt-0">
          <Col md={5} className="md:border-t-2 md:pt-[0.5em]">
            <Lede>Antes de começar</Lede>
          </Col>
          <Col md={6} mdStart={7}>
            <Accordion type="multiple">
              {FAQ.map((f, i) => (
                <AccordionItem key={f.q} value={`faq-${i}`} title={f.q} forceMount data-testid="faq-item">
                  {f.a}
                </AccordionItem>
              ))}
            </Accordion>
          </Col>
        </Grid>
      </Container>

      {/* No JavaScript: the triggers cannot open anything, so every answer is shown. */}
      <noscript>
        <style>{`#faq [data-state="closed"][role="region"]{display:block!important}`}</style>
      </noscript>
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(faqLd)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={ld(servicesLd)} />
    </section>
  );
}
