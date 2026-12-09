"use client";
/**
 * 05 Echo Sports — The Momentum.
 *
 * (a) opener: a full-bleed ink media block whose media is the "momentum field" — parallel slanted
 *     lanes with lime and paper streaks running along them. Heading bottom-left in italic display
 *     serif, captions floating at grid offsets;
 * (b) on paper: lede + call to action in the right half;
 * (c) the modalities as a ruled marquee in italic display serif;
 * (d) the season as a ruled timetable (tag · phase · what happens);
 * (e) who Echo Sports plays for, as an index (group left, its four items as ruled rows right);
 * (f) a ruled arrow link to the Instagram profile.
 *
 * Client file only because of the field's canvas and the CTA's click handler; everything is
 * server-rendered and all text is in the HTML. The field's SVG is the complete static frame
 * (no JS, static mode); the canvas only takes over the moving streaks.
 */
import { useEffect, useRef } from "react";
import { BRAND } from "@/lib/brand";
import { SPORTS_AUDIENCES, SPORTS_MODALITIES, SPORTS_PHASES } from "@/lib/content";
import { initialTier } from "@/lib/fx";
import { setIntent } from "@/lib/intent";
import { track } from "@/lib/track";
import { cn } from "@/lib/cn";
import { ArrowLink, Col, Container, CountHeading, Cta, Display, Grid, IndexItem, IndexList, IndexRow, Lede, Picto, PictoBox } from "@/components/ui";
import { FadeUp, Marquee, useFx } from "@/components/motion";

/* ------------------------------ momentum field ------------------------------ */

const VB_W = 1400;
const VB_H = 1000;
const HALF = 1050; // half length of a lane: enough to cross the viewBox at any crop
const ANGLE = (-17 * Math.PI) / 180; // lanes lean forward, rising to the right
const UX = Math.cos(ANGLE);
const UY = Math.sin(ANGLE);
const NX = -UY;
const NY = UX;
const CX = VB_W / 2;
const CY = VB_H / 2;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Deterministic PRNG so the server frame and the client frame are identical. */
function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Streak = { d: number; s: number; len: number; speed: number; lime: boolean; w: number };

/** Lane offsets (perpendicular distance from the centre): the spacing breathes, dense → open → dense. */
const LANES: number[] = (() => {
  const out: number[] = [];
  let d = -980;
  while (d < 980) {
    out.push(r1(d));
    d += 13 + 58 * (0.5 + 0.5 * Math.cos((d / 980) * Math.PI * 1.7 + 0.5));
  }
  return out;
})();

const STREAKS: Streak[] = (() => {
  const rnd = mulberry(5081);
  const out: Streak[] = [];
  LANES.forEach((d, i) => {
    const n = rnd() < 0.14 ? 0 : 1 + (rnd() < 0.6 ? 1 : 0) + (rnd() < 0.28 ? 1 : 0);
    const lead = i % 5 === 0 ? 60 : 0; // every fifth lane is a fast one
    for (let k = 0; k < n; k++) {
      const lime = rnd() < 0.34;
      out.push({
        d,
        // spread along the lane so the streaks of one lane never overlap at rest
        s: r1(-HALF + ((k + rnd() * 0.8) / n) * 2 * HALF),
        len: r1(44 + rnd() * rnd() * 460),
        speed: r1((lime ? 44 : 20) + rnd() * 64 + lead),
        lime,
        w: lime ? 3 : rnd() < 0.5 ? 2.25 : 1.5,
      });
    }
  });
  return out;
})();

const px = (d: number, s: number) => r1(CX + NX * d + UX * s);
const py = (d: number, s: number) => r1(CY + NY * d + UY * s);

function MomentumField() {
  const layerRef = useRef<HTMLDivElement>(null);
  const svgStreaks = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fx = useFx();

  // Keep the streaks out from under the heading: cut its text box out of the streak layer.
  // Not an animation, so it also runs in static mode; without JS the streaks simply pass behind.
  useEffect(() => {
    const layer = layerRef.current;
    const host = layer?.parentElement;
    const block = host?.parentElement;
    const texts = block ? Array.from(block.querySelectorAll<HTMLElement>("[data-field-clear]")) : [];
    if (!layer || !host || !texts.length) return;
    const cut = () => {
      const o = host.getBoundingClientRect();
      const range = document.createRange();
      let holes = "";
      for (const el of texts) {
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        if (!t.width || !t.height) continue;
        const x1 = Math.round(t.left - o.left - 12);
        const y1 = Math.round(t.top - o.top - 5);
        const x2 = Math.round(t.right - o.left + 12);
        const y2 = Math.round(t.bottom - o.top + 5);
        holes += `, ${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px, ${x1}px ${y1}px, 0 0`;
      }
      layer.style.clipPath = holes ? `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0${holes})` : "";
    };
    const ro = new ResizeObserver(cut);
    ro.observe(host);
    texts.forEach((el) => ro.observe(el));
    document.fonts?.ready.then(cut).catch(() => {});
    cut();
    return () => {
      ro.disconnect();
      layer.style.clipPath = "";
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const still = svgStreaks.current;
    const host = layerRef.current?.parentElement;
    if (!canvas || !still || !host) return;
    const tier = initialTier(fx);
    const ctx = tier === "static" ? null : canvas.getContext("2d");
    if (!ctx) return;

    const lime = getComputedStyle(host).getPropertyValue("--color-lime").trim() || "#C4E85B";
    const paper = getComputedStyle(host).getPropertyValue("--color-paper").trim() || "#F5F5EA";
    const streaks = STREAKS.map((s) => ({ ...s }));
    const frameGap = tier === "lite" ? 1000 / 30 : 0;
    const pace = tier === "lite" ? 0.6 : 1;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let visible = false;

    const resize = () => {
      const r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      draw(0);
    };

    const draw = (dt: number) => {
      // Same mapping as the SVG's preserveAspectRatio="xMidYMid slice"
      const k = Math.max(w / VB_W, h / VB_H);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.translate((w - VB_W * k) / 2, (h - VB_H * k) / 2);
      ctx.scale(k, k);
      for (const s of streaks) {
        s.s += s.speed * pace * dt;
        if (s.s - s.len > HALF) s.s = -HALF;
        const x1 = CX + NX * s.d + UX * (s.s - s.len);
        const y1 = CY + NY * s.d + UY * (s.s - s.len);
        const x2 = CX + NX * s.d + UX * s.s;
        const y2 = CY + NY * s.d + UY * s.s;
        ctx.strokeStyle = s.lime ? lime : paper;
        ctx.globalAlpha = s.lime ? 1 : 0.78;
        ctx.lineWidth = s.w / k;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (s.lime) {
          const q = 7 / k;
          ctx.fillStyle = lime;
          ctx.fillRect(x2 - q / 2, y2 - q / 2, q, q);
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (t: number) => {
      raf = requestAnimationFrame(tick);
      const el = t - last;
      if (el < frameGap) return;
      last = t;
      draw(Math.min(el, 64) / 1000);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      run();
    });
    io.observe(host);
    document.addEventListener("visibilitychange", run);
    resize();
    // The canvas now owns the streaks; the SVG keeps the lanes.
    still.style.visibility = "hidden";
    canvas.style.visibility = "visible";

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", run);
      still.style.visibility = "";
      canvas.style.visibility = "hidden";
    };
  }, [fx]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <svg
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        focusable="false"
        className="absolute inset-0 size-full"
      >
        <g stroke="var(--color-paper)" strokeWidth="1" opacity="0.2">
          {LANES.map((d) => (
            <line key={d} vectorEffect="non-scaling-stroke" x1={px(d, -HALF)} y1={py(d, -HALF)} x2={px(d, HALF)} y2={py(d, HALF)} />
          ))}
        </g>
      </svg>
      <div ref={layerRef} className="absolute inset-0">
        <svg
          ref={svgStreaks}
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          focusable="false"
          className="absolute inset-0 size-full"
        >
          {STREAKS.map((s, i) => (
            <g key={i} stroke={s.lime ? "var(--color-lime)" : "var(--color-paper)"} opacity={s.lime ? 1 : 0.78}>
              <line
                vectorEffect="non-scaling-stroke"
                strokeWidth={s.w}
                x1={px(s.d, s.s - s.len)}
                y1={py(s.d, s.s - s.len)}
                x2={px(s.d, s.s)}
                y2={py(s.d, s.s)}
              />
              {s.lime ? <rect x={r1(px(s.d, s.s) - 3.5)} y={r1(py(s.d, s.s) - 3.5)} width="7" height="7" fill="var(--color-lime)" stroke="none" /> : null}
            </g>
          ))}
        </svg>
        <canvas ref={canvasRef} className="absolute inset-0 size-full" style={{ visibility: "hidden" }} />
      </div>
    </div>
  );
}

/* ---------------------------------- section --------------------------------- */

const pad = (n: number) => String(n).padStart(2, "0");

/** In static mode the marquee does not move: drop the duplicate and let the names wrap. */
const MARQUEE_STATIC = cn(
  "in-data-[fx=static]:[&_[data-marquee]]:whitespace-normal",
  "in-data-[fx=static]:[&_[data-marquee-track]]:w-full in-data-[fx=static]:[&_[data-marquee-track]]:shrink in-data-[fx=static]:[&_[data-marquee-track]]:flex-wrap",
  "in-data-[fx=static]:[&_[data-marquee-track]]:justify-start in-data-[fx=static]:[&_[data-marquee-track]]:gap-y-[0.1em] in-data-[fx=static]:[&_[data-marquee-track]]:pr-0",
  "in-data-[fx=static]:[&_[data-marquee-track][aria-hidden]]:hidden",
);

export default function Sports() {
  return (
    <section id="sports" aria-labelledby="sports-titulo" className="mt-section">
      {/* (a) opener — ink media block */}
      <div className="on-ink relative isolate flex min-h-[max(84svh,560px)] flex-col overflow-hidden md:min-h-[max(94svh,600px)]">
        <MomentumField />

        <Container className="grid-page gap-y-3 pt-5 md:pt-9">
          <p data-field-clear="" className="voice-ui col-span-2 md:col-span-3">
            05 / 08 <span className="block md:whitespace-nowrap">Echo Sports</span>
          </p>
          <p data-field-clear="" className="voice-ui col-span-2 text-right md:col-span-4 md:col-start-7 md:text-left">O braço esportivo do hub.</p>
        </Container>

        <Container className="grid-page min-h-32 flex-1 items-center md:min-h-48">
          <p data-field-clear="" className="text-small text-soft col-span-2 col-start-3 md:col-span-2 md:col-start-10">Da pré-temporada à entressafra.</p>
        </Container>

        <Container className="grid-page pb-5 md:pb-9">
          <Display as="h2" id="sports-titulo" data-field-clear="" reveal className="col-span-4 italic text-lime text-balance md:col-span-10 lg:col-span-8">
            <PictoBox cells={["Echo", "Sports"]} className="mr-[0.12em]" /> O jogo termina. A influência continua.
            <Picto name="arcs" sup className="ml-[0.08em]" />
          </Display>
        </Container>
      </div>

      {/* (b) lede + call to action */}
      <Container className="pt-section-half">
        <Grid className="gap-y-6">
          <Col as="p" span={2} md={3} className="voice-ui">
            Echo Sports
            <Picto name="arcs" sup className="ml-[0.2em]" />
          </Col>
          <Col md={6} mdStart={7}>
            <FadeUp>
              <Lede className="text-pretty">
                Atletas, clubes, ligas e marcas no mesmo time. O jogo dura noventa minutos. A conversa sobre ele dura a semana inteira.
              </Lede>
              <div className="mt-[1.4em]">
                <Cta
                  href="#contato"
                  onClick={() => {
                    setIntent({ audience: "esporte" });
                    track("sports_interest", { location: "sports" });
                  }}
                >
                  {BRAND.primaryCta}
                </Cta>
              </div>
            </FadeUp>
          </Col>
        </Grid>
      </Container>

      {/* (c) modalities */}
      <Container className="pt-section-half">
        <div role="group" aria-label="Modalidades" className={cn("border-y-2", MARQUEE_STATIC)}>
          <Marquee className="voice-display italic" duration={46} gap="0.5em">
            {SPORTS_MODALITIES.map((m) => (
              <span key={m} className="inline-flex items-center gap-[0.5em] whitespace-nowrap">
                {m}
                <Picto name="pixel-cross" className="h-[0.34em]" />
              </span>
            ))}
          </Marquee>
        </div>
      </Container>

      {/* (d) the season, as a timetable */}
      <Container className="pt-section">
        <CountHeading as="h3" id="sports-calendario" count={pad(SPORTS_PHASES.length)} countLabel={`${SPORTS_PHASES.length} momentos da temporada`} className="pb-[0.35em]">
          <span className="block max-w-[14em] text-balance">O calendário do jogo, coberto de ponta a ponta</span>
        </CountHeading>
        <FadeUp as="div" stagger={0.07} className="border-b-2">
          {SPORTS_PHASES.map((p) => (
            <div key={p.tag} className="grid-page items-baseline gap-y-2 border-t-2 py-[max(0.9rem,1.1vw)]">
              <p className="voice-display col-span-4 md:col-span-2">
                <PictoBox label={`${p.tag}:`}>{p.tag}</PictoBox>
              </p>
              <h4 className="voice-display col-span-4 md:col-span-4 md:col-start-3">{p.name}</h4>
              <p className="voice-ui col-span-3 col-start-2 pb-[0.4em] text-pretty md:col-span-6 md:col-start-7 md:pb-0">{p.line}</p>
            </div>
          ))}
        </FadeUp>
      </Container>

      {/* (e) who it plays for */}
      <Container className="pt-section">
        <CountHeading as="h3" id="sports-publicos" count={pad(SPORTS_AUDIENCES.length)} countLabel={`${SPORTS_AUDIENCES.length} públicos`} className="pb-[0.35em]">
          <span className="block max-w-[12em] text-balance">Para quem a Echo Sports joga</span>
        </CountHeading>
        <IndexList>
          {SPORTS_AUDIENCES.map((a) => (
            <IndexRow key={a.name} label={a.name} labelAs="h4">
              {a.items.map((item, i) => (
                <IndexItem key={item} meta={pad(i + 1)}>
                  {item}
                </IndexItem>
              ))}
            </IndexRow>
          ))}
        </IndexList>
      </Container>

      {/* (f) Instagram */}
      <Container className="pt-section-half">
        <Grid>
          <Col md={6} mdStart={7}>
            <ArrowLink href={BRAND.instagram.sports.url} meta="Instagram" last>
              {`Acompanhe ${BRAND.instagram.sports.handle}`}
            </ArrowLink>
          </Col>
        </Grid>
      </Container>
    </section>
  );
}
