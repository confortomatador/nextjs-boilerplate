/** Infinite CSS marquee. Duplicate track is aria-hidden; pauses on hover/focus; static under reduced motion. */
export default function Ticker({ items, label, reverse = false, className = "" }: { items: readonly string[]; label: string; reverse?: boolean; className?: string }) {
  const row = (hidden: boolean) => (
    <ul className="tk-row" role="list" aria-hidden={hidden || undefined}>
      {items.map((t) => (
        <li key={t}>
          {t}
          <svg width="10" height="10" viewBox="0 0 5 5" aria-hidden="true" shapeRendering="crispEdges">
            <path d="M2 0h1v2h2v1H3v2H2V3H0V2h2z" fill="currentColor" />
          </svg>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={`tk ${reverse ? "tk-rev" : ""} ${className}`} aria-label={label} role="region">
      <div className="tk-track">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
