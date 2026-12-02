"use client";
/**
 * Visual-effects preference shared by every generative system.
 *  - "auto":   choose a tier from device capability + measured frame time
 *  - "full":   visitor explicitly asked for the richest tier
 *  - "lite":   reduced density / frame rate
 *  - "static": no animation (also the default when prefers-reduced-motion)
 */
export type FxMode = "auto" | "full" | "lite" | "static";
export type Tier = "ultra" | "balanced" | "lite" | "static";

const EVT = "echo:fx";

export function getFx(): FxMode {
  if (typeof document === "undefined") return "auto";
  const v = document.documentElement.dataset.fx as FxMode | undefined;
  return v ?? "auto";
}

export function setFx(mode: FxMode) {
  document.documentElement.dataset.fx = mode;
  try {
    if (mode === "auto") localStorage.removeItem("echo-fx");
    else localStorage.setItem("echo-fx", mode);
  } catch {}
  window.dispatchEvent(new CustomEvent(EVT, { detail: mode }));
}

export function onFx(cb: (m: FxMode) => void) {
  const h = (e: Event) => cb((e as CustomEvent<FxMode>).detail);
  window.addEventListener(EVT, h);
  return () => window.removeEventListener(EVT, h);
}

/** Initial capability guess — refined later by frame-time monitoring. */
export function initialTier(mode: FxMode): Tier {
  if (mode === "static") return "static";
  if (mode === "lite") return "lite";
  if (mode === "full") return "ultra";
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (nav.connection?.saveData) return "lite";
  const cores = nav.hardwareConcurrency || 4;
  const mem = nav.deviceMemory ?? 4;
  const coarse = matchMedia("(pointer: coarse)").matches;
  if (cores >= 8 && mem >= 8 && !coarse) return "ultra";
  if (cores <= 2 || mem <= 2) return "lite";
  return "balanced";
}

export const downgrade = (t: Tier): Tier => (t === "ultra" ? "balanced" : t === "balanced" ? "lite" : t);
