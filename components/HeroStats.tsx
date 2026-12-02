"use client";

import { useEffect, useState } from "react";

/** Live counters fed by the Resonance Engine ("echo:stats"). Purely decorative numbers, not metrics. */
export default function HeroStats() {
  const [s, setS] = useState({ signals: 0, echoes: 0 });
  useEffect(() => {
    const h = (e: Event) => setS((e as CustomEvent<{ signals: number; echoes: number }>).detail);
    window.addEventListener("echo:stats", h);
    return () => window.removeEventListener("echo:stats", h);
  }, []);
  const f = (n: number) => String(Math.min(n, 999999)).padStart(3, "0");
  return (
    <div className="stats">
      <dl className="stats-dl" aria-hidden="true">
        <div>
          <dt>sinais</dt>
          <dd className="px">{f(s.signals)}</dd>
        </div>
        <div>
          <dt>ecos</dt>
          <dd className="px">{f(s.echoes)}</dd>
        </div>
      </dl>
      <p className="stats-cap">Simulação ao vivo: cada anel que alcança uma voz vira um novo eco. Toque na tela para emitir um sinal.</p>
    </div>
  );
}
