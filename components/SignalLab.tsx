"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { hashString, rng } from "@/lib/seed";
import { track } from "@/lib/track";

/**
 * ECHO SIGNAL LAB — a creative visual experiment.
 * A seed (brand name) is hashed into a deterministic set of parameters and
 * drawn as a resonance composition. Same seed + variation → same artwork.
 * Shared links carry only the numeric hash, never the typed text.
 */

interface Params { seed: number; freq: number; sym: number; density: number; rhythm: number; spiral: number; }

function paramsFrom(seed: number): Params {
  const r = rng(seed);
  return {
    seed,
    freq: 4 + Math.floor(r() * 9),
    sym: 3 + Math.floor(r() * 7),
    density: 6 + Math.floor(r() * 14),
    rhythm: 0.25 + r() * 0.6,
    spiral: (r() - 0.5) * 1.4,
  };
}

const SIZE = 1080;

function draw(c: CanvasRenderingContext2D, p: Params, label: string, t = 0) {
  const r = rng(p.seed ^ 0x9e3779b9);
  const S = SIZE, cx = S / 2, cy = S / 2;
  c.fillStyle = "#0A0A0A";
  c.fillRect(0, 0, S, S);

  // Interference halftone field.
  const step = 18;
  for (let y = step / 2; y < S; y += step) {
    for (let x = step / 2; x < S; x += step) {
      const dx = x - cx, dy = y - cy;
      const d = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx);
      const v = Math.sin(d * p.freq * 0.012 - t + Math.cos(a * p.sym + d * 0.004 * p.spiral) * 1.8);
      const fall = Math.max(0, 1 - d / (S * 0.52));
      const s = Math.max(0, v) * 7 * fall;
      if (s < 0.8) continue;
      c.fillStyle = v > 0.82 ? "rgba(196,232,91,0.9)" : "rgba(242,241,220,0.32)";
      c.fillRect(x - s / 2, y - s / 2, s, s);
    }
  }

  // Segmented rings — the frequency.
  for (let i = 1; i <= p.freq; i++) {
    const rad = (i / p.freq) * S * 0.42;
    const circ = 2 * Math.PI * rad;
    const segs = p.sym * (i + 1);
    const seg = circ / segs;
    c.setLineDash([seg * (1 - p.rhythm * 0.6), seg * p.rhythm * 0.6]);
    c.lineDashOffset = t * 20 * (i % 2 ? 1 : -1);
    c.strokeStyle = i % 3 === 0 ? "rgba(196,232,91,0.85)" : "rgba(242,241,220,0.22)";
    c.lineWidth = i % 3 === 0 ? 3 : 1.5;
    c.beginPath();
    c.arc(cx, cy, rad, 0, Math.PI * 2);
    c.stroke();
  }
  c.setLineDash([]);

  // Symmetric node network — distinct signals coexisting.
  const wedge: { a: number; d: number }[] = [];
  for (let i = 0; i < p.density; i++) wedge.push({ a: r() * ((Math.PI * 2) / p.sym), d: 0.12 + r() * 0.3 });
  const pts: { x: number; y: number }[][] = [];
  for (let k = 0; k < p.sym; k++) {
    const off = (k * Math.PI * 2) / p.sym + t * 0.05;
    pts.push(wedge.map((w) => {
      const a = w.a + off + w.d * p.spiral;
      return { x: cx + Math.cos(a) * w.d * S, y: cy + Math.sin(a) * w.d * S };
    }));
  }
  c.strokeStyle = "rgba(196,232,91,0.35)";
  c.lineWidth = 1.2;
  c.beginPath();
  for (const g of pts) {
    for (let i = 0; i < g.length; i++) {
      const j = (i * 7 + 3) % g.length;
      c.moveTo(g[i].x, g[i].y);
      c.lineTo(g[j].x, g[j].y);
    }
  }
  c.stroke();
  c.fillStyle = "#C4E85B";
  for (const g of pts) for (const q of g) {
    const u = 4;
    c.fillRect(q.x - u / 2, q.y - u * 1.5, u, u * 3);
    c.fillRect(q.x - u * 1.5, q.y - u / 2, u * 3, u);
  }

  // The voice at the center.
  c.fillStyle = "#C4E85B";
  c.fillRect(cx - 8, cy - 24, 16, 48);
  c.fillRect(cx - 24, cy - 8, 48, 16);

  // Signature.
  c.fillStyle = "rgba(242,241,220,0.9)";
  c.font = `600 30px ${getComputedStyle(document.documentElement).getPropertyValue("--font-pixel") || "monospace"}, monospace`;
  c.textBaseline = "alphabetic";
  c.fillText(`SINAL #${p.seed.toString(36).toUpperCase().slice(-6)}`, 48, S - 52);
  if (label) {
    c.textAlign = "right";
    c.fillText(label.toUpperCase().slice(0, 28), S - 48, S - 52);
    c.textAlign = "left";
  }
  c.fillStyle = "rgba(196,232,91,0.9)";
  c.font = `500 20px ${getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace"}, monospace`;
  c.fillText("ECHO SIGNAL LAB", 48, 72);
}

export default function SignalLab() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState("");
  const [label, setLabel] = useState("");
  const [p, setP] = useState<Params | null>(null);
  const [variation, setVariation] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const render = useCallback((params: Params, lbl: string) => {
    const c = canvas.current?.getContext("2d");
    if (c) draw(c, params, lbl);
  }, []);

  // Restore a shared signal (#sinal-<hash>).
  useEffect(() => {
    const m = location.hash.match(/^#sinal-([0-9a-z]+)$/i);
    if (!m) return;
    const seed = parseInt(m[1], 36);
    if (!Number.isFinite(seed)) return;
    const params = paramsFrom(seed);
    const id = requestAnimationFrame(() => {
      setP(params);
      render(params, "");
    });
    return () => cancelAnimationFrame(id);
  }, [render]);

  useEffect(() => {
    if (!animating || !p) return;
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      draw(c, p, label, (now - t0) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) setAnimating(false); });
    io.observe(canvas.current!);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [animating, p, label]);

  const generate = (e?: React.FormEvent, v = variation) => {
    e?.preventDefault();
    const clean = name.trim();
    if (!clean) { setError("Digite o nome da sua marca, uma palavra ou uma ideia."); return; }
    setError("");
    const params = paramsFrom(hashString(clean.toLowerCase(), v));
    setP(params);
    setLabel(clean);
    setAnimating(false);
    render(params, clean);
    setMsg("");
    track("signal_lab_generate", { variation: v });
  };

  const another = () => { const v = variation + 1; setVariation(v); generate(undefined, v); };

  const share = async () => {
    if (!p) return;
    const url = `${location.origin}${location.pathname}#sinal-${p.seed.toString(36)}`;
    try {
      if (navigator.share) await navigator.share({ title: "Meu sinal — Echo Signal Lab", url });
      else { await navigator.clipboard.writeText(url); setMsg("Link copiado. Ele carrega apenas o código do sinal, não o texto digitado."); }
    } catch { /* share dismissed */ }
  };

  const download = () => {
    canvas.current?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `echo-sinal-${p?.seed.toString(36)}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  };

  const reduced = typeof document !== "undefined" && document.documentElement.dataset.fx === "static";

  return (
    <div className="lab">
      <form className="lab-form" onSubmit={generate} noValidate>
        <label htmlFor="lab-seed" className="field-label">Nome da sua marca</label>
        <div className="lab-row">
          <input
            id="lab-seed"
            className="input"
            value={name}
            maxLength={60}
            autoComplete="off"
            placeholder="Ex.: sua marca, uma palavra, uma ideia"
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!!error}
            aria-describedby={error ? "lab-err" : "lab-help"}
          />
          <button className="btn btn-lime" type="submit">Gerar meu sinal</button>
        </div>
        {error ? <p id="lab-err" className="field-error" role="alert">{error}</p> : <p id="lab-help" className="fine">Nada do que você digita é enviado ou salvo. A composição é gerada no seu navegador.</p>}
      </form>

      <div className={`lab-stage ${p ? "has-signal" : ""}`}>
        <canvas ref={canvas} width={SIZE} height={SIZE} className="lab-canvas" role="img" aria-label={p ? `Composição generativa com frequência ${p.freq}, simetria ${p.sym} e ${p.density * p.sym} nós.` : "Área da composição generativa"} />
        {!p && <div className="lab-empty" aria-hidden="true"><span className="px">AGUARDANDO SINAL</span></div>}
      </div>

      {p && (
        <div className="lab-out">
          <dl className="lab-params">
            <div><dt>Frequência</dt><dd>{p.freq}</dd></div>
            <div><dt>Simetria</dt><dd>{p.sym}</dd></div>
            <div><dt>Nós</dt><dd>{p.density * p.sym}</dd></div>
            <div><dt>Ritmo</dt><dd>{Math.round(p.rhythm * 100)}</dd></div>
          </dl>
          <div className="lab-actions">
            {!reduced && (
              <button type="button" className="btn btn-ghost" aria-pressed={animating} onClick={() => setAnimating((a) => !a)}>
                {animating ? "Pausar frequência" : "Explorar minha frequência"}
              </button>
            )}
            {label && <button type="button" className="btn btn-ghost" onClick={another}>Gerar outra composição</button>}
            <button type="button" className="btn btn-ghost" onClick={share}>Compartilhar meu sinal</button>
            <button type="button" className="btn btn-ghost" onClick={download}>Baixar minha composição</button>
          </div>
          <p className="fine" aria-live="polite">{msg || "Experimento visual criativo. Não é uma avaliação de marca nem uma previsão de marketing."}</p>
        </div>
      )}
    </div>
  );
}
