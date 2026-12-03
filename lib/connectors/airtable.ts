import { flatRow, type FlatRow } from "./enrich";
import { env, jsonMap, postJson } from "./http";
import type { Connector, EnrichedLead } from "./types";

/**
 * Airtable — creates one record.
 *   POST https://api.airtable.com/v0/{AIRTABLE_BASE_ID}/{AIRTABLE_TABLE}   (Authorization: Bearer AIRTABLE_TOKEN)
 *
 * Env: AIRTABLE_TOKEN (personal access token with data.records:write on the base),
 *      AIRTABLE_BASE_ID ("app…"), AIRTABLE_TABLE (table name or "tbl…" id)
 *      AIRTABLE_FIELDS (optional JSON renaming columns, e.g. {"company":"Conta"}; "" skips a column).
 *
 * `typecast: true` lets Airtable create missing select options; the COLUMNS must already exist.
 */

export const AIRTABLE_DEFAULT_FIELDS: Record<keyof FlatRow, string> = {
  id: "ID",
  receivedAt: "Recebido em",
  source: "Fonte",
  queue: "Fila",
  tier: "Tier",
  audience: "",
  audienceLabel: "Perfil",
  name: "Nome",
  company: "Empresa",
  email: "E-mail",
  whatsapp: "WhatsApp",
  goal: "Objetivo",
  budget: "Verba",
  verticals: "Verticais",
  message: "Mensagem",
  consent: "Consentimento",
  utm_source: "UTM source",
  utm_medium: "UTM medium",
  utm_campaign: "UTM campaign",
  utm_term: "",
  utm_content: "",
  referrer: "Referrer",
  landing: "Página",
};

export function airtablePayload(l: EnrichedLead, rename: Record<string, string> = {}) {
  const row = flatRow(l);
  const fields: Record<string, unknown> = {};
  for (const key of Object.keys(row) as (keyof FlatRow)[]) {
    const name = key in rename ? rename[key] : AIRTABLE_DEFAULT_FIELDS[key];
    const value = row[key];
    if (!name || value === "") continue;
    // "Verticais" is meant to be a multiple-select column.
    // Values go as typed: the REST API stores text literally (no formula evaluation), so the
    // spreadsheet guard used for Sheets would only add a stray apostrophe to "@perfil".
    fields[name] = key === "verticals" ? l.verticalNames : value;
  }
  return { records: [{ fields }], typecast: true };
}

export const airtable: Connector = {
  id: "airtable",
  label: "Airtable",
  kind: "record",
  isConfigured: (e) => env(e, "AIRTABLE_TOKEN").length > 0 && /^app[A-Za-z0-9]+$/.test(env(e, "AIRTABLE_BASE_ID")) && env(e, "AIRTABLE_TABLE").length > 0,
  deliver(lead, ctx) {
    const url = `https://api.airtable.com/v0/${env(ctx.env, "AIRTABLE_BASE_ID")}/${encodeURIComponent(env(ctx.env, "AIRTABLE_TABLE"))}`;
    return postJson(this.id, url, airtablePayload(lead, jsonMap(ctx.env, "AIRTABLE_FIELDS")), ctx, {
      headers: { authorization: `Bearer ${env(ctx.env, "AIRTABLE_TOKEN")}` },
    });
  },
};
