"use client";
import { useSyncExternalStore } from "react";
import { getFx, onFx, type FxMode } from "@/lib/fx";

const FINE = "(hover: hover) and (pointer: fine)";

function subscribeFx(cb: () => void) {
  return onFx(() => cb());
}
function subscribeFine(cb: () => void) {
  const mq = window.matchMedia(FINE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** Current effects mode ("auto" | "full" | "lite" | "static"). "auto" on the server. Re-renders when the visitor changes it. */
export function useFx(): FxMode {
  return useSyncExternalStore(subscribeFx, getFx, () => "auto" as FxMode);
}

/** true when html[data-fx="static"] — no tweens, no shuffles, one static frame. */
export function useIsStatic(): boolean {
  return useFx() === "static";
}

/** true on devices with a mouse/trackpad (hover + fine pointer). false on the server and on touch. */
export function useFinePointer(): boolean {
  return useSyncExternalStore(
    subscribeFine,
    () => window.matchMedia(FINE).matches,
    () => false,
  );
}

/** true only for data-fx auto/full on a fine pointer: Lenis, cursor preview and other "rich" extras. */
export function useRichFx(): boolean {
  const fx = useFx();
  const fine = useFinePointer();
  return fine && (fx === "auto" || fx === "full");
}

/** Imperative checks for event handlers / effects. */
export function fxIsStatic(): boolean {
  return getFx() === "static";
}
export function fxIsRich(): boolean {
  const fx = getFx();
  return (fx === "auto" || fx === "full") && typeof window !== "undefined" && window.matchMedia(FINE).matches;
}

export type { FxMode };
