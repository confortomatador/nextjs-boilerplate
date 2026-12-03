import { briefingText, type Lead } from "../briefing";
import { AUDIENCES, type AudienceId } from "../content";
import { VERTICALS } from "../verticals";
import { sanitizeLeadMeta } from "../lead-meta";
import type { EnrichedLead, LeadQueue, LeadTier } from "./types";

/**
 * TIER RULE — transparent routing help, not a judgement of the lead.
 * It is derived ONLY from the monthly budget band the person declared:
 *
 *   "Acima de R$ 250 mil"        → A
 *   "R$ 80 mil a R$ 250 mil"     → A
 *   "R$ 20 mil a R$ 80 mil"      → B
 *   "Até R$ 20 mil"              → C
 *   "Ainda não sei" / em branco  → unknown
 *
 * Creators and athletes usually do not declare a budget, so they land in
 * "unknown" — route them by `queue`, not by tier.
 */
export const TIER_BY_BUDGET: Record<string, LeadTier> = {
  "Acima de R$ 250 mil": "A",
  "R$ 80 mil a R$ 250 mil": "A",
  "R$ 20 mil a R$ 80 mil": "B",
  "Até R$ 20 mil": "C",
  "Ainda não sei": "unknown",
};

export const tierFor = (budget: string): LeadTier => TIER_BY_BUDGET[budget.trim()] ?? "unknown";

/** QUEUE RULE — derived only from the audience chosen in step 1 of the form. */
export const QUEUE_BY_AUDIENCE: Record<AudienceId, LeadQueue> = {
  marca: "marcas",
  creator: "creators",
  esporte: "sports",
  negocios: "negocios",
};

/** Sentence shown next to the consent checkbox (components/engine/ContactForm.tsx) — keep in sync. Sent to CRMs as proof of consent. */
export const CONSENT_TEXT = "Concordo que a Echo Digital use estes dados apenas para responder ao meu contato, conforme a Política de Privacidade.";

/** Digits only; prefixes 55 when the number looks like a Brazilian DDD + number. */
export function normalizeWhatsapp(raw: string) {
  const digits = raw.replace(/\D/g, "").replace(/^0+/, "");
  if (!digits) return "";
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

export interface EnrichOptions {
  meta?: unknown;
  /** Public site origin, used to build pageUri. */
  siteUrl?: string;
  now?: Date;
  id?: string;
}

export function enrich(lead: Lead, opts: EnrichOptions = {}): EnrichedLead {
  if (!lead.audience) throw new Error("enrich() expects a validated lead");
  const audience = lead.audience;
  const meta = sanitizeLeadMeta(opts.meta);
  const origin = (opts.siteUrl || "").replace(/\/+$/, "");
  const path = meta.landing && meta.landing.startsWith("/") ? meta.landing : "/";
  const clean: Lead = {
    ...lead,
    name: lead.name.trim(),
    company: lead.company.trim(),
    email: lead.email.trim().toLowerCase(),
    whatsapp: lead.whatsapp.trim(),
    message: lead.message.trim(),
  };
  return {
    id: opts.id ?? crypto.randomUUID(),
    receivedAt: (opts.now ?? new Date()).toISOString(),
    source: "website",
    audience,
    audienceLabel: AUDIENCES.find((a) => a.id === audience)?.formLabel ?? audience,
    verticals: [...lead.verticals],
    verticalNames: lead.verticals.map((v) => VERTICALS.find((x) => x.id === v)?.name).filter((n): n is string => Boolean(n)),
    goal: lead.goal,
    budget: lead.budget,
    tier: tierFor(lead.budget),
    queue: QUEUE_BY_AUDIENCE[audience],
    name: clean.name,
    company: clean.company,
    email: clean.email,
    whatsapp: clean.whatsapp,
    whatsappE164: normalizeWhatsapp(clean.whatsapp),
    message: clean.message,
    consent: true,
    consentText: CONSENT_TEXT,
    briefing: briefingText(clean),
    meta,
    pageUri: `${origin}${path}`,
  };
}

/** Flat, vendor-neutral view used by the spreadsheet-like connectors. */
export function flatRow(l: EnrichedLead) {
  return {
    id: l.id,
    receivedAt: l.receivedAt,
    source: l.source,
    queue: l.queue,
    tier: l.tier,
    audience: l.audience,
    audienceLabel: l.audienceLabel,
    name: l.name,
    company: l.company,
    email: l.email,
    whatsapp: l.whatsappE164,
    goal: l.goal,
    budget: l.budget,
    verticals: l.verticalNames.join(", "),
    message: l.message,
    consent: "sim",
    utm_source: l.meta.utm_source ?? "",
    utm_medium: l.meta.utm_medium ?? "",
    utm_campaign: l.meta.utm_campaign ?? "",
    utm_term: l.meta.utm_term ?? "",
    utm_content: l.meta.utm_content ?? "",
    referrer: l.meta.referrer ?? "",
    landing: l.meta.landing ?? "",
  };
}

export type FlatRow = ReturnType<typeof flatRow>;
