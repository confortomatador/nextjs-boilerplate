import { env, flag, postJson } from "./http";
import type { Connector, EnrichedLead } from "./types";

/**
 * HubSpot — Forms submission API (v3 "integration" endpoint, no private token).
 *   POST https://api.hsforms.com/submissions/v3/integration/submit/{portalId}/{formGuid}
 *
 * Env: HUBSPOT_PORTAL_ID, HUBSPOT_FORM_GUID (required)
 *      HUBSPOT_FIELD_PREFIX (optional, e.g. "echo_") — when set, also sends the custom
 *        contact properties `${prefix}perfil`, `objetivo`, `verticais`, `verba`, `tier`,
 *        `fila`, `utm_source`, `utm_medium`, `utm_campaign`. They must exist in HubSpot
 *        AND be added to the form, otherwise HubSpot may reject or ignore them.
 *      HUBSPOT_SUBSCRIPTION_TYPE_ID (optional) — records consent to ONE-TO-ONE contact
 *        about this request under that subscription type. Not a newsletter opt-in.
 *      HUBSPOT_SKIP_CONSENT (optional, "true") — omit legalConsentOptions for portals
 *        without the GDPR/LGPD privacy settings turned on.
 */

const CONTACT = "0-1";

export function hubspotPayload(l: EnrichedLead, prefix: string, subscriptionTypeId: string, skipConsent: boolean) {
  const [first, ...rest] = l.name.split(/\s+/);
  const f = (name: string, value: string) => ({ objectTypeId: CONTACT, name, value });
  const fields = [f("email", l.email), f("firstname", first ?? ""), f("lastname", rest.join(" ")), f("company", l.company), f("message", l.briefing)];
  if (l.whatsappE164) fields.push(f("phone", `+${l.whatsappE164}`));
  if (prefix) {
    const custom: [string, string][] = [
      ["perfil", l.audienceLabel],
      ["objetivo", l.goal],
      ["verticais", l.verticalNames.join("; ")],
      ["verba", l.budget],
      ["tier", l.tier],
      ["fila", l.queue],
      ["utm_source", l.meta.utm_source ?? ""],
      ["utm_medium", l.meta.utm_medium ?? ""],
      ["utm_campaign", l.meta.utm_campaign ?? ""],
    ];
    for (const [k, v] of custom) if (v) fields.push(f(`${prefix}${k}`, v));
  }
  const subId = Number(subscriptionTypeId);
  return {
    submittedAt: Date.parse(l.receivedAt),
    fields: fields.filter((x) => x.value !== ""),
    context: { pageUri: l.pageUri, pageName: "Echo Digital — Começar um projeto" },
    ...(skipConsent
      ? {}
      : {
          legalConsentOptions: {
            consent: {
              consentToProcess: true,
              text: l.consentText,
              ...(Number.isInteger(subId) && subId > 0
                ? { communications: [{ value: true, subscriptionTypeId: subId, text: "Contato individual sobre este briefing." }] }
                : {}),
            },
          },
        }),
  };
}

export const hubspot: Connector = {
  id: "hubspot",
  label: "HubSpot (Forms API)",
  kind: "record",
  isConfigured: (e) => /^\d+$/.test(env(e, "HUBSPOT_PORTAL_ID")) && /^[0-9a-f-]{32,36}$/i.test(env(e, "HUBSPOT_FORM_GUID")),
  deliver(lead, ctx) {
    const url = `https://api.hsforms.com/submissions/v3/integration/submit/${env(ctx.env, "HUBSPOT_PORTAL_ID")}/${env(ctx.env, "HUBSPOT_FORM_GUID")}`;
    const payload = hubspotPayload(lead, env(ctx.env, "HUBSPOT_FIELD_PREFIX"), env(ctx.env, "HUBSPOT_SUBSCRIPTION_TYPE_ID"), flag(ctx.env, "HUBSPOT_SKIP_CONSENT"));
    return postJson(this.id, url, payload, ctx);
  },
};
