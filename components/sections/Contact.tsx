/**
 * 08 The Next Echo (#contato) — the closing statement, direct channels and the briefing form.
 *
 * (a) chapter caption + the statement in mega serif across the top;
 * (b) cols 1–5: lede, a ruled index of direct channels (only verified ones), small print;
 *     cols 7–12: the three-step briefing form on paper, ruled fields, no box.
 *
 * Server Component; the form is the only client leaf.
 */
import { BRAND } from "@/lib/brand";
import { ArrowLink, Col, Container, Display, Grid, Label, Lede, Picto, PictoBox, Small, TextLink } from "@/components/ui";
import { FadeUp } from "@/components/motion";
import ContactForm from "@/components/engine/ContactForm";

export default function Contact() {
  const hasEmail = Boolean(BRAND.email);
  const hasWhatsapp = Boolean(BRAND.whatsapp);
  return (
    <section id="contato" aria-labelledby="contato-titulo">
      <Container className="pt-section">
        <Grid>
          <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
            08 / 08 <span lang="en" className="block md:whitespace-nowrap">The Next Echo</span>
          </Col>
        </Grid>

        <div className="mt-[2.6rem] border-t-2 pt-[0.9rem] md:mt-[4rem] md:pt-[1.1rem]">
          {/* "começa aqui." is kept together with a no-break space, not `whitespace-nowrap`: a nowrap box
              cannot shrink, and with visitor text spacing (WCAG 1.4.12) it was wider than a 320–360px
              screen. The display voices break it only when the pair does not fit a line on its own. */}
          <Display as="h2" size="mega" reveal id="contato-titulo">
            <PictoBox cells={["08", ["Next", "Echo"]]} className="text-[0.78em]" /> O próximo grande eco <em>começa{"\u00A0"}aqui.</em>
            <Picto name="arcs" sup />
          </Display>
        </div>

        <Grid className="mt-[3.2rem] gap-y-[4.5rem] md:mt-[6rem]">
          <Col md={5}>
            <FadeUp>
              <Lede className="max-w-[21em]">
                Conte o que você quer construir. Diga o objetivo e a faixa de verba: voltamos com um caminho, um casting inicial e o que dá para automatizar.
              </Lede>
            </FadeUp>

            <div className="mt-[3.2rem] md:mt-[5rem]">
              <Label as="h3" className="pb-[0.5em]">
                Canais diretos
              </Label>
              <ArrowLink href={BRAND.instagram.digital.url} meta="Instagram">
                {BRAND.instagram.digital.handle}
              </ArrowLink>
              <ArrowLink href={BRAND.instagram.sports.url} meta="Instagram" last={!hasEmail && !hasWhatsapp}>
                {BRAND.instagram.sports.handle}
              </ArrowLink>
              {hasEmail ? (
                <ArrowLink href={`mailto:${BRAND.email}`} meta="E-mail" arrow="arrow-right" last={!hasWhatsapp}>
                  {BRAND.email}
                </ArrowLink>
              ) : null}
              {hasWhatsapp ? (
                <ArrowLink href={`https://wa.me/${BRAND.whatsapp}`} meta="WhatsApp" last>
                  Conversar pelo WhatsApp
                </ArrowLink>
              ) : null}
            </div>

            <Small className="mt-[1.6rem] max-w-[30em]">
              Três etapas: perfil, objetivo e contato. Seus dados são usados apenas para responder ao seu contato, conforme a{" "}
              <TextLink href="/privacidade">Política de Privacidade</TextLink>.
            </Small>
          </Col>

          <Col md={6} mdStart={7} className="relative">
            <ContactForm />
          </Col>
        </Grid>
      </Container>
    </section>
  );
}
