"use client";

import { useEffect, useMemo, useState } from "react";
import { CASES, PARTICIPANTS, casesFor, instagramUrl, type CaseStudy } from "@/lib/cases";
import { track } from "@/lib/track";
import CaseArt from "./CaseArt";

type Mode = "editorial" | "constelacao";

function Handles({ c }: { c: CaseStudy }) {
  return (
    <p className="case-handles">
      {c.participants.map((h, i) => (
        <span key={h}>
          {i > 0 && (
            <>
              {" "}
              <span className="case-x" aria-hidden="true">×</span>{" "}
            </>
          )}
          <a href={instagramUrl(h)} target="_blank" rel="noopener noreferrer" onClick={() => track("project_view", { case: c.id, via: "handle" })}>
            {h}
            <span className="sr-only"> (Instagram, abre em nova aba)</span>
          </a>
        </span>
      ))}
    </p>
  );
}

function Editorial() {
  return (
    <ol className="cases" role="list">
      {CASES.map((c, i) => (
        <li key={c.id} id={c.id} className={`case ${c.featured ? "is-featured" : ""} ${i % 2 ? "is-flip" : ""}`} data-reveal>
          <div className="case-media">
            {c.photos[0]?.rightsApproved ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={c.photos[0].src} alt={c.photos[0].alt} width={c.photos[0].width} height={c.photos[0].height} loading="lazy" decoding="async" />
            ) : (
              <CaseArt seed={c.participants.join("|")} sources={c.participants.length} className="case-art" />
            )}
          </div>
          <div className="case-body">
            <p className="case-num">
              <span className="px">CASE {c.number}</span>
              <span className="case-count">{c.participants.length} vozes conectadas</span>
            </p>
            <Handles c={c} />
            {c.context && <p className="case-context">{c.context}</p>}
            {c.echoRole && <p className="case-role"><strong>Papel da Echo:</strong> {c.echoRole}</p>}
            {c.verifiedResults && (
              <ul className="tick-list">
                {c.verifiedResults.map((r) => <li key={r}>{r}</li>)}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Relationship graph built strictly from the supplied case groupings. */
function Graph() {
  const [sel, setSel] = useState<string | null>(null);
  const layout = useMemo(() => {
    const order: string[] = [];
    CASES.forEach((c) => c.participants.forEach((p) => !order.includes(p) && order.push(p)));
    const P = order.map((h, i) => {
      const a = (i / order.length) * Math.PI * 2 - Math.PI / 2;
      return { h, x: Math.cos(a) * 205, y: Math.sin(a) * 205, a };
    });
    const C = CASES.map((c) => {
      const mine = P.filter((p) => c.participants.includes(p.h));
      const x = mine.reduce((s, p) => s + p.x, 0) / mine.length;
      const y = mine.reduce((s, p) => s + p.y, 0) / mine.length;
      const k = 0.55 / Math.max(0.35, Math.hypot(x, y) / 205);
      return { c, x: x * Math.min(1, k), y: y * Math.min(1, k) };
    });
    return { P, C };
  }, []);

  const related = sel ? casesFor(sel).map((c) => c.id) : [];
  const shared = Object.keys(PARTICIPANTS).filter((h) => casesFor(h).length > 1);

  const pick = (h: string) => {
    setSel((s) => (s === h ? null : h));
    track("project_view", { mode: "graph", participant: h });
  };

  return (
    <div className="graph">
      <svg viewBox="-260 -260 520 520" className="graph-svg" aria-hidden="true">
        <circle r="205" className="graph-orbit" />
        {layout.C.map(({ c, x, y }) =>
          c.participants.map((h) => {
            const p = layout.P.find((q) => q.h === h)!;
            const on = sel ? related.includes(c.id) : false;
            return <line key={c.id + h} x1={x} y1={y} x2={p.x} y2={p.y} className={`graph-edge ${on ? "on" : ""} ${sel && !on ? "dim" : ""}`} />;
          }),
        )}
        {layout.C.map(({ c, x, y }) => (
          <g key={c.id} transform={`translate(${x} ${y})`} className={`graph-case ${related.includes(c.id) ? "on" : ""}`}>
            <rect x="-13" y="-13" width="26" height="26" />
            <text y="4" textAnchor="middle">{c.number}</text>
          </g>
        ))}
        {layout.P.map((p) => {
          const on = sel === p.h;
          const right = Math.cos(p.a) >= 0;
          return (
            <g key={p.h} transform={`translate(${p.x} ${p.y})`} className={`graph-p ${on ? "on" : ""} ${shared.includes(p.h) ? "shared" : ""}`} onClick={() => pick(p.h)}>
              <circle r={shared.includes(p.h) ? 9 : 6} />
              <text x={right ? 14 : -14} y="4" textAnchor={right ? "start" : "end"}>{p.h}</text>
            </g>
          );
        })}
      </svg>
      <div className="graph-side">
        <p className="eyebrow">Explore por participante</p>
        <ul className="graph-list" role="list">
          {layout.P.map((p) => (
            <li key={p.h}>
              <button type="button" aria-pressed={sel === p.h} onClick={() => pick(p.h)}>
                {p.h}
                {shared.includes(p.h) && <span className="graph-badge">{casesFor(p.h).length} cases</span>}
              </button>
            </li>
          ))}
        </ul>
        <div className="graph-out" aria-live="polite">
          {sel ? (
            <p>
              <strong>{sel}</strong> aparece em:{" "}
              {casesFor(sel).map((c, i) => (
                <span key={c.id}>
                  {i > 0 && ", "}
                  <a href={`#${c.id}`} onClick={(e) => { e.preventDefault(); window.dispatchEvent(new CustomEvent("echo:portfolio-mode", { detail: c.id })); }}>
                    Case {c.number}
                  </a>
                </span>
              ))}
            </p>
          ) : (
            <p>Selecione um participante para ver os cases em que ele aparece.</p>
          )}
          <p className="fine">O mapa mostra apenas os agrupamentos de cases fornecidos. Não representa relações pessoais, audiências ou métricas.</p>
        </div>
      </div>
    </div>
  );
}

export default function Portfolio() {
  const [mode, setMode] = useState<Mode>("editorial");

  // Graph links switch back to editorial mode and bring the case into view.
  useEffect(() => {
    const h = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      setMode("editorial");
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.querySelector<HTMLAnchorElement>("a")?.focus({ preventScroll: true });
      });
    };
    window.addEventListener("echo:portfolio-mode", h);
    return () => window.removeEventListener("echo:portfolio-mode", h);
  }, []);

  return (
    <div className="portfolio">
      <div className="seg" role="group" aria-label="Modo de visualização dos projetos">
        <button type="button" aria-pressed={mode === "editorial"} onClick={() => setMode("editorial")}>
          Editorial
        </button>
        <button
          type="button"
          aria-pressed={mode === "constelacao"}
          onClick={() => {
            setMode("constelacao");
            track("constellation_interaction", { target: "portfolio-graph" });
          }}
        >
          Constelação
        </button>
      </div>
      {mode === "editorial" ? <Editorial /> : <Graph />}
    </div>
  );
}
