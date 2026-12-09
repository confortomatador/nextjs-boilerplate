/**
 * 03 The Constellation — Soluções.
 *
 * (a) chapter caption far right, the statement in display serif, a small lede in the right half;
 * (b) counted heading "Soluções (07)" sitting on the interactive index: the Echo Constellation
 *     diagram (left half) and the seven verticals as ruled rows with their panel (right half);
 * (c) the capabilities: a giant display statement with pictos, then three ruled index rows.
 *
 * Server Component; the only client island is the constellation itself. All text is in the HTML.
 */
import { CAPABILITIES, VERTICALS } from "@/lib/verticals";
import { Col, Container, CountHeading, Display, Grid, Lede, Picto, PictoBox, type PictoName } from "@/components/ui";
import { FadeUp } from "@/components/motion";
import Constellation from "@/components/engine/Constellation";

const COUNT = String(VERTICALS.length).padStart(2, "0");

/** Rows follow the order of the statement: Criamos. Captamos. Conectamos. */
const ORDER = ["Criamos", "Captamos", "Conectamos"] as const;
const CAPS = ORDER.map((k) => CAPABILITIES.find((c) => c.kicker === k)).filter((c) => c !== undefined);
const CAP_PICTO: Record<(typeof ORDER)[number], PictoName> = { Criamos: "star4", Captamos: "arcs", Conectamos: "waves" };

export default function Services() {
  return (
    <section id="solucoes" aria-labelledby="solucoes-titulo">
      {/* (a) opener */}
      <Container className="pt-section">
        <Grid>
          <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
            03 / 08{" "}
            <span lang="en" className="block md:whitespace-nowrap">
              The Constellation
            </span>
          </Col>
        </Grid>
        <Display reveal className="mt-[0.9em] md:mt-[1.1em]">
          <PictoBox cells={[COUNT, ["Echo", "Hub"]]} /> Sete verticais. <span className="md:whitespace-nowrap">Uma força conectada.</span>
          <Picto name="ring" sup />
        </Display>
        <Grid className="mt-[2.2rem] md:mt-[3rem]">
          <Col span={3} start={2} md={6} mdStart={7}>
            <FadeUp>
              <Lede className="max-w-[26em]">Cada vertical funciona sozinha. Juntas, compartilham os mesmos dados, o mesmo time e o mesmo relatório.</Lede>
            </FadeUp>
          </Col>
        </Grid>
      </Container>

      {/* (b) counted heading + the index */}
      <Container className="pt-section-half">
        <CountHeading id="solucoes-titulo" count={COUNT} countLabel={`${VERTICALS.length} verticais`} className="pb-[0.35em]">
          Soluções
        </CountHeading>
        <Constellation />
      </Container>

      {/* (c) capabilities */}
      <Container className="pt-section">
        {/* From md up the break is forced after the first word: a sup picto on line 2 would otherwise
            land on the descender of "Captamos" above it. "Criamos." has no descenders.
            Only the last letter, the full stop and the picto are kept together: a whole-word nowrap
            cannot shrink, so with visitor text spacing (WCAG 1.4.12) "Conectamos." would be wider than
            a 320–360px screen. The display voices break a word that does not fit (globals.css); that
            never applies in the default layout, where every word fits. */}
        <Display as="h3" size="mega" reveal id="capacidades-titulo">
          {ORDER.map((k, i) => (
            <span key={k}>
              {k.slice(0, -1)}
              <span className="whitespace-nowrap">
                {k.slice(-1)}.<Picto name={CAP_PICTO[k]} sup />
              </span>
              {i === 0 ? (
                <>
                  <span className="md:hidden"> </span>
                  <br className="hidden md:inline" />
                </>
              ) : i < ORDER.length - 1 ? (
                " "
              ) : null}
            </span>
          ))}
        </Display>
        <div className="voice-ui mt-[1.4em] border-b-2 md:mt-[2em]">
          {CAPS.map((c) => (
            <div key={c.kicker} className="grid-page border-t-2 py-[max(0.42em,10px)]">
              <p className="text-soft col-span-4 whitespace-nowrap md:col-span-3 lg:col-span-2">
                <Picto name={CAP_PICTO[c.kicker]} className="mr-[0.4em] h-[0.6em]" />
                {c.kicker}
              </p>
              <h4 className="col-span-3 col-start-2 pt-[0.5em] md:col-span-3 md:col-start-4 md:pt-0 lg:col-span-4 lg:col-start-3">{c.title}</h4>
              <p className="text-body col-span-3 col-start-2 pb-[0.9em] pt-[0.5em] text-pretty md:voice-ui md:col-span-6 md:col-start-7 md:py-0">{c.line}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
