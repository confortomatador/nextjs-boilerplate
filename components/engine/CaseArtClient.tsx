"use client";
import { useSyncExternalStore } from "react";
import { useFinePointer, useFx } from "@/components/motion";
import CaseArt, { type CaseArtProps } from "./CaseArt";

/**
 * Client boundary for plates that are only ever drawn in the browser.
 * Passing `<CaseArt />` elements from a Server Component into a client one serialises every SVG
 * path twice (HTML + flight payload); through these wrappers only the three props travel.
 */
export default function CaseArtClient(props: CaseArtProps) {
  return <CaseArt {...props} />;
}

const MD = "(min-width: 768px)";
const subscribeMd = (cb: () => void) => {
  const mq = window.matchMedia(MD);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * The plate for the inline row thumbnails. They exist only where the cursor preview does not
 * (touch, lite and static modes) and never below 768px — the same rule as the CSS on their wrapper —
 * so the plate is drawn after mount, only where it will actually be seen, and never ships in the
 * server HTML. The thumbnails are decorative (`aria-hidden` wrapper): nothing is lost without JS.
 */
export function CaseThumbArt(props: CaseArtProps) {
  const fx = useFx();
  const fine = useFinePointer();
  const wide = useSyncExternalStore(
    subscribeMd,
    () => window.matchMedia(MD).matches,
    () => false,
  );
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!mounted || !wide || (fine && fx !== "lite" && fx !== "static")) return null;
  return <CaseArt {...props} />;
}
