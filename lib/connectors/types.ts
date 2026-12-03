/**
 * Form connectors — shared types. SERVER-ONLY: never import lib/connectors/*
 * from a client component (it reads secrets from the environment).
 */
import type { Lead } from "../briefing";
import type { AudienceId } from "../content";
import type { VerticalId } from "../verticals";
import type { LeadMeta } from "../lead-meta";

export type Env = Record<string, string | undefined>;

export type LeadTier = "A" | "B" | "C" | "unknown";
export type LeadQueue = "marcas" | "creators" | "sports" | "negocios";

/** What every connector receives: the validated lead plus derived routing fields. */
export interface EnrichedLead {
  /** Random id for this submission (UUID). Use it for idempotency downstream. */
  id: string;
  /** ISO 8601, UTC. */
  receivedAt: string;
  source: "website";

  audience: AudienceId;
  /** Form label of the audience, e.g. "Sou marca". */
  audienceLabel: string;
  verticals: VerticalId[];
  /** Official vertical names, same order as `verticals`. */
  verticalNames: string[];
  goal: string;
  /** Declared monthly budget band, verbatim from the form ("" when not informed). */
  budget: string;
  /** Routing help derived from `budget` only. See lib/connectors/enrich.ts for the rule. */
  tier: LeadTier;
  /** Suggested inbox/queue derived from `audience` only. */
  queue: LeadQueue;

  name: string;
  company: string;
  email: string;
  /** As typed ("" when not informed). */
  whatsapp: string;
  /** Digits only, with country code 55 when a Brazilian DDD number was typed ("" when not informed). */
  whatsappE164: string;
  message: string;
  consent: true;
  /** The exact sentence shown next to the consent checkbox. */
  consentText: string;

  /** Plain-text briefing (same text the visitor can copy in the UI). */
  briefing: string;
  meta: LeadMeta;
  /** Absolute URL of the page where the form was submitted. */
  pageUri: string;
}

export interface DeliveryResult {
  id: string;
  ok: boolean;
  /** HTTP status returned by the vendor, when there was a response. */
  status?: number;
  /** Short machine code — never contains PII or vendor response bodies. */
  error?: string;
}

export interface DeliveryContext {
  env: Env;
  fetch: typeof fetch;
  timeoutMs: number;
}

export interface Connector {
  id: string;
  label: string;
  /**
   * "record": a system of record — its success decides whether the submission succeeded.
   * "best-effort": notifications/courtesy messages — never decide success.
   */
  kind: "record" | "best-effort";
  isConfigured(env: Env): boolean;
  /** Must never throw: failures are reported in the result. */
  deliver(lead: EnrichedLead, ctx: DeliveryContext): Promise<DeliveryResult>;
}

export type { Lead, LeadMeta };
