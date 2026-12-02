"use client";

import { setIntent, type Intent } from "@/lib/intent";
import { track, type EchoEvent } from "@/lib/track";

/**
 * Link that records intent, tracks the event and — on desktop hover —
 * sends a signal into the Resonance Engine from the button's position.
 */
export default function Cta({
  href = "#contato",
  className = "btn btn-primary",
  children,
  location,
  intent,
  event = "primary_cta_click",
  resonate = false,
}: {
  href?: string;
  className?: string;
  children: React.ReactNode;
  location: string;
  intent?: Intent;
  event?: EchoEvent;
  resonate?: boolean;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={() => {
        if (intent) setIntent(intent);
        track(event, { location, ...(intent?.audience ? { audience: intent.audience } : {}) });
      }}
      onPointerEnter={(e) => {
        if (!resonate || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        window.dispatchEvent(new CustomEvent("echo:signal", { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, source: "cta" } }));
      }}
    >
      {children}
    </a>
  );
}
