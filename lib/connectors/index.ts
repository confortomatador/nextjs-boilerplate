/**
 * Form connectors — registry and dispatch. SERVER-ONLY (reads secrets from process.env).
 * See docs/AUTOMATIONS.md for setup and .env.example for every variable.
 */
import { airtable } from "./airtable";
import { hubspot } from "./hubspot";
import { notion } from "./notion";
import { rdstation } from "./rdstation";
import { resendAutoreply, resendNotify } from "./resend";
import { sheets } from "./sheets";
import { slack } from "./slack";
import type { Connector, DeliveryContext, DeliveryResult, EnrichedLead, Env } from "./types";
import { webhook } from "./webhook";

export const CONNECTORS: readonly Connector[] = [webhook, hubspot, rdstation, resendNotify, sheets, notion, airtable, slack, resendAutoreply];

export type DispatchCode = "ok" | "not_configured" | "delivery_failed";

export interface DispatchOutcome {
  code: DispatchCode;
  /** Ids of the systems of record that accepted the lead. */
  delivered: string[];
  /** One entry per configured connector that ran (ids and statuses only — no PII). */
  results: DeliveryResult[];
}

export interface DispatchOptions {
  env?: Env;
  fetch?: typeof fetch;
  connectors?: readonly Connector[];
  timeoutMs?: number;
  bestEffortTimeoutMs?: number;
  log?: (line: string) => void;
}

async function run(list: readonly Connector[], lead: EnrichedLead, ctx: DeliveryContext): Promise<DeliveryResult[]> {
  const settled = await Promise.allSettled(list.map((c) => c.deliver(lead, ctx)));
  return settled.map((s, i) => (s.status === "fulfilled" ? s.value : { id: list[i].id, ok: false, error: "exception" }));
}

/**
 * POLICY
 * 1. Every configured "record" connector runs in parallel (Promise.allSettled).
 * 2. No record connector configured  → not_configured  (route answers 503).
 * 3. All configured ones failed       → delivery_failed (route answers 502); nothing else is sent.
 * 4. At least one succeeded           → ok; then the "best-effort" connectors (Slack alert,
 *    autoresponder) run in parallel. Their result never changes the outcome — and they only run
 *    after a success, so nobody is told "we received your briefing" when it was not stored.
 */
export async function dispatch(lead: EnrichedLead, opts: DispatchOptions = {}): Promise<DispatchOutcome> {
  const env = opts.env ?? process.env;
  const base = { env, fetch: opts.fetch ?? globalThis.fetch };
  const configured = (opts.connectors ?? CONNECTORS).filter((c) => {
    try {
      return c.isConfigured(env);
    } catch {
      return false;
    }
  });
  const records = configured.filter((c) => c.kind === "record");
  const extras = configured.filter((c) => c.kind === "best-effort");
  const log = opts.log ?? ((line: string) => console.info(line));

  if (records.length === 0) return { code: "not_configured", delivered: [], results: [] };

  const results = await run(records, lead, { ...base, timeoutMs: opts.timeoutMs ?? 8000 });
  const delivered = results.filter((r) => r.ok).map((r) => r.id);
  if (delivered.length > 0 && extras.length > 0) {
    results.push(...(await run(extras, lead, { ...base, timeoutMs: opts.bestEffortTimeoutMs ?? 4000 })));
  }
  const code: DispatchCode = delivered.length > 0 ? "ok" : "delivery_failed";
  log(`[contact] ${code} ${results.map((r) => `${r.id}=${r.ok ? "ok" : (r.error ?? "fail")}`).join(" ")}`);
  return { code, delivered, results };
}

/** Which connectors are configured — ids only, safe to expose in a health check. */
export function configuredConnectors(env: Env = process.env) {
  return CONNECTORS.filter((c) => c.isConfigured(env)).map((c) => ({ id: c.id, kind: c.kind }));
}

export { enrich } from "./enrich";
export type { Connector, DeliveryContext, DeliveryResult, EnrichedLead, Env } from "./types";
