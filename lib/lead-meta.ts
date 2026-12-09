/**
 * Lead attribution metadata — CLIENT-safe (no server imports, no cookies, no storage).
 *
 * `collectLeadMeta()` runs in the browser right before the form is submitted.
 * `sanitizeLeadMeta()` is pure and is also used by the API route, which never
 * trusts what the browser sends.
 */

export interface LeadMeta {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  /** Hostname of document.referrer only (never the full URL). */
  referrer?: string;
  /** Pathname where the form was submitted (no query string, no hash). */
  landing?: string;
}

export const LEAD_META_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "referrer", "landing"] as const;

const MAX: Record<(typeof LEAD_META_KEYS)[number], number> = {
  utm_source: 80,
  utm_medium: 80,
  utm_campaign: 120,
  utm_term: 120,
  utm_content: 120,
  referrer: 120,
  landing: 160,
};

/** Keeps only known keys, as short single-line strings. Anything else is dropped. */
export function sanitizeLeadMeta(raw: unknown): LeadMeta {
  const out: LeadMeta = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const src = raw as Record<string, unknown>;
  for (const key of LEAD_META_KEYS) {
    const v = src[key];
    if (typeof v !== "string") continue;
    const clean = v
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX[key]);
    if (clean) out[key] = clean;
  }
  return out;
}

/** Reads UTM parameters, the referrer hostname and the current path. Browser only. */
export function collectLeadMeta(): LeadMeta {
  if (typeof window === "undefined") return {};
  const raw: Record<string, string> = {};
  try {
    const params = new URLSearchParams(window.location.search);
    for (const key of LEAD_META_KEYS) {
      if (!key.startsWith("utm_")) continue;
      const v = params.get(key);
      if (v) raw[key] = v;
    }
  } catch {
    /* ignore malformed query strings */
  }
  try {
    if (document.referrer) {
      const host = new URL(document.referrer).hostname;
      if (host && host !== window.location.hostname) raw.referrer = host;
    }
  } catch {
    /* ignore malformed referrers */
  }
  if (window.location.pathname) raw.landing = window.location.pathname;
  return sanitizeLeadMeta(raw);
}
