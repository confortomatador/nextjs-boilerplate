"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { VERTICALS, type Vertical } from "@/lib/verticals";
import { CASES, caseLabel } from "@/lib/cases";
import { setIntent } from "@/lib/intent";
import { track } from "@/lib/track";
import { Motif } from "./Glyphs";

const STEP = 360 / VERTICALS.length;

function useMedia(q: string, ssr = false) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(q);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => matchMedia(q).matches,
    () => ssr,
  );
}

function Panel({ v, id }: { v: Vertical; id: string }) {
  const related = CASES.filter((c) => c.status === "published" && v.relatedCases.includes(c.id));
  return (
    <div className="cst-panel" id={id} role="region" aria-label={v.name}>
      <p className="eyebrow">
        <span className="px">{v.number}</span> / 07
      </p>
      <h3 className="cst-panel-title">{v.name}</h3>
      <p className="cst-panel-line">{v.line}</p>
      <p className="cst-panel-problem">{v.problem}</p>
      <ul className="tick-list">
        {v.focus.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {v.deliverables.length > 0 && (
        <div className="cst-deliv">
          <p className="eyebrow">Entregas</p>
          <ul className="sticker-list" role="list">
            {v.deliverables.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}
      {v.note && <p className="fine">{v.note}</p>}
      {related.length > 0 && (
        <div className="cst-related">
          <p className="eyebrow">Projetos relacionados</p>
          <ul>
            {related.map((c) => (
              <li key={c.id}>
                <a href={`#${c.id}`}>{caseLabel(c)}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <a
        className="btn btn-primary"
        href="#contato"
        onClick={() => {
          setIntent({ vertical: v.id });
          track("primary_cta_click", { location: "constellation", vertical: v.id });
        }}
      >
        Começar um projeto <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}

export default function Constellation() {
  const desktop = useMedia("(min-width: 960px)", true);
  const [sel, setSel] = useState<number>(0);
  const [open, setOpen] = useState<number | null>(null);
  const uid = useId();

  // Rotate the ring so the selected vertical faces the panel (angle 0 = right).
  const rot = -sel * STEP;

  useEffect(() => {
    track("service_view", { vertical: VERTICALS[sel].id, mode: "constellation" });
  }, [sel]);

  const choose = (i: number) => {
    if (desktop) setSel(i);
    else setOpen((o) => (o === i ? null : i));
    track("constellation_interaction", { vertical: VERTICALS[i].id });
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (!desktop) return;
    const n = VERTICALS.length;
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = n - 1;
    if (next >= 0) {
      e.preventDefault();
      setSel(next);
      (document.getElementById(`${uid}-b${next}`) as HTMLButtonElement | null)?.focus();
    }
  };

  return (
    <div className={`cst ${desktop ? "is-ring" : "is-list"}`} style={{ "--rot": `${rot}deg` } as React.CSSProperties}>
      {desktop && (
        <div className="cst-stage" aria-hidden="true">
          <svg viewBox="-100 -100 200 200" className="cst-svg">
            <circle r="96" className="cst-orbit" />
            <circle r="62" className="cst-orbit cst-orbit-in" />
            <g className="cst-rot">
              {VERTICALS.map((v, i) => {
                const a = (i * STEP * Math.PI) / 180;
                const x = Math.cos(a) * 78, y = Math.sin(a) * 78;
                const nx = Math.cos(a + (STEP * Math.PI) / 180) * 78, ny = Math.sin(a + (STEP * Math.PI) / 180) * 78;
                return (
                  <g key={v.id}>
                    <line x1="0" y1="0" x2={x} y2={y} className={`cst-spoke ${i === sel ? "on" : ""}`} pathLength={1} />
                    <line x1={x} y1={y} x2={nx} y2={ny} className="cst-chord" />
                  </g>
                );
              })}
            </g>
          </svg>
          <div className="cst-core">
            <span className="px">ECHO</span>
          </div>
        </div>
      )}

      <ul className="cst-nodes" role="list" aria-label="Sete verticais estratégicas">
        {VERTICALS.map((v, i) => {
          const active = desktop ? i === sel : open === i;
          const panelId = desktop ? `${uid}-panel` : `${uid}-p${i}`;
          return (
            <li key={v.id} className={`cst-node ${active ? "is-active" : ""}`} style={{ "--a": `${i * STEP}deg` } as React.CSSProperties}>
              <button
                id={`${uid}-b${i}`}
                type="button"
                className="cst-btn"
                aria-expanded={active}
                aria-controls={panelId}
                onClick={() => choose(i)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className="cst-glyph">
                  <Motif motif={v.motif} />
                </span>
                <span className="cst-num px">{v.number}</span>
                <span className="cst-name">{v.name}</span>
                {!desktop && <span className="cst-line">{v.line}</span>}
                {!desktop && <span className="cst-toggle" aria-hidden="true">{active ? "−" : "+"}</span>}
              </button>
              {!desktop && active && <Panel v={v} id={panelId} />}
            </li>
          );
        })}
      </ul>

      {desktop && <Panel key={VERTICALS[sel].id} v={VERTICALS[sel]} id={`${uid}-panel`} />}
    </div>
  );
}
