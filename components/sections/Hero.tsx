import { BRAND } from "@/lib/brand";
import { Container, Cta, Picto, TextLink } from "@/components/ui";
import { cn } from "@/lib/cn";
import ResonanceEngine from "@/components/engine/ResonanceEngine";
import HeroStats from "@/components/engine/HeroStats";
import SignalButton from "@/components/engine/SignalButton";

/**
 * Boxed micro-label for the H1 — same drawing as the kit's `PictoBox`, but the abbreviations are
 * painted with CSS generated content, so the heading's text (what crawlers and `textContent` see)
 * stays exactly "Echo Digital® Sua marca fala. O mundo ecoa.".
 */
function H1Box({ cells, sup, className }: { cells: (string | string[])[]; sup?: boolean; className?: string }) {
  const line = sup ? "max(1.5px,0.026em)" : "max(1.5px,0.036em)";
  return (
    <span
      aria-hidden="true"
      style={{ borderWidth: line }}
      className={cn(
        "relative inline-flex items-stretch font-sans font-medium uppercase not-italic leading-none tracking-[0.02em] whitespace-nowrap",
        sup ? "h-[0.46em] align-[0.5em]" : "h-[0.74em] align-[-0.04em]",
        className,
      )}
    >
      {cells.map((col, i) => {
        const stack = Array.isArray(col) ? col : [col];
        return (
          <span key={i} className="flex flex-col items-stretch" style={i > 0 ? { borderLeftWidth: line } : undefined}>
            {stack.map((cell, j) => (
              <span
                key={cell}
                data-t={cell}
                style={j > 0 ? { borderTopWidth: sup ? "max(1.5px,0.13em)" : "max(1.5px,0.18em)" } : undefined}
                className={cn(
                  "flex flex-1 items-center justify-center before:content-[attr(data-t)]",
                  stack.length > 1 || sup ? "px-[0.5em] text-[0.2em]" : "px-[0.46em] text-[0.26em]",
                )}
              />
            ))}
          </span>
        );
      })}
    </span>
  );
}

/**
 * 01 The Signal — opener. A full-bleed ink media block (100svh) whose media is the live Echo
 * Resonance Engine. The H1 sits bottom-left in display serif; captions float at grid offsets.
 * The H1 is the LCP element: plain server HTML, never animated.
 *
 * Short viewports (`short:` ≤700px high phones, `squat:` ≤480px high, i.e. landscape phones) drop the
 * instruction small print and the counters and tighten the stack, so the H1 and the primary CTA
 * stay inside the first screen. Short desktop windows (`low:` ≥768px wide, 481–720px high) keep everything
 * and only give up the free band's minimum height (224 → 64px), which is what pushed the H1 and
 * the CTAs below the fold at 1280×600 / 1920×600; the engine scales its reticle to the band.
 *
 * `data-engine-clear` keeps the network out from under the type; `data-engine-anchor` is the free
 * band the engine's voice is centred in.
 */
export default function Hero() {
  return (
    <section
      id="inicio"
      data-testid="hero"
      aria-labelledby="hero-titulo"
      className="on-ink relative isolate flex min-h-svh cursor-crosshair flex-col overflow-hidden pt-header"
    >
      <ResonanceEngine className="absolute inset-0 -z-10 size-full" />
      {/* Keeps the network out from under the fixed header */}
      <div data-engine-clear aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-header" />

      {/* Captions floating under the header */}
      <Container className="grid-page gap-y-4 pt-2 short:gap-y-3 md:gap-y-6 md:pt-10 squat:gap-y-2! squat:pt-1!">
        <p data-engine-clear className="voice-ui col-span-4 md:col-span-5 lg:col-span-4">
          Conectamos talentos, marcas e oportunidades para transformar influência em relevância, experiências e negócios.
        </p>
        <p data-engine-clear className="text-small text-soft col-span-3 short:hidden md:col-span-3 md:col-start-7 md:pt-[0.5em] lg:col-span-2 squat:hidden!">
          Simulação ao vivo: cada anel que alcança uma voz vira um novo eco. Toque na tela para emitir um sinal.
        </p>
        <div data-engine-clear className="col-span-4 md:col-span-3 md:col-start-10">
          <HeroStats className="squat:hidden!" />
          <SignalButton />
        </div>
      </Container>

      {/* The free band: the engine's voice lives here */}
      <div data-engine-anchor aria-hidden="true" className="min-h-20 flex-1 short:min-h-4 md:min-h-56 low:min-h-16! squat:min-h-2!" />

      {/* H1 bottom-left, calls to action on its baseline */}
      <Container className="grid-page items-end gap-y-4 pb-4 short:gap-y-2 short:pb-3 md:gap-y-5 md:pb-8 squat:gap-y-1! squat:pb-2!">
        <h1 id="hero-titulo" data-engine-clear className="voice-display col-span-4 text-lime md:col-span-12 lg:col-span-9 squat:text-[clamp(1.6rem,9.5vh,2.5rem)]!">
          <span className="block">
            <H1Box cells={["INF", ["CRI", "NEG"]]} className="mr-[0.14em]" /> Echo Digital
            <span className="font-sans text-[0.3em] align-[1.75em] leading-none">®</span>{" "}
          </span>
          <span className="block md:inline squat:inline!">Sua marca fala.</span>{" "}
          <span className="text-paper">
            O mundo{" "}
            <span className="whitespace-nowrap">
              ecoa.
              <Picto name="burst" className="ml-[0.06em]" />
              <H1Box sup cells={["Echo"]} className="ml-[0.08em]" />
            </span>
          </span>
        </h1>
        <div
          data-engine-clear
          className="voice-ui col-span-4 flex flex-wrap items-center gap-x-[1.4em] gap-y-1 md:col-span-12 lg:col-span-3 lg:flex-col lg:items-start lg:pb-[0.5em]"
        >
          <Cta href="#contato" tone="onInk" data-cta-location="hero" data-resonate="">
            {BRAND.primaryCta}
          </Cta>
          <TextLink href="#solucoes" underline={false} block>
            Explorar o ecossistema
          </TextLink>
        </div>
      </Container>
    </section>
  );
}
