import { createHmac, timingSafeEqual } from "node:crypto";
import { env, isHttpsUrl, post } from "./http";
import type { Connector, EnrichedLead } from "./types";

/**
 * Generic JSON webhook — Zapier "Webhooks by Zapier", Make "Custom webhook",
 * n8n "Webhook", Pipedream HTTP trigger or any internal endpoint.
 *
 * Env: CONTACT_WEBHOOK_URL (required), CONTACT_WEBHOOK_SECRET (optional).
 *
 * With a secret, two headers let the receiver verify the request:
 *   X-Echo-Timestamp: unix seconds
 *   X-Echo-Signature: "sha256=" + hex( HMAC-SHA256(secret, `${timestamp}.${rawBody}`) )
 */

export const WEBHOOK_VERSION = 1;

export function webhookPayload(l: EnrichedLead) {
  return {
    version: WEBHOOK_VERSION,
    event: "lead.created",
    id: l.id,
    receivedAt: l.receivedAt,
    source: l.source,
    routing: { queue: l.queue, tier: l.tier },
    audience: l.audience,
    audienceLabel: l.audienceLabel,
    verticals: l.verticals,
    verticalNames: l.verticalNames,
    goal: l.goal,
    budget: l.budget,
    name: l.name,
    company: l.company,
    email: l.email,
    whatsapp: l.whatsapp,
    whatsappE164: l.whatsappE164,
    message: l.message,
    consent: l.consent,
    consentText: l.consentText,
    briefing: l.briefing,
    meta: l.meta,
    pageUri: l.pageUri,
  };
}

export function signWebhook(secret: string, timestamp: string | number, rawBody: string) {
  return `sha256=${createHmac("sha256", secret).update(`${timestamp}.${rawBody}`).digest("hex")}`;
}

/** Reference verifier (also used by the tests). `toleranceSec` rejects replays. */
export function verifyWebhook(secret: string, timestamp: string, rawBody: string, signature: string, nowSec = Math.floor(Date.now() / 1000), toleranceSec = 300) {
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > toleranceSec) return false;
  const expected = Buffer.from(signWebhook(secret, timestamp, rawBody));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export const webhook: Connector = {
  id: "webhook",
  label: "Webhook genérico (Zapier, Make, n8n, Pipedream)",
  kind: "record",
  isConfigured: (e) => isHttpsUrl(env(e, "CONTACT_WEBHOOK_URL")),
  async deliver(lead, ctx) {
    const body = JSON.stringify(webhookPayload(lead));
    const headers: Record<string, string> = {
      "user-agent": "echo-digital-site/1",
      "x-echo-event": "lead.created",
      "x-echo-delivery": lead.id,
    };
    const secret = env(ctx.env, "CONTACT_WEBHOOK_SECRET");
    if (secret) {
      const ts = String(Math.floor(Date.now() / 1000));
      headers["x-echo-timestamp"] = ts;
      headers["x-echo-signature"] = signWebhook(secret, ts, body);
    }
    return post(this.id, env(ctx.env, "CONTACT_WEBHOOK_URL"), body, ctx, { headers });
  },
};
