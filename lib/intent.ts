"use client";
/** Carries the visitor's chosen audience/vertical into the contact experience. */
import type { AudienceId } from "./content";
import type { VerticalId } from "./verticals";

export interface Intent { audience?: AudienceId; vertical?: VerticalId; }
const KEY = "echo-intent";

export function setIntent(next: Intent) {
  let cur: Intent = {};
  try { cur = JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch {}
  const merged = { ...cur, ...next };
  try { sessionStorage.setItem(KEY, JSON.stringify(merged)); } catch {}
  window.dispatchEvent(new CustomEvent("echo:intent", { detail: merged }));
}

export function readIntent(): Intent {
  try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { return {}; }
}
