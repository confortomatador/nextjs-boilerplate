/** Brand glyph system: pixel cross, four-point star, segmented ring, and the seven vertical motifs. */
import type { Motif } from "@/lib/verticals";

export function PixelCross({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 5 5" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <path d="M2 0h1v2h2v1H3v2H2V3H0V2h2z" fill="currentColor" />
    </svg>
  );
}

export function Star4({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path d="M10 0c.7 5.6 3.4 8.6 10 10-6.6 1.4-9.3 4.4-10 10-.7-5.6-3.4-8.6-10-10C6.6 8.6 9.3 5.6 10 0z" fill="currentColor" />
    </svg>
  );
}

export function SegRing({ size = 120, segments = 24, gap = 0.35, stroke = 2, className }: { size?: number; segments?: number; gap?: number; stroke?: number; className?: string }) {
  const r = 50 - stroke;
  const c = 2 * Math.PI * r;
  const seg = c / segments;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeDasharray={`${seg * (1 - gap)} ${seg * gap}`} />
    </svg>
  );
}

const M: Record<Motif, React.ReactNode> = {
  humans: (
    <>
      <circle cx="20" cy="20" r="14" className="m-ring" />
      <path d="M19 12h2v3h3v2h-3v3h-2v-3h-3v-2h3z" />
      <path d="M8 22h2v2h2v2h-2v2H8v-2H6v-2h2z" opacity=".7" />
      <path d="M30 22h2v2h2v2h-2v2h-2v-2h-2v-2h2z" opacity=".7" />
    </>
  ),
  branches: <path className="m-line" d="M6 20h10l6-8h12M16 20l6 8h12M22 12l4-6M22 28l4 6" />,
  waves: (
    <>
      <circle cx="10" cy="20" r="3" />
      <path className="m-line m-wave" d="M16 12a10 10 0 0 1 0 16M22 8a16 16 0 0 1 0 24M28 4a22 22 0 0 1 0 32" />
    </>
  ),
  converge: (
    <>
      <path className="m-line" d="M4 6l13 12M36 6L23 18M4 34l13-12M36 34L23 22" />
      <rect x="17" y="17" width="6" height="6" />
    </>
  ),
  bridge: (
    <>
      <circle cx="9" cy="20" r="6" className="m-ring" />
      <circle cx="31" cy="20" r="6" className="m-ring" />
      <path className="m-line" d="M15 20h10" />
    </>
  ),
  emerge: (
    <>
      <circle cx="20" cy="20" r="14" className="m-ring" strokeDasharray="4 3" />
      <rect x="15" y="15" width="10" height="10" className="m-emerge" />
    </>
  ),
  beams: <path className="m-line" d="M4 10h24l-4-4M4 20h30l-4-4M4 30h20l-4-4" />,
};

export function Motif({ motif, size = 40 }: { motif: Motif; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className={`motif motif-${motif}`} aria-hidden="true">
      <g fill="currentColor" stroke="currentColor">{M[motif]}</g>
    </svg>
  );
}
