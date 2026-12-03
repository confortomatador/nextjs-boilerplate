import { env, flag, postJson, truncate } from "./http";
import type { Connector, EnrichedLead } from "./types";

/**
 * RD Station Marketing — conversion event with the public API key.
 *   POST https://api.rd.services/platform/conversions?api_key={RDSTATION_API_KEY}
 *
 * Env: RDSTATION_API_KEY (required), RDSTATION_CONVERSION_ID (default "site-comecar-um-projeto"),
 *      RDSTATION_SKIP_CUSTOM_FIELDS ("true" to send only the standard fields).
 *
 * Custom fields (create them in RD Station with exactly these API identifiers):
 *   cf_perfil, cf_objetivo, cf_verticais, cf_verba, cf_tier, cf_fila, cf_mensagem
 *
 * Legal basis: consent for DATA PROCESSING (answering the contact). We do not send a
 * "communications" basis nor `available_for_mailing` — the form has no newsletter opt-in.
 */

export const RD_DEFAULT_CONVERSION = "site-comecar-um-projeto";

export function rdstationPayload(l: EnrichedLead, conversionId: string, skipCustom: boolean) {
  const payload: Record<string, unknown> = {
    conversion_identifier: conversionId || RD_DEFAULT_CONVERSION,
    email: l.email,
    name: l.name,
    company_name: l.company,
    legal_bases: [{ category: "data_processing", type: "consent", status: "granted" }],
  };
  if (l.whatsappE164) payload.mobile_phone = `+${l.whatsappE164}`;
  if (l.meta.utm_source) payload.traffic_source = l.meta.utm_source;
  if (l.meta.utm_medium) payload.traffic_medium = l.meta.utm_medium;
  if (l.meta.utm_campaign) payload.traffic_campaign = l.meta.utm_campaign;
  if (l.meta.utm_term) payload.traffic_value = l.meta.utm_term;
  if (!skipCustom) {
    payload.cf_perfil = l.audienceLabel;
    payload.cf_objetivo = l.goal;
    if (l.verticalNames.length) payload.cf_verticais = l.verticalNames.join(", ");
    if (l.budget) payload.cf_verba = l.budget;
    payload.cf_tier = l.tier;
    payload.cf_fila = l.queue;
    payload.cf_mensagem = truncate(l.message, 2000);
  }
  return { event_type: "CONVERSION", event_family: "CDP", payload };
}

export const rdstation: Connector = {
  id: "rdstation",
  label: "RD Station Marketing (conversão)",
  kind: "record",
  isConfigured: (e) => env(e, "RDSTATION_API_KEY").length > 0,
  deliver(lead, ctx) {
    const url = `https://api.rd.services/platform/conversions?api_key=${encodeURIComponent(env(ctx.env, "RDSTATION_API_KEY"))}`;
    return postJson(this.id, url, rdstationPayload(lead, env(ctx.env, "RDSTATION_CONVERSION_ID"), flag(ctx.env, "RDSTATION_SKIP_CUSTOM_FIELDS")), ctx, {
      headers: { accept: "application/json" },
    });
  },
};
