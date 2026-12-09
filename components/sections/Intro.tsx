"use client";
/**
 * 01 The Signal — the paper half of the chapter, right under the hero.
 *
 * (a) asymmetric opener: chapter caption far right, a portrait ink media block with the generative
 *     "crossing waves", small captions floating around it and one ruled arrow link;
 * (b) the manifesto as a full-width display statement with inline pictos;
 * (c) landscape media on cols 3–6 + lede and the four audience paths on cols 7–12;
 * (d) two ruled ticker lines.
 *
 * Client file only because the audience links store intent and track on click; everything here is
 * still rendered on the server, and nothing is hidden without JS.
 */
import { AUDIENCES, TICKER_FRONTS, TICKER_PLATFORMS, type AudienceId } from "@/lib/content";
import { BRAND } from "@/lib/brand";
import { setIntent } from "@/lib/intent";
import { track } from "@/lib/track";
import { ArrowLink, Col, Container, Display, Grid, MediaBlock, Picto, PictoBox, type PictoName } from "@/components/ui";
import { FadeUp, Marquee } from "@/components/motion";
import { cn } from "@/lib/cn";

/* ------------------------------ generative media ----------------------------- */

const f = (n: number) => n.toFixed(1);

/** Two bundles of lines that meet, cross and fan out again. Deterministic, so server and client agree. */
function bundle(dir: 1 | -1, lines = 15, steps = 56) {
  const paths: string[] = [];
  for (let i = 0; i < lines; i++) {
    const k = i - (lines - 1) / 2;
    let d = "";
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const y = -20 + 540 * t;
      const centre = 200 + dir * 132 * Math.cos(Math.PI * 1.22 * t - 0.26);
      // one bundle fans out towards the bottom, the other towards the top
      const fan = dir === 1 ? 3.2 + 11.5 * t * t : 3.2 + 11.5 * (1 - t) * (1 - t);
      const ripple = 5 * Math.sin(Math.PI * 2 * (1.6 * t + i * 0.045)) * (dir === 1 ? t : 1 - t);
      d += `${s ? "L" : "M"}${f(centre + k * fan + ripple)} ${f(y)}`;
    }
    paths.push(d);
  }
  return paths;
}
const WAVES_A = bundle(1);
const WAVES_B = bundle(-1);

function CrossingWaves() {
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" focusable="false">
      <g stroke="var(--color-paper)" strokeWidth="0.9">
        {WAVES_B.map((d, i) => (
          <path key={i} d={d} vectorEffect="non-scaling-stroke" opacity={f(0.34 + 0.6 * (i / (WAVES_B.length - 1)))} />
        ))}
      </g>
      <g stroke="var(--color-lime)" strokeWidth="1.1">
        {WAVES_A.map((d, i) => (
          <path key={i} d={d} vectorEffect="non-scaling-stroke" opacity={f(1 - 0.55 * (i / (WAVES_A.length - 1)))} />
        ))}
      </g>
    </svg>
  );
}

/** "O alcance passa. A relevância ecoa." — one straight line passing through, rings that keep echoing. */
const RINGS = Array.from({ length: 17 }, (_, i) => 14 * Math.pow(1.235, i));

function EchoRings() {
  return (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true" focusable="false">
      <g stroke="var(--color-paper)" strokeWidth="0.9">
        {RINGS.map((r, i) => (
          <circle key={i} vectorEffect="non-scaling-stroke" cx="178" cy="236" r={f(r)} opacity={f(Math.max(0.16, 1 - i * 0.055))} />
        ))}
      </g>
      <path d="M-10 236H610" stroke="var(--color-lime)" strokeWidth="1.5" />
      <path d="M172 230h12v12h-12z" fill="var(--color-lime)" />
    </svg>
  );
}

/* ---------------------------------- pieces ---------------------------------- */

function AudiencePath({ id, label, last }: { id: AudienceId; label: string; last: boolean }) {
  return (
    <li>
      <ArrowLink
        href={id === "esporte" ? "#sports" : "#contato"}
        last={last}
        onClick={() => {
          setIntent({ audience: id });
          track("audience_path_selected", { location: "intro", audience: id });
        }}
      >
        {label}
      </ArrowLink>
    </li>
  );
}

/**
 * Ruled ticker line. Moves as a marquee (pauses on hover and keyboard focus); in static mode the
 * duplicate is hidden and the items simply wrap, so nothing is clipped.
 */
function Ticker({ label, items, picto, reverse, className }: { label: string; items: readonly string[]; picto: PictoName; reverse?: boolean; className?: string }) {
  return (
    <div
      role="group"
      aria-label={label}
      tabIndex={0}
      className={cn(
        "group/tk py-[0.3em]",
        "in-data-[fx=static]:[&_[data-marquee]]:whitespace-normal",
        "in-data-[fx=static]:[&_[data-marquee-track]]:w-full in-data-[fx=static]:[&_[data-marquee-track]]:shrink in-data-[fx=static]:[&_[data-marquee-track]]:flex-wrap",
        "in-data-[fx=static]:[&_[data-marquee-track]]:justify-start in-data-[fx=static]:[&_[data-marquee-track]]:gap-y-[0.2em] in-data-[fx=static]:[&_[data-marquee-track]]:pr-0",
        "in-data-[fx=static]:[&_[data-marquee-track][aria-hidden]]:hidden",
        className,
      )}
    >
      <Marquee className="voice-ui" duration={reverse ? 44 : 38} reverse={reverse} gap="1.1em">
        {items.map((t) => (
          <span key={t} className="inline-flex items-center gap-[1.1em] whitespace-nowrap">
            {t}
            <Picto name={picto} className="h-[0.56em]" />
          </span>
        ))}
      </Marquee>
    </div>
  );
}

/* ---------------------------------- section --------------------------------- */

export default function Intro() {
  return (
    <section id="sinal" aria-labelledby="sinal-titulo">
      {/* (a) opener */}
      <Container className="pt-[1.1rem] md:pt-[1.4rem]">
        <Grid>
          <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
            ©{BRAND.name}
            <span className="block">
              01 / 08 <span lang="en" className="whitespace-nowrap">The Signal</span>
            </span>
          </Col>
        </Grid>

        <div className="grid-page voice-ui mt-[2.6em] grid-rows-[auto_auto_auto_1fr_auto] md:mt-[3.4em] md:grid-rows-[auto_auto]">
          <p className="col-span-2 row-start-1 md:col-span-4 md:col-start-5 md:pb-[0.3em]">Pessoas.</p>
          <p className="col-span-2 row-start-2 md:col-start-3 md:pt-[0.5em] md:text-right">Marcas.</p>
          <p className="col-span-2 row-start-3 md:col-span-3 md:col-start-9 md:row-start-2 md:pt-[5.6em]">Conexões.</p>
          <MediaBlock
            depixelate="blocks"
            aspect="none"
            className="col-span-2 col-start-3 row-span-4 row-start-1 aspect-[5/7] md:col-span-4 md:col-start-5 md:row-span-1 md:row-start-2"
          >
            <CrossingWaves />
          </MediaBlock>
          <div className="col-span-4 row-start-5 mt-[1.6em] md:col-span-4 md:col-start-9 md:row-start-2 md:mt-0 md:self-end">
            <ArrowLink href="#sobre">Mais que alcance. Relevância.</ArrowLink>
          </div>
        </div>
      </Container>

      {/* (b) statement */}
      <Container className="pt-section">
        <Display as="h2" id="sinal-titulo" reveal>
          <PictoBox cells={["01", ["The", "Signal"]]} /> Acreditamos que influência começa com autenticidade. Que conexões reais geram oportunidades reais. E que
          grandes marcas não são construídas apenas pelo alcance, mas pela relevância que conquistam na vida das pessoas.
          <Picto name="waves" sup />
        </Display>
      </Container>

      {/* (c) media + lede + audience paths */}
      <Container className="pt-section-half">
        <Grid className="gap-y-[2.2rem]">
          <Col md={4} mdStart={3}>
            <MediaBlock depixelate="blocks" aspect="landscape">
              <EchoRings />
            </MediaBlock>
            <p className="voice-ui mt-[0.7em]">
              O alcance passa.
              <span className="block pl-[2.6em]">A relevância ecoa.</span>
            </p>
          </Col>
          <Col md={6} mdStart={7}>
            <FadeUp as="p" className="voice-ui text-pretty">
              A Echo Digital é um hub. Estratégia, creators, conteúdo, mídia, comércio e dados trabalham como um sistema só, com uma equipe responsável do
              começo ao fim. Onde dá para automatizar, a gente automatiza. Onde precisa de gente, tem gente.
            </FadeUp>
            <nav aria-label="Por onde você quer começar?" className="mt-[2.4rem] md:mt-[3.4rem]">
              <ul>
                {AUDIENCES.map((a, i) => (
                  <AudiencePath key={a.id} id={a.id} label={a.label} last={i === AUDIENCES.length - 1} />
                ))}
              </ul>
            </nav>
          </Col>
        </Grid>
      </Container>

      {/* (d) tickers */}
      <Container className="pt-section">
        <Ticker label="Frentes" items={TICKER_FRONTS} picto="pixel-cross" className="border-y-2" />
        <Ticker label="Plataformas" items={TICKER_PLATFORMS} picto="star4" reverse className="border-b-2" />
      </Container>
    </section>
  );
}
