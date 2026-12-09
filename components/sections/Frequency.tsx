/**
 * 06 Our Frequency (#sobre) — purpose, principles and people.
 *
 * (a) chapter caption + heading, then the MISSION as the giant full-width statement of the chapter;
 * (b) a generative plate (four monoline signals, one per value) with floating captions, and the VISION in the right half;
 * (c) VALUES as a counted, numbered ruled index;
 * (d) the one lime moment: the people statement as a full-bleed band (ink on lime);
 * (e) the people paragraph, the team as ruled rows and the Instagram arrow link.
 *
 * Server Component, no client code of its own. Mission, vision and values are verbatim from lib/brand.ts.
 * The plate drifts with CSS only; static / reduced motion show the untranslated frame.
 */
import { BRAND, INSTITUTIONAL } from "@/lib/brand";
import { TEAM } from "@/lib/content";
import { ArrowLink, Col, Container, CountHeading, Display, Grid, Lede, MediaBlock, Mono, Picto, PictoBox, Small } from "@/components/ui";
import { FadeUp } from "@/components/motion";

const two = (n: number) => String(n).padStart(2, "0");
const r = (n: number) => Math.round(n * 10) / 10;

/* ------------------------------ signal plate ------------------------------ */

const VB_W = 800;
const VB_H = 1000;
/** Vertical centre of each of the four lanes. */
const LANES = [205, 425, 645, 865] as const;

function sine(y: number, amp: number, period: number, loop: number, phase = 0) {
  const pts: string[] = [];
  for (let x = 0; x <= VB_W + loop; x += 5) {
    pts.push(`${x},${r(y - amp * Math.sin(((x + phase) / period) * Math.PI * 2))}`);
  }
  return `M${pts.join("L")}`;
}

function steps(y: number, amp: number, period: number, loop: number) {
  let d = `M0,${y + amp}`;
  for (let x = 0; x <= VB_W + loop; x += period) {
    d += `V${y - amp}H${x + period / 2}V${y + amp}H${x + period}`;
  }
  return d;
}

function triangle(y: number, amp: number, period: number, loop: number) {
  let d = `M0,${y}`;
  for (let x = 0; x <= VB_W + loop; x += period) {
    d += `L${x + period / 4},${y - amp}L${(x + (period * 3) / 4)},${y + amp}L${x + period},${y}`;
  }
  return d;
}

/** Each drifting group loops over a whole number of periods, so the loop is seamless. */
const DRIFT_CSS = `
@keyframes freq-a{to{transform:translateX(-200px)}}
@keyframes freq-b{to{transform:translateX(-160px)}}
@keyframes freq-c{to{transform:translateX(-320px)}}
@keyframes freq-d{from{transform:translateX(-100px)}to{transform:translateX(0)}}
@keyframes freq-e{to{transform:translateX(-120px)}}
.freq-a{animation:freq-a 6s linear infinite}
.freq-b{animation:freq-b 7s steps(14) infinite}
.freq-c{animation:freq-c 11s linear infinite}
.freq-d{animation:freq-d 5s linear infinite}
.freq-e{animation:freq-e 8s linear infinite}
`;

function SignalPlate() {
  const [y1, y2, y3, y4] = LANES;
  const stroke = { fill: "none", strokeWidth: 2, vectorEffect: "non-scaling-stroke" as const };
  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label="Quatro sinais de linha única, um para cada valor, coexistindo no mesmo campo."
    >
      <style>{DRIFT_CSS}</style>
      <defs>
        <clipPath id="freq-clip-dest">
          <rect x="0" y={y2 - 80} width="716" height="160" />
        </clipPath>
      </defs>

      {/* lane separators: hairlines, like the page rules */}
      {LANES.map((y) => (
        <path key={y} d={`M0,${y - 110}H${VB_W}`} stroke="currentColor" strokeOpacity="0.28" {...stroke} strokeWidth={1} />
      ))}

      {/* 01 — one signal that keeps its original identity */}
      <g className="freq-a">
        <path d={sine(y1, 52, 200, 200)} stroke="currentColor" {...stroke} />
      </g>

      {/* 02 — a signal that arrives at a destination that matters */}
      <g clipPath="url(#freq-clip-dest)">
        <g className="freq-b">
          <path d={steps(y2, 38, 160, 160)} stroke="currentColor" {...stroke} />
        </g>
      </g>
      <rect x="716" y={y2 - 22} width="44" height="44" fill="var(--color-lime)" />

      {/* 03 — distinct signals coexisting without losing their individuality */}
      <g className="freq-c">
        <path d={sine(y3, 50, 320, 320)} stroke="currentColor" {...stroke} />
      </g>
      <g className="freq-d">
        <path d={triangle(y3, 24, 100, 100)} stroke="var(--color-lime)" {...stroke} />
      </g>

      {/* 04 — a network with many visible voices */}
      <g className="freq-e">
        {[-50, -30, -10, 10, 30, 50].map((dy, i) => (
          <path
            key={dy}
            d={sine(y4 + dy, i % 2 ? 9 : 14, 120, 120, i * 37)}
            stroke={i === 4 ? "var(--color-lime)" : "currentColor"}
            strokeDasharray={i % 3 === 1 ? "2 7" : undefined}
            {...stroke}
          />
        ))}
      </g>
    </svg>
  );
}

/* --------------------------------- section -------------------------------- */

export default function Frequency() {
  const values = INSTITUTIONAL.values;
  return (
    <section id="sobre" aria-labelledby="sobre-titulo">
      {/* (a) opener + mission */}
      <Container className="pt-section">
        <Grid>
          <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
            06 / 08 <span lang="en" className="block md:whitespace-nowrap">Our Frequency</span>
          </Col>
        </Grid>
        <Display as="h2" reveal id="sobre-titulo" className="mt-[0.9em] md:mt-[1.1em]">
          Nossa frequência <span className="whitespace-nowrap">é humana.</span>
          <Picto name="waves" sup />
        </Display>

        <div className="mt-[2.6rem] border-t-2 pt-[0.9rem] md:mt-[4rem] md:pt-[1.1rem]">
          <h3 className="sr-only">Missão</h3>
          <Display size="mega" reveal data-statement="mission">
            <PictoBox cells={["Missão"]} className="text-[0.78em]" /> {INSTITUTIONAL.mission}
            <Picto name="arcs" sup />
          </Display>
        </div>
      </Container>

      {/* (b) plate + vision */}
      <Container className="pt-section-half">
        <Grid className="gap-y-[2.6rem]">
          <Col span={4} md={2} className="hidden xl:block">
            <Small className="md:mt-[0.2em]">
              Fig. 06
              <span className="block">Quatro sinais, um campo</span>
            </Small>
          </Col>
          <Col as="figure" span={4} md={6} className="xl:col-span-4 xl:col-start-3">
            <MediaBlock aspect="portrait" depixelate="blocks">
              <SignalPlate />
              {values.map((v, i) => (
                <Mono
                  key={v.name}
                  aria-hidden="true"
                  className="absolute left-[4%] right-[4%] flex justify-between gap-3 leading-tight"
                  style={{ top: `${((LANES[i] - 96) / VB_H) * 100}%` }}
                >
                  <span>{two(i + 1)}</span>
                  <span className="text-right">{v.name}</span>
                </Mono>
              ))}
            </MediaBlock>
            <figcaption className="mt-3 flex items-baseline justify-between gap-gutter">
              <Small as="span" className="whitespace-nowrap xl:hidden">
                Fig. 06
              </Small>
              <Small as="span" className="max-w-[24em] text-right xl:ml-auto">
                {values[2].metaphor}
              </Small>
            </figcaption>
          </Col>
          <Col span={4} md={6} mdStart={7}>
            <h3 className="sr-only">Visão</h3>
            <Display reveal className="text-pretty" data-statement="vision">
              <PictoBox cells={["Visão"]} /> {INSTITUTIONAL.vision}
            </Display>
          </Col>
        </Grid>
      </Container>

      {/* (c) values */}
      <Container className="pt-section">
        <CountHeading as="h3" id="valores-titulo" count={two(values.length)} countLabel={`${values.length} valores`} className="pb-[0.3em]">
          Valores
        </CountHeading>
        <FadeUp as="div" stagger={0.07}>
          <ol className="border-b-2" aria-labelledby="valores-titulo">
            {values.map((v, i) => (
              <li key={v.name} className="grid-page items-baseline border-t-2 pb-[1.3rem] pt-[0.5rem] md:pb-[1.1rem] md:pt-[0.4rem]">
                <span className="voice-ui text-soft col-span-4 tabular-nums md:col-span-1" aria-hidden="true">
                  {two(i + 1)}
                </span>
                <h4 className="voice-display col-span-4 mt-[0.1em] text-balance md:col-span-5 md:mt-0">{v.name}</h4>
                <p className="voice-ui col-span-3 col-start-2 mt-[0.5em] text-pretty md:col-span-6 md:col-start-7 md:mt-0">{v.metaphor}</p>
              </li>
            ))}
          </ol>
        </FadeUp>
      </Container>

      {/* (d) people — paper, opened by a rule (lime stays reserved for the uses listed in DESIGN.md §2) */}
      <div className="mt-section">
        <Container>
          <Grid className="border-t-2 pt-[max(0.34em,9px)]">
            <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
              <Picto name="pixel-cross" className="mr-[0.3em] h-[0.62em]" />
              Pessoas
            </Col>
          </Grid>
          <Display as="h3" size="mega" reveal id="pessoas-titulo" className="mt-[0.5em] text-balance">
            Por trás de cada eco, existem pessoas.
            <Picto name="star4" sup />
          </Display>
        </Container>
      </div>

      {/* (e) people: paragraph, team, Instagram */}
      <Container className="pt-section-half">
        <Grid>
          <Col span={4} md={6} mdStart={7}>
            <FadeUp>
              <Lede className="text-pretty">
                Creators, artistas, atletas, marcas e o time da Echo. Nenhuma conexão acontece sozinha — e nenhuma voz é igual à outra. É por isso
                que cada projeto começa ouvindo.
              </Lede>
            </FadeUp>
          </Col>
        </Grid>

        <FadeUp as="div" className="mt-[3.2rem] md:mt-[5rem]">
          <h4 className="voice-ui pb-[0.5em]" id="time-titulo">
            Time
          </h4>
          <ul aria-labelledby="time-titulo">
            {TEAM.map((m) => (
              <li key={m.name} className="grid-page items-baseline border-t-2 pb-[1.3rem] pt-[0.5rem] md:pb-[1.1rem] md:pt-[0.4rem]">
                <span className="voice-display col-span-4 md:col-span-6">{m.name}</span>
                <span className="voice-ui col-span-4 mt-[0.3em] md:col-span-6 md:col-start-7 md:mt-0">{m.role}</span>
              </li>
            ))}
          </ul>
          <ArrowLink href={BRAND.instagram.digital.url} meta={<span className="hidden md:inline">{BRAND.instagram.digital.handle}</span>} last>
            Conheça a Echo no Instagram
          </ArrowLink>
        </FadeUp>
      </Container>
    </section>
  );
}
