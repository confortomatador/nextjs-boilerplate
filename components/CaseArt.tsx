import { hashString, rng } from "@/lib/seed";

/**
 * Deterministic generative composition for a case without approved media.
 * Each participant becomes a signal source; the shared field between them
 * is drawn as halftone dots — the connection is the image.
 * Replace with approved photography by setting `photos` on the case.
 */
export default function CaseArt({ seed, sources, className }: { seed: string; sources: number; className?: string }) {
  const r = rng(hashString(seed));
  const W = 400, H = 300;
  const pts = Array.from({ length: sources }, (_, i) => {
    const t = (i + 0.5) / sources;
    return { x: 60 + t * (W - 120) + (r() - 0.5) * 40, y: 80 + r() * (H - 160) };
  });
  const dots: { x: number; y: number; s: number }[] = [];
  const step = 16;
  for (let y = step / 2; y < H; y += step) {
    for (let x = step / 2; x < W; x += step) {
      let v = 0;
      for (const p of pts) {
        const d = Math.hypot(x - p.x, y - p.y);
        v += Math.max(0, Math.cos(d / 11)) * Math.exp(-d / 150);
      }
      const s = Math.min(5.5, v * 3.2);
      if (s > 0.6) dots.push({ x, y, s });
    }
  }
  const ring = (p: { x: number; y: number }, k: number) =>
    [28, 52, 80].map((rad, j) => (
      <circle key={`${k}-${j}`} cx={p.x} cy={p.y} r={rad} fill="none" stroke="currentColor" strokeOpacity={0.5 - j * 0.14} strokeWidth="1" strokeDasharray={`${4 + j * 3} ${3 + j * 2}`} />
    ));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <g className="ca-dots">
        {dots.map((d, i) => (
          <rect key={i} x={d.x - d.s / 2} y={d.y - d.s / 2} width={d.s} height={d.s} />
        ))}
      </g>
      <g className="ca-rings">{pts.map(ring)}</g>
      <polyline points={pts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="currentColor" className="ca-link" strokeWidth="1.5" />
      {pts.map((p, i) => (
        <path key={i} className="ca-node" transform={`translate(${p.x - 7.5} ${p.y - 7.5}) scale(3)`} d="M2 0h1v2h2v1H3v2H2V3H0V2h2z" />
      ))}
    </svg>
  );
}
