"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Live counters fed by the Resonance Engine ("echo:stats"): two ruled rows, label left, number right.
 * Purely decorative numbers (not metrics), so the whole list is hidden from assistive tech.
 */
export default function HeroStats({ className }: { className?: string }) {
  const [s, setS] = useState({ signals: 0, echoes: 0 });
  useEffect(() => {
    const h = (e: Event) => setS((e as CustomEvent<{ signals: number; echoes: number }>).detail);
    window.addEventListener("echo:stats", h);
    return () => window.removeEventListener("echo:stats", h);
  }, []);
  const f = (n: number) => String(Math.min(n, 999999)).padStart(3, "0");
  const row = "flex items-baseline justify-between gap-gutter border-t-2 py-[max(0.34em,9px)]";
  return (
    <dl aria-hidden="true" className={cn("voice-ui grid grid-cols-2 gap-x-gutter md:block", className)}>
      <div className={row}>
        <dt>Sinais</dt>
        <dd className="tabular-nums">{f(s.signals)}</dd>
      </div>
      <div className={row}>
        <dt>Ecos</dt>
        <dd className="tabular-nums">{f(s.echoes)}</dd>
      </div>
    </dl>
  );
}
