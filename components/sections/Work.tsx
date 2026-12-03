import { Fragment } from "react";
import { CASES, instagramUrl, type CaseStudy } from "@/lib/cases";
import { EVENTS } from "@/lib/content";
import { cn } from "@/lib/cn";
import { Col, Container, Display, Grid, Lede, Picto, PictoBox, Section } from "@/components/ui";
import { CursorPreview, FadeUp } from "@/components/motion";
import CaseArtClient, { CaseThumbArt } from "@/components/engine/CaseArtClient";
import { WorkStage } from "@/components/engine/WorkGraph";

const FEATURED = CASES.filter((c) => c.featured);
const OTHERS = CASES.filter((c) => !c.featured);
/** Preview keys follow the order of CASES. */
const previewKey = (c: CaseStudy) => CASES.indexOf(c);

/** Feature-row type: the display serif, sized so two handles hold one line on desktop. */
const ROW_TYPE = "font-display text-[clamp(2rem,6vw,6.75rem)] leading-[1.08] tracking-[-0.02em]";

/**
 * Inline thumbnail of the case plate. Shown only where the cursor preview does not exist
 * (touch, lite and static modes) and never on small screens — rows read fine without it.
 * The wrapper (and its box) is server HTML; the plate itself is drawn on the client, only where shown.
 */
function Thumb({ c, className }: { c: CaseStudy; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "hidden aspect-[4/5] overflow-hidden md:in-data-[fx=lite]:block md:in-data-[fx=static]:block md:[@media(hover:none)]:block md:[@media(pointer:coarse)]:block",
        className,
      )}
    >
      <CaseThumbArt seed={c.participants.join("|")} sources={c.participants.length} className="size-full" />
    </span>
  );
}

/** The participants' handles joined by "×". Handles exact, each one a link to its Instagram profile. */
function Handles({ c }: { c: CaseStudy }) {
  return (
    <>
      {c.participants.map((handle, i) => (
        <Fragment key={handle}>
          {i > 0 ? (
            <>
              {" "}
              <span aria-hidden="true">×</span>{" "}
            </>
          ) : null}
          <a
            href={instagramUrl(handle)}
            target="_blank"
            rel="noopener noreferrer"
            data-case={c.id}
            className="inline-block min-h-11 whitespace-nowrap hover:italic focus-visible:italic"
          >
            {handle}
            <span className="sr-only"> (Instagram, abre em nova aba)</span>
          </a>
        </Fragment>
      ))}
    </>
  );
}

/**
 * 02 Echo in Action — featured work as giant ruled rows, the remaining cases as an index,
 * the relationship graph as an alternate mode, and the events index.
 * Server Component; `WorkStage` (mode switch + graph) and `CursorPreview` are the client leaves.
 */
export default function Work() {
  return (
    <Section id="projetos" aria-labelledby="projetos-titulo">
      <Container>
        <Grid>
          <Col as="p" span={2} start={3} md={3} mdStart={10} className="voice-ui">
            02 / 08 <span lang="en" className="block md:whitespace-nowrap">Echo in Action</span>
          </Col>
        </Grid>
        <Grid className="mt-[2.2rem] gap-y-[2em] md:mt-[3.4rem]">
          <Col md={9}>
            <Display as="h2" id="projetos-titulo" reveal>
              <Picto name="arcs" /> Conexões reais. Grandes histórias.
              <PictoBox sup className="ml-[0.12em]">
                02
              </PictoBox>
            </Display>
          </Col>
          <Col span={3} start={2} md={5} mdStart={7}>
            <Lede>Quando as pessoas certas se conectam, grandes coisas acontecem. Cada projeto começa com vozes que se encontram.</Lede>
          </Col>
        </Grid>

        <div className="pt-section-half">
          <WorkStage label="Projetos em destaque">
            <CursorPreview previews={CASES.map((c) => <CaseArtClient key={c.id} seed={c.participants.join("|")} sources={c.participants.length} />)}>
              <ul className="border-b-2">
                {FEATURED.map((c) => (
                  <li key={c.id} id={c.id} data-testid="work-row" data-preview={previewKey(c)} className="relative scroll-mt-[30vh] border-t-2">
                    <p className="text-small pt-3 text-center md:absolute md:left-0 md:top-0 md:text-left">Case {c.number}</p>
                    <p className={cn(ROW_TYPE, "px-[0.1em] pb-[0.3em] pt-[0.1em] text-center text-balance md:px-[9vw] md:pb-[0.26em] md:pt-[0.2em]")}>
                      <Handles c={c} />
                    </p>
                    {c.context ? <p className="text-small text-soft mx-auto max-w-[44em] pb-5 text-center text-pretty">{c.context}</p> : null}
                    <Thumb c={c} className="absolute right-0 top-1/2 w-[5.4vw] -translate-y-1/2" />
                  </li>
                ))}
              </ul>

              <div className="mt-section-half flex items-baseline justify-between gap-gutter">
                <h3 className="voice-ui py-[0.25em]">Mais projetos</h3>
                <p className="voice-ui" aria-hidden="true">
                  ({String(OTHERS.length).padStart(2, "0")})
                </p>
              </div>
              <ul className="border-b-2">
                {OTHERS.map((c) => (
                  <li key={c.id} id={c.id} data-testid="work-row" data-preview={previewKey(c)} className="grid-page scroll-mt-[30vh] items-baseline border-t-2">
                    <p className="voice-ui col-span-4 pt-[0.5em] md:col-span-2 md:pt-0">Case {c.number}</p>
                    <div className="col-span-4 pb-[0.5em] md:col-span-9 md:col-start-3 md:pb-0">
                      <p className="font-display text-[clamp(1.75rem,4.3vw,4.7rem)] leading-[1.1] tracking-[-0.02em] md:pb-[0.16em] md:pt-[0.1em]">
                        <Handles c={c} />
                      </p>
                      {c.context ? <p className="text-small text-soft max-w-[44em] pb-3 pt-1 text-pretty md:pb-5 md:pt-0">{c.context}</p> : null}
                    </div>
                    <Thumb c={c} className="col-span-1 col-start-12 my-3 w-[3.6vw] self-center justify-self-end" />
                  </li>
                ))}
              </ul>

              <div className="mt-section-half border-y-2">
                <button
                  type="button"
                  data-work-switch="graph"
                  className={cn(
                    ROW_TYPE,
                    "block w-full cursor-pointer px-[0.1em] pb-[0.26em] pt-[0.2em] text-center text-balance hover:italic focus-visible:italic focus-visible:-outline-offset-4",
                  )}
                >
                  <Picto name="burst" sup />
                  Constelação de conexões
                  <Picto name="burst" sup />
                </button>
              </div>
            </CursorPreview>
          </WorkStage>
        </div>

        {/* Events index — presence at industry gatherings, not a client list. */}
        <div className="grid-page mt-section border-y-2" aria-labelledby="eventos-titulo" role="group">
          <div className="col-span-4 py-[max(0.34em,9px)] md:col-span-5">
            <h3 id="eventos-titulo" className="voice-ui text-balance">
              Onde as melhores conexões acontecem
            </h3>
            <p className="text-small text-soft mt-2 max-w-[30em]">A Echo nos principais encontros de influência, inovação e iGaming.</p>
          </div>
          <FadeUp as="ul" stagger={0.06} className="voice-ui col-span-3 col-start-2 pb-[1.4em] pt-[0.6em] md:col-span-6 md:col-start-7 md:py-0">
            {EVENTS.map((e) => (
              <li key={e.name} className="flex min-h-11 flex-col justify-between gap-x-gutter border-t-2 py-[max(0.34em,9px)] first:border-t-0 md:flex-row md:flex-wrap md:items-baseline">
                <span>{e.name}</span>
                <span className="text-soft">{e.note}</span>
              </li>
            ))}
          </FadeUp>
        </div>
      </Container>
    </Section>
  );
}
