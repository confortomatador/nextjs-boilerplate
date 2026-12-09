import { hashString, rng } from "@/lib/seed";
import { cn } from "@/lib/cn";

export type CaseArtProps = {
  /** Deterministic seed — the participants' handles joined. */
  seed: string;
  /** Number of signal sources (one per participant). */
  sources: number;
  className?: string;
};

const W = 400;
const H = 500;
const STEP = 12.5;

/**
 * Deterministic generative plate for a case without approved media: an ink rectangle in which
 * every participant is a signal source. Lime monoline rings leave each source, and the field
 * where the signals meet is printed as a paper halftone — the connection is the image.
 * Pure SVG, no state: safe in Server Components and cheap inside the cursor preview.
 * Replace with approved photography by setting `photos` on the case.
 */
export default function CaseArt({ seed, sources, className }: CaseArtProps) {
  const r = rng(hashString(seed));
  const n = Math.max(1, sources);
  const flip = r() > 0.5;

  // Sources run down a loose diagonal so the plate reads in portrait and when cropped to a thumbnail.
  const pts = Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const x = 92 + t * (W - 184) + (r() - 0.5) * 56;
    const y = 104 + t * (H - 208) + (r() - 0.5) * 64;
    return { x: flip ? W - x : x, y };
  });
  const wave = 9 + r() * 5;

  const dots: { x: number; y: number; s: number }[] = [];
  for (let y = STEP / 2; y < H; y += STEP) {
    for (let x = STEP / 2; x < W; x += STEP) {
      let v = 0;
      for (const p of pts) {
        const d = Math.hypot(x - p.x, y - p.y);
        v += Math.max(0, Math.cos(d / wave)) * Math.exp(-d / 170);
      }
      const s = Math.min(6.2, v * 3.4);
      if (s > 0.7) dots.push({ x: Math.round((x - s / 2) * 10) / 10, y: Math.round((y - s / 2) * 10) / 10, s: Math.round(s * 10) / 10 });
    }
  }

  const f = (v: number) => Math.round(v * 10) / 10;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={cn("block bg-ink", className)}
    >
      <rect width={W} height={H} fill="var(--color-ink)" />
      {/* The whole halftone is ONE path (a square per dot): ~540 nodes less per plate. */}
      <path fill="var(--color-paper)" d={dots.map((d) => `M${d.x} ${d.y}h${d.s}v${d.s}h-${d.s}z`).join("")} />
      <g fill="none" stroke="var(--color-lime)" strokeWidth="1.5" vectorEffect="non-scaling-stroke">
        {pts.map((p, k) =>
          [34, 68, 108, 154].map((rad, j) => (
            <circle
              key={`${k}-${j}`}
              cx={f(p.x)}
              cy={f(p.y)}
              r={rad}
              strokeOpacity={1 - j * 0.2}
              strokeDasharray={j === 0 ? undefined : `${6 + j * 5} ${4 + j * 3}`}
              strokeDashoffset={j * 7 + k * 11}
            />
          )),
        )}
      </g>
      {pts.length > 1 ? (
        <polyline points={pts.map((p) => `${f(p.x)},${f(p.y)}`).join(" ")} fill="none" stroke="var(--color-paper)" strokeWidth="1.5" />
      ) : null}
      {pts.map((p, i) => (
        <path
          key={i}
          transform={`translate(${f(p.x - 12)} ${f(p.y - 12)})`}
          d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"
          fill="var(--color-lime)"
          stroke="var(--color-ink)"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}
