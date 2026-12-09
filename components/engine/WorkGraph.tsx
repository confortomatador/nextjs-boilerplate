"use client";

import { useCallback, useId, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { CASES, PARTICIPANTS, casesFor } from "@/lib/cases";
import { track } from "@/lib/track";
import { cn } from "@/lib/cn";
import { Picto } from "@/components/ui";
import { useScrollControl } from "@/components/motion";

/* -------------------------------------------------------------------------- */
/* Layout — computed once from the supplied groupings, nothing else.           */
/* -------------------------------------------------------------------------- */

const R = 200;
const round = (v: number) => Math.round(v * 10) / 10;

const ORDER: string[] = [];
CASES.forEach((c) => c.participants.forEach((p) => !ORDER.includes(p) && ORDER.push(p)));

const NODES = ORDER.map((handle, i) => {
  const a = (i / ORDER.length) * Math.PI * 2 - Math.PI / 2;
  return { handle, a, deg: round((a * 180) / Math.PI), x: round(Math.cos(a) * R), y: round(Math.sin(a) * R), count: casesFor(handle).length };
});

/** Cases sit on the inner ring, at the angle of the centroid of their participants. */
const INNER = R * 0.56;
/** Minimum angular distance between two boxes: ~38 units of arc, wider than the 30-unit box. */
const MIN_GAP = 0.34;
const TAU = Math.PI * 2;

const BOXES = (() => {
  const raw = CASES.map((c, i) => {
    const mine = NODES.filter((p) => c.participants.includes(p.handle));
    const x = mine.reduce((s, p) => s + p.x, 0) / mine.length;
    const y = mine.reduce((s, p) => s + p.y, 0) / mine.length;
    // A centroid at the centre has no direction: fall back to an even spread by case order.
    const a = Math.hypot(x, y) < 1 ? (i / CASES.length) * TAU - Math.PI / 2 : Math.atan2(y, x);
    return { c, nodes: mine, a: (a + TAU) % TAU };
  });
  // Deterministic relaxation: neighbours on the ring (wrapping around) push each other apart
  // until every pair is at least MIN_GAP away. Only the angle moves; the data is untouched.
  const ring = raw.map((b, i) => ({ i, a: b.a })).sort((p, q) => p.a - q.a || p.i - q.i);
  const n = ring.length;
  if (n > 1 && n * MIN_GAP < TAU) {
    for (let pass = 0; pass < 200; pass++) {
      let moved = false;
      for (let k = 0; k < n; k++) {
        const cur = ring[k];
        const nxt = ring[(k + 1) % n];
        const gap = nxt.a - cur.a + (k === n - 1 ? TAU : 0);
        if (gap < MIN_GAP - 1e-6) {
          const push = (MIN_GAP - gap) / 2;
          cur.a -= push;
          nxt.a += push;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }
  ring.forEach((p) => (raw[p.i].a = p.a));
  return raw.map((b) => ({ c: b.c, nodes: b.nodes, x: round(Math.cos(b.a) * INNER), y: round(Math.sin(b.a) * INNER) }));
})();

const marker = <span aria-hidden="true" className="bg-lime mr-[0.3em] inline-block size-[0.5em] border-[1.5px] border-current" />;

const SHARED = Object.keys(PARTICIPANTS).filter((h) => casesFor(h).length > 1);

/* -------------------------------------------------------------------------- */
/* Graph                                                                       */
/* -------------------------------------------------------------------------- */

export type WorkGraphProps = {
  /** Called with a case id when the visitor follows a "Case 0X" link in the output. */
  onOpenCase?: (id: string) => void;
  className?: string;
};

/**
 * Relationship graph built strictly from the supplied case groupings, drawn monoline, ink on paper:
 * participants on a ring, cases as small boxed numbers, repeated participants as single shared nodes.
 * The drawing is decorative for assistive tech; the list of participant buttons and the live output
 * next to it carry the same information.
 */
export default function WorkGraph({ onOpenCase, className }: WorkGraphProps) {
  const [sel, setSel] = useState<string | null>(null);
  const listId = useId();
  const related = sel ? casesFor(sel) : [];
  const relatedIds = related.map((c) => c.id);

  const pick = (handle: string) => {
    setSel((s) => (s === handle ? null : handle));
    track("project_view", { mode: "graph", participant: handle });
  };

  return (
    <div className={cn("grid-page gap-y-10 border-t-2", className)}>
      <div className="col-span-4 md:col-span-12 xl:col-span-7">
        <div className="py-8 md:mx-auto md:max-w-[780px] md:p-[17%] xl:max-w-none">
          <svg viewBox="-232 -232 464 464" aria-hidden="true" focusable="false" className="block h-auto w-full overflow-visible font-sans">
            <circle r={R} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 7" vectorEffect="non-scaling-stroke" />
            <circle r={INNER} fill="none" stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" vectorEffect="non-scaling-stroke" />
            <path d="M-9 -3h6v-6h6v6h6v6h-6v6h-6v-6h-6z" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />

            {/* edges */}
            <g stroke="currentColor" vectorEffect="non-scaling-stroke">
              {BOXES.map(({ c, x, y, nodes }) =>
                nodes.map((p) => {
                  const on = relatedIds.includes(c.id);
                  return (
                    <line
                      key={c.id + p.handle}
                      x1={x}
                      y1={y}
                      x2={p.x}
                      y2={p.y}
                      strokeWidth={on ? 2 : 1.25}
                      strokeOpacity={sel && !on ? 0.16 : 1}
                      vectorEffect="non-scaling-stroke"
                    />
                  );
                }),
              )}
            </g>

            {/* cases: boxed numbers */}
            {BOXES.map(({ c, x, y }) => {
              const on = relatedIds.includes(c.id);
              return (
                <g key={c.id} transform={`translate(${x} ${y})`} opacity={sel && !on ? 0.3 : 1}>
                  <rect
                    x="-15"
                    y="-12"
                    width="30"
                    height="24"
                    fill={on ? "var(--color-lime)" : "var(--color-paper)"}
                    stroke="currentColor"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                  />
                  <text y="4.6" textAnchor="middle" fontSize="13" fontWeight="500" fill="currentColor">
                    {c.number}
                  </text>
                </g>
              );
            })}

            {/* participants */}
            {NODES.map((p) => {
              const on = sel === p.handle;
              const linked = related.some((c) => c.participants.includes(p.handle));
              const left = Math.cos(p.a) < -0.001;
              const shared = p.count > 1;
              return (
                <g key={p.handle} opacity={sel && !linked ? 0.3 : 1} className="cursor-pointer" onClick={() => pick(p.handle)}>
                  <g transform={`translate(${p.x} ${p.y})`}>
                    <circle r="16" fill="transparent" />
                    {shared ? <circle r="11" fill="var(--color-paper)" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /> : null}
                    <circle
                      r={shared ? 5.5 : 5}
                      fill={on ? "var(--color-lime)" : shared ? "currentColor" : "var(--color-paper)"}
                      stroke="currentColor"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                  <g transform={`rotate(${left ? p.deg + 180 : p.deg})`} className="hidden md:block">
                    <text
                      x={left ? -(R + 20) : R + 20}
                      y="4.4"
                      textAnchor={left ? "end" : "start"}
                      fontSize="12.5"
                      fontWeight={on ? 500 : 400}
                      fill="currentColor"
                      textDecoration={on ? "underline" : undefined}
                    >
                      {p.handle}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="col-span-4 md:col-span-12 xl:col-span-5 xl:col-start-8">
        <h4 id={listId} className="voice-ui py-[max(0.34em,9px)]">
          Explore por participante
        </h4>
        <ul aria-labelledby={listId} className="voice-ui border-t-2 py-[0.3em]">
          {NODES.map((p, i) => {
            const on = sel === p.handle;
            return (
              <li key={p.handle} className="mr-[0.28em] inline-block whitespace-nowrap">
                <button
                  type="button"
                  data-testid="graph-participant"
                  aria-pressed={on}
                  onClick={() => pick(p.handle)}
                  className="inline-flex min-h-11 cursor-pointer items-center"
                >
                  <span>
                    {on ? marker : null}
                    <span className={cn("decoration-2 underline-offset-[0.18em] [button:hover_&]:underline", on && "underline")}>{p.handle}</span>
                    {SHARED.includes(p.handle) ? (
                      <>
                        <sup aria-hidden="true" className="text-small ml-[0.15em] font-medium">
                          ({p.count})
                        </sup>
                        <span className="sr-only">, {p.count} cases</span>
                      </>
                    ) : null}
                  </span>
                </button>
                {i < NODES.length - 1 ? <span aria-hidden="true">,</span> : null}
              </li>
            );
          })}
        </ul>
        <div data-testid="graph-output" aria-live="polite" className="voice-ui min-h-[3.6em] border-t-2 py-[max(0.34em,9px)]">
          {sel ? (
            <p>
              <Picto name="arcs" className="mr-[0.3em] h-[0.62em]" />
              {sel} aparece em:{" "}
              {related.map((c, i) => (
                <span key={c.id}>
                  {i > 0 ? ", " : null}
                  <a
                    href={`#${c.id}`}
                    className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-[0.18em] hover:italic"
                    onClick={(e) => {
                      if (!onOpenCase) return;
                      e.preventDefault();
                      onOpenCase(c.id);
                    }}
                  >
                    Case {c.number}
                  </a>
                </span>
              ))}
            </p>
          ) : (
            <p className="text-soft">Selecione um participante para ver os cases em que ele aparece.</p>
          )}
        </div>
        <p className="text-small text-soft border-t-2 pt-3 text-pretty">
          O mapa mostra apenas os agrupamentos de cases fornecidos. Não representa relações pessoais, audiências ou métricas.
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Stage — editorial rows ⇄ graph                                              */
/* -------------------------------------------------------------------------- */

type Mode = "editorial" | "graph";

export type WorkStageProps = {
  /** Section label, left of the mode switch ("Projetos em destaque"). */
  label: ReactNode;
  /**
   * The editorial rows (server-rendered). Inside them:
   * - links with `data-case="<id>"` are tracked as `project_view`;
   * - a button with `data-work-switch="graph"` switches to the graph.
   */
  children: ReactNode;
};

/**
 * Client shell of chapter 02: owns the editorial/graph mode. The editorial rows stay in the DOM in
 * both modes (hidden with the `hidden` attribute), so every case is always in the HTML.
 */
export function WorkStage({ label, children }: WorkStageProps) {
  const [mode, setMode] = useState<Mode>("editorial");
  const top = useRef<HTMLDivElement>(null);
  const graphBtn = useRef<HTMLButtonElement>(null);
  const editorialBtn = useRef<HTMLButtonElement>(null);
  const scroll = useScrollControl();

  const toGraph = useCallback(
    (fromRows: boolean) => {
      setMode("graph");
      track("constellation_interaction", { target: "portfolio-graph" });
      if (!fromRows) return;
      // The rows collapse under the pointer: bring the stage top back and keep focus on the switch.
      requestAnimationFrame(() => {
        if (top.current) scroll.scrollTo(top.current, { immediate: true, offset: -16 });
        graphBtn.current?.focus({ preventScroll: true });
      });
    },
    [scroll],
  );

  const toEditorial = useCallback(
    (fromGraphEnd: boolean) => {
      setMode("editorial");
      if (!fromGraphEnd) return;
      requestAnimationFrame(() => {
        if (top.current) scroll.scrollTo(top.current, { immediate: true, offset: -16 });
        editorialBtn.current?.focus({ preventScroll: true });
      });
    },
    [scroll],
  );

  /** Graph output link: back to the editorial rows, bring the case into view and focus it. */
  const openCase = useCallback(
    (id: string) => {
      setMode("editorial");
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const el = document.getElementById(id);
          if (!el) return;
          scroll.scrollTo(el, { offset: -Math.round(window.innerHeight * 0.22) });
          el.querySelector<HTMLAnchorElement>("a")?.focus({ preventScroll: true });
        }),
      );
    },
    [scroll],
  );

  const onRowsClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    const link = target.closest<HTMLElement>("a[data-case]");
    if (link?.dataset.case) track("project_view", { case: link.dataset.case, via: "handle" });
    if (target.closest("[data-work-switch='graph']")) toGraph(true);
  };

  const modeBtn = (on: boolean) => cn("inline-flex min-h-11 cursor-pointer items-center", !on && "text-soft");
  const modeText = (on: boolean) => cn("decoration-2 underline-offset-[0.18em] [button:hover_&]:underline", on && "underline");

  return (
    <div>
      <div ref={top} className="flex flex-wrap items-baseline justify-between gap-x-gutter md:grid md:grid-cols-12">
        <h3 className="voice-ui py-[0.25em] md:col-span-6">{label}</h3>
        <div
          role="group"
          aria-label="Modo de visualização dos projetos"
          className="voice-ui order-3 w-full border-t-2 md:order-2 md:col-span-4 md:col-start-7 md:w-auto md:border-t-0"
        >
          <button
            ref={editorialBtn}
            type="button"
            data-testid="work-mode-editorial"
            aria-pressed={mode === "editorial"}
            onClick={() => toEditorial(false)}
            className={modeBtn(mode === "editorial")}
          >
            <span>
              {mode === "editorial" ? marker : null}
              <span className={modeText(mode === "editorial")}>Editorial</span>
            </span>
          </button>
          <span aria-hidden="true">, </span>
          <button
            ref={graphBtn}
            type="button"
            data-testid="work-mode-graph"
            aria-pressed={mode === "graph"}
            onClick={() => toGraph(false)}
            className={modeBtn(mode === "graph")}
          >
            <span>
              {mode === "graph" ? marker : null}
              <span className={modeText(mode === "graph")}>Constelação</span>
            </span>
          </button>
        </div>
      </div>

      {/* Delegated listener only: the interactive elements inside are real links and buttons. */}
      <div hidden={mode !== "editorial"} onClick={onRowsClick}>
        {children}
      </div>

      {mode === "graph" ? (
        <>
          <WorkGraph onOpenCase={openCase} />
          <div className="mt-10 border-y-2">
            <button
              type="button"
              onClick={() => toEditorial(true)}
              className="voice-display block w-full cursor-pointer px-[0.1em] pb-[0.2em] pt-[0.14em] text-center hover:italic focus-visible:italic focus-visible:-outline-offset-4"
            >
              <Picto name="arrow-left" className="mr-[0.2em] h-[0.5em]" />
              Voltar aos projetos
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
