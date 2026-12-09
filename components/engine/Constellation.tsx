"use client";
/**
 * The Echo Constellation — the seven verticals as one interactive index.
 *
 * One Radix Accordion drives everything: seven ruled rows (trigger + panel, every panel in the
 * server HTML) and a decorative monoline diagram that turns so the chosen vertical faces the list.
 *   ≥1024px  diagram in the left half (sticky), rows in the right half; one vertical is always
 *            selected (the first by default); arrows / Home / End select and move focus.
 *   <1024px  the diagram sits small above the list (chosen node faces down); rows are a collapsible
 *            accordion, none open until the visitor chooses.
 * The server cannot know the viewport, so its HTML is the desktop one (first row open). Whether an
 * open row LOOKS open is therefore decided in CSS (`vt-open` / `vt-shut`, globals.css): below 1024px
 * it also needs `data-chosen="true"` on the root. Server and hydrated layouts have the same height
 * at every width — no layout shift when React takes over.
 * The rotation is a CSS transition, so html[data-fx="static"] and reduced motion get the end state.
 */
import * as A from "@radix-ui/react-accordion";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { BRAND } from "@/lib/brand";
import { CASES, caseLabel } from "@/lib/cases";
import { setIntent } from "@/lib/intent";
import { track } from "@/lib/track";
import { VERTICALS, type Vertical } from "@/lib/verticals";
import { Cta, MediaBlock, Mono, Picto, PictoBox, TextLink } from "@/components/ui";
import { cn } from "@/lib/cn";
import { fxIsStatic, useScrollControl } from "@/components/motion";
import { Motif, MotifShape } from "./Motifs";

const N = VERTICALS.length;
const STEP = 360 / N;
const TOTAL = String(N).padStart(2, "0");

/* --------------------------------- geometry --------------------------------- */

const R_NODE = 66; // ring of nodes
const R_CORE = 21; // clearing around the ECHO box
const R_DIAL = 92; // outer dial
const R_NUM = 82.5; // number labels
const BOX = 9.5; // half side of a node box

const f = (n: number) => n.toFixed(2);
const polar = (i: number, r: number): [number, number] => {
  const a = (i * STEP * Math.PI) / 180;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const NODES = VERTICALS.map((_, i) => polar(i, R_NODE));
/** Every node connected to every other: the ring (k=1) and the two inner stars (k=2, k=3). */
const CHORDS = [1, 2, 3].map((k) =>
  NODES.map(([x, y], i) => {
    const [nx, ny] = NODES[(i + k) % N];
    return `M${f(x)} ${f(y)}L${f(nx)} ${f(ny)}`;
  }).join(""),
);
const TICKS = Array.from({ length: 56 }, (_, i) => {
  const a = (i / 56) * Math.PI * 2;
  const long = i % 8 === 0;
  const r0 = long ? R_DIAL - 5 : R_DIAL - 2;
  return `M${f(Math.cos(a) * r0)} ${f(Math.sin(a) * r0)}L${f(Math.cos(a) * R_DIAL)} ${f(Math.sin(a) * R_DIAL)}`;
}).join("");

/** Below 1024px the diagram sits above the list, so the whole ring is offset a quarter turn (chosen node faces down). */
const OFFSET = "rotate-90 lg:rotate-0";
const UNOFFSET = "-rotate-90 lg:rotate-0";
const TURN = "transition-transform duration-[900ms] ease-echo";

function useDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 1024px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}

/* ---------------------------------- diagram --------------------------------- */

function Diagram({ active, turn, onPick }: { active: number | null; turn: number; onPick: (i: number) => void }) {
  const v = active === null ? null : VERTICALS[active];
  return (
    <MediaBlock aspect="square" depixelate="blocks" aria-hidden="true" className="select-none">
      <svg viewBox="-100 -100 200 200" fill="none" stroke="currentColor" strokeWidth={1.5} focusable="false">
        <g className={OFFSET}>
          {/* fixed: orbit, core clearing, the pointer towards the list */}
          <circle r={R_NODE} vectorEffect="non-scaling-stroke" opacity={0.34} />
          <circle r={R_CORE} vectorEffect="non-scaling-stroke" opacity={0.34} />
          <path
            d={`M${R_NODE + BOX} 0H100`}
            vectorEffect="non-scaling-stroke"
            stroke="var(--color-lime)"
            strokeWidth={2}
            className={cn("transition-opacity duration-500", v ? "opacity-100" : "opacity-0")}
          />

          {/* turning: dial, chords, spokes, nodes */}
          <g className={TURN} style={{ transform: `rotate(${turn}deg)` }}>
            <path d={TICKS} vectorEffect="non-scaling-stroke" strokeWidth={1} opacity={0.5} />
            <path d={CHORDS[0]} vectorEffect="non-scaling-stroke" strokeWidth={1} opacity={0.55} />
            <path d={CHORDS[1]} vectorEffect="non-scaling-stroke" strokeWidth={1} opacity={0.26} />
            <path d={CHORDS[2]} vectorEffect="non-scaling-stroke" strokeWidth={1} opacity={0.16} />

            {VERTICALS.map((vt, i) => {
              const on = i === active;
              const [sx, sy] = polar(i, R_CORE);
              const [ex, ey] = polar(i, R_NODE - BOX);
              return (
                <path
                  key={vt.id}
                  d={`M${f(sx)} ${f(sy)}L${f(ex)} ${f(ey)}`}
                  vectorEffect="non-scaling-stroke"
                  stroke={on ? "var(--color-lime)" : "currentColor"}
                  strokeWidth={on ? 2 : 1.5}
                  opacity={on ? 1 : 0.6}
                  className="transition-[stroke,opacity] duration-500"
                />
              );
            })}

            {VERTICALS.map((vt, i) => {
              const on = i === active;
              const [x, y] = NODES[i];
              const [lx, ly] = polar(i, R_NUM);
              return (
                <g key={vt.id}>
                  <g style={{ transform: `translate(${f(x)}px, ${f(y)}px)` }}>
                    <g className={TURN} style={{ transform: `rotate(${-turn}deg)` }}>
                      <g className={cn(UNOFFSET, "cursor-pointer")} onClick={() => onPick(i)}>
                        {/* generous transparent hit area */}
                        <rect x={-14} y={-14} width={28} height={28} stroke="none" fill="transparent" />
                        <rect
                          x={-BOX}
                          y={-BOX}
                          width={BOX * 2}
                          height={BOX * 2}
                          vectorEffect="non-scaling-stroke"
                          fill={on ? "var(--color-lime)" : "var(--color-ink)"}
                          stroke={on ? "var(--color-lime)" : "currentColor"}
                          className="transition-[fill,stroke] duration-500"
                        />
                        <g
                          transform="translate(-6.6 -6.6) scale(0.55)"
                          stroke={on ? "var(--color-ink)" : "currentColor"}
                          className="[&>path]:[vector-effect:non-scaling-stroke]"
                        >
                          <MotifShape motif={vt.motif} />
                        </g>
                      </g>
                    </g>
                  </g>
                  <g style={{ transform: `translate(${f(lx)}px, ${f(ly)}px)` }}>
                    <g className={TURN} style={{ transform: `rotate(${-turn}deg)` }}>
                      <text
                        className={cn(UNOFFSET, "font-mono transition-opacity duration-500 max-lg:hidden")}
                        fontSize={4.2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        stroke="none"
                        fill="currentColor"
                        opacity={on ? 0 : 0.62}
                      >
                        {vt.number}
                      </text>
                    </g>
                  </g>
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {/* the core */}
      <span className="voice-display pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 leading-none">
        <PictoBox className="bg-ink align-top">Echo</PictoBox>
      </span>

      {/* captions */}
      <Mono className="pointer-events-none absolute left-[1.1em] top-[1em] max-lg:hidden">
        03 / <span lang="en">The Constellation</span>
      </Mono>
      <Mono className="pointer-events-none absolute right-[1.1em] top-[1em] max-lg:hidden">({TOTAL})</Mono>
      <Mono className="pointer-events-none absolute bottom-[1em] left-[1.1em] right-[1.1em] max-lg:hidden">{v ? `${v.number} / ${TOTAL} — ${v.name}` : `— / ${TOTAL}`}</Mono>
    </MediaBlock>
  );
}

/* ----------------------------------- panel ---------------------------------- */

const SUB = "text-small font-medium pb-[0.7em]";
const SUBLIST = "text-body [&>li]:border-t-2 [&>li]:py-[0.5em] [&>li:last-child]:border-b-2";

function Panel({ v }: { v: Vertical }) {
  const related = CASES.filter((c) => c.status === "published" && v.relatedCases.includes(c.id));
  return (
    <div className="pb-[2.6rem] pt-[0.3rem] pl-(--num) md:pb-[3.4rem]">
      <p className="voice-ui text-pretty max-w-[22em]">{v.line}</p>
      <p className="text-body text-soft text-pretty mt-[0.9em] max-w-[30em]">{v.problem}</p>

      <div className="mt-[2.2rem] grid grid-cols-1 gap-x-gutter gap-y-[2rem] sm:grid-cols-2">
        <div>
          <h4 className={SUB}>Foco</h4>
          <ul className={SUBLIST}>
            {v.focus.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        {v.deliverables.length > 0 && (
          <div>
            <h4 className={SUB}>Entregas</h4>
            <ul className={SUBLIST}>
              {v.deliverables.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {v.note && (
        <p className="text-small text-soft mt-[1.6em] flex max-w-[38em] items-baseline gap-[0.6em]">
          <Picto name="burst" className="h-[0.8em] translate-y-[0.08em]" />
          <span>{v.note}</span>
        </p>
      )}

      {related.length > 0 && (
        <div className="mt-[2rem]">
          <h4 className={SUB}>Projetos relacionados</h4>
          <ul className="text-body">
            {related.map((c) => (
              <li key={c.id}>
                <TextLink href={`#${c.id}`} block>
                  {caseLabel(c)}
                </TextLink>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-[2.2rem]">
        <Cta
          href="#contato"
          data-testid="vertical-cta"
          onClick={() => {
            setIntent({ vertical: v.id });
            track("primary_cta_click", { location: "constellation", vertical: v.id });
          }}
        >
          {BRAND.primaryCta}
        </Cta>
      </div>
    </div>
  );
}

/* --------------------------------- component -------------------------------- */

/** Header (64) + 16: the line `scrollTo` lands elements on. */
const HEADER_CLEARANCE = 80;

type State = { idx: number; turn: number; touched: boolean; closed: boolean };

/** Shortest way round the ring from the current rotation to the one that puts node `i` at angle 0. */
function turnTo(turn: number, i: number) {
  const target = -i * STEP;
  const delta = ((((target - turn) % 360) + 540) % 360) - 180;
  return turn + delta;
}

export default function Constellation() {
  const desktop = useDesktop();
  const [state, setState] = useState<State>({ idx: 0, turn: 0, touched: false, closed: false });
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const uid = useId();
  const scroll = useScrollControl();
  const settle = useRef<(() => void) | null>(null);

  // Desktop always shows one vertical; below it nothing is open until the visitor chooses.
  const active = desktop ? state.idx : state.touched && !state.closed ? state.idx : null;

  /**
   * Opening a row closes the one above it at once (closed panels have no exit animation), which
   * pulls the chosen row up — possibly out of the viewport. Once that layout is in, bring the
   * trigger back under the header if it left the visible area. It is checked again when the opening
   * animation has ended, because a scroll that was already under way when the row was pressed (the
   * browser bringing a focused row into view) keeps heading for the row's OLD position. The second
   * check is dropped as soon as the visitor scrolls.
   */
  const keepInView = (i: number) => {
    const check = () => {
      const el = triggers.current[i];
      if (!el) return;
      const top = el.getBoundingClientRect().top;
      if (top < HEADER_CLEARANCE || top > window.innerHeight - 44) scroll.scrollTo(el, { immediate: fxIsStatic() });
    };
    settle.current?.();
    const stop = () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      settle.current = null;
    };
    const timer = window.setTimeout(() => {
      stop();
      check();
    }, 700);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    settle.current = stop;
    requestAnimationFrame(() => requestAnimationFrame(check));
  };
  useEffect(() => () => settle.current?.(), []);

  const choose = (i: number, source: "row" | "node" | "key") => {
    setState((s) => ({ idx: i, turn: turnTo(s.turn, i), touched: true, closed: false }));
    if (source === "row") keepInView(i);
    const vertical = VERTICALS[i].id;
    track("constellation_interaction", { vertical, source });
    track("service_view", { vertical, mode: "constellation" });
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (!desktop) return; // the accordion's own roving focus handles small screens
    let next = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = (i + 1) % N;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = (i - 1 + N) % N;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = N - 1;
    if (next < 0) return;
    e.preventDefault();
    choose(next, "key");
    triggers.current[next]?.focus();
  };

  return (
    <div className="grid-page gap-y-[1.6rem] [--num:clamp(2.6rem,4.6vw,4.6rem)]">
      <div className="col-span-3 col-start-2 md:col-span-5 md:col-start-4 lg:sticky lg:top-[calc(var(--header-h)+1rem)] lg:col-span-6 lg:col-start-1 lg:self-start">
        <Diagram active={active} turn={state.turn} onPick={(i) => choose(i, "node")} />
      </div>

      <A.Root
        type="single"
        collapsible
        value={active === null ? "" : VERTICALS[active].id}
        onValueChange={(val) => {
          const i = VERTICALS.findIndex((x) => x.id === val);
          if (i >= 0) choose(i, "row");
          else if (!desktop) setState((s) => ({ ...s, closed: true }));
        }}
        // Below 1024px an open row only shows as open once the visitor has chosen it (see the header comment).
        data-chosen={state.touched ? "true" : "false"}
        className="col-span-4 border-b-2 md:col-span-12 lg:col-span-6 lg:col-start-7"
      >
        {VERTICALS.map((v, i) => (
          <A.Item key={v.id} value={v.id} className="border-t-2">
            <A.Header asChild>
              <h3>
                <A.Trigger
                  ref={(el) => {
                    triggers.current[i] = el;
                  }}
                  data-testid="vertical-trigger"
                  data-vt=""
                  // Radix only sets aria-controls while open; the panels are always in the DOM, so keep it.
                  aria-controls={`${uid}-${v.id}`}
                  onKeyDown={(e) => onKey(e, i)}
                  className="group/vt voice-ui flex min-h-11 w-full items-start gap-0 py-[max(0.42em,10px)] text-left focus-visible:-outline-offset-2"
                >
                  <span className="text-soft w-(--num) shrink-0 tabular-nums">{v.number}</span>
                  <span className="min-w-0 flex-1 pr-gutter">
                    <span className="block transition-transform duration-500 ease-echo group-hover/vt:translate-x-[0.3em] vt-open:translate-x-0">
                      {v.name}
                    </span>
                    <span className="text-small text-soft mt-[0.35em] block max-w-[34em] text-pretty vt-open:hidden">{v.line}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-[0.55em]">
                    <span
                      aria-hidden="true"
                      className="flex size-[1.3em] items-center justify-center border-2 transition-colors duration-300 group-hover/vt:bg-lime group-focus-visible/vt:bg-lime vt-open:bg-lime"
                    >
                      <Motif motif={v.motif} className="h-[0.74em] align-top" />
                    </span>
                    <Picto
                      name="plus"
                      className="h-[0.62em] transition-transform duration-500 ease-echo vt-open:rotate-45 lg:hidden"
                    />
                  </span>
                </A.Trigger>
              </h3>
            </A.Header>
            <A.Content
              forceMount
              id={`${uid}-${v.id}`}
              data-testid="vertical-panel"
              // Closed panels stay in the HTML; they are only hidden once JS is running (html.js).
              // The opening animation is for rows the visitor chose: on the server-rendered open row it
              // would run before hydration with no measured height (the panel sat at 0 and then jumped).
              className="overflow-hidden in-data-[chosen=true]:data-[state=open]:animate-accordion-down vt-shut:hidden"
            >
              <Panel v={v} />
            </A.Content>
          </A.Item>
        ))}
      </A.Root>
    </div>
  );
}
