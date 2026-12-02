"use client";

import { useId, useRef, useState } from "react";

/** Accessible WAI-ARIA tabs with roving focus (arrow keys, Home, End). */
export default function Tabs<T extends { id?: string; name: string }>({
  items,
  label,
  className = "",
  renderTab,
  renderPanel,
  onChange,
}: {
  items: readonly T[];
  label: string;
  className?: string;
  renderTab?: (item: T, i: number, active: boolean) => React.ReactNode;
  renderPanel: (item: T, i: number) => React.ReactNode;
  onChange?: (i: number) => void;
}) {
  const [cur, setCur] = useState(0);
  const uid = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const go = (i: number, focus = false) => {
    setCur(i);
    onChange?.(i);
    if (focus) refs.current[i]?.focus();
  };
  const onKey = (e: React.KeyboardEvent) => {
    const n = items.length;
    const map: Record<string, number> = { ArrowRight: (cur + 1) % n, ArrowDown: (cur + 1) % n, ArrowLeft: (cur - 1 + n) % n, ArrowUp: (cur - 1 + n) % n, Home: 0, End: n - 1 };
    if (e.key in map) {
      e.preventDefault();
      go(map[e.key], true);
    }
  };
  return (
    <div className={`tabs ${className}`} style={{ "--cur": cur, "--n": items.length } as React.CSSProperties}>
      <div role="tablist" aria-label={label} className="tablist" onKeyDown={onKey}>
        {items.map((it, i) => (
          <button
            key={it.name}
            ref={(el) => { refs.current[i] = el; }}
            role="tab"
            type="button"
            id={`${uid}-t${i}`}
            aria-selected={cur === i}
            aria-controls={`${uid}-p${i}`}
            tabIndex={cur === i ? 0 : -1}
            onClick={() => go(i)}
            className="tab"
          >
            {renderTab ? renderTab(it, i, cur === i) : it.name}
          </button>
        ))}
      </div>
      {items.map((it, i) => (
        <div key={it.name} role="tabpanel" id={`${uid}-p${i}`} aria-labelledby={`${uid}-t${i}`} hidden={cur !== i} className="tabpanel" tabIndex={0}>
          {cur === i && renderPanel(it, i)}
        </div>
      ))}
    </div>
  );
}
