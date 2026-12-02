"use client";
/**
 * Privacy-conscious event bus. Events are dispatched as DOM events and pushed
 * to `window.dataLayer` ONLY after the visitor has granted analytics consent
 * (`localStorage["echo-consent"] === "granted"`). No analytics vendor is
 * loaded by this codebase. Never pass form contents or personal data here.
 */
export type EchoEvent =
  | "primary_cta_click"
  | "service_view"
  | "project_view"
  | "audience_path_selected"
  | "contact_start"
  | "contact_step_complete"
  | "contact_submit_success"
  | "contact_submit_error"
  | "constellation_interaction"
  | "resonance_interaction"
  | "signal_lab_generate"
  | "sports_interest";

/** Commercial conversions vs. exploratory interactions. */
export const CONVERSION_EVENTS: EchoEvent[] = ["primary_cta_click", "contact_start", "contact_step_complete", "contact_submit_success"];

export function track(event: EchoEvent, props: Record<string, string | number | boolean> = {}) {
  if (typeof window === "undefined") return;
  const detail = { event, kind: CONVERSION_EVENTS.includes(event) ? "conversion" : "exploration", ...props };
  window.dispatchEvent(new CustomEvent("echo:track", { detail }));
  let consent = false;
  try {
    consent = localStorage.getItem("echo-consent") === "granted";
  } catch {}
  if (!consent) return;
  const w = window as unknown as { dataLayer?: unknown[] };
  (w.dataLayer ||= []).push(detail);
}
