import { env, jsonMap, postJson } from "./http";
import type { Connector, EnrichedLead } from "./types";

/**
 * Notion — creates a page in a database.
 *   POST https://api.notion.com/v1/pages   (Authorization: Bearer NOTION_TOKEN, Notion-Version)
 *
 * Env: NOTION_TOKEN, NOTION_DATABASE_ID (required)
 *      NOTION_VERSION (default "2022-06-28")
 *      NOTION_PROPERTIES (optional JSON renaming properties, e.g. {"company":"Conta","tier":"Prioridade"};
 *        use "" as the name to skip a property).
 *
 * Default property names and REQUIRED Notion types:
 *   company  "Empresa" (title)      name   "Nome" (rich_text)    email "E-mail" (email)
 *   whatsapp "WhatsApp" (phone_number)   audience "Perfil" (select)   queue "Fila" (select)
 *   tier "Tier" (select)   goal "Objetivo" (select)   budget "Verba" (select)
 *   verticals "Verticais" (multi_select)   receivedAt "Recebido em" (date)
 *   source "Origem" (rich_text)   id "ID" (rich_text)
 * The full briefing goes in the page body, followed by one paragraph with the consent sentence.
 */

export const NOTION_DEFAULT_PROPS = {
  company: "Empresa",
  name: "Nome",
  email: "E-mail",
  whatsapp: "WhatsApp",
  audience: "Perfil",
  queue: "Fila",
  tier: "Tier",
  goal: "Objetivo",
  budget: "Verba",
  verticals: "Verticais",
  receivedAt: "Recebido em",
  source: "Origem",
  id: "ID",
} as const;

type PropKey = keyof typeof NOTION_DEFAULT_PROPS;

const rich = (content: string) => [{ type: "text", text: { content: content.slice(0, 2000).toWellFormed() } }];

/** Splits text in pieces of at most `max` UTF-16 units without ever cutting a surrogate pair in two. */
export function chunk(text: string, max = 1900): string[] {
  const out: string[] = [];
  for (let i = 0; i < text.length; ) {
    let end = Math.min(text.length, i + max);
    const last = text.charCodeAt(end - 1);
    if (end < text.length && last >= 0xd800 && last <= 0xdbff) end -= 1;
    out.push(text.slice(i, end));
    i = end;
  }
  return out;
}
// Notion select options cannot contain commas.
const option = (name: string) => ({ name: name.replace(/,/g, " ").slice(0, 100) });

export function notionPayload(l: EnrichedLead, databaseId: string, rename: Record<string, string> = {}) {
  const properties: Record<string, unknown> = {};
  const set = (key: PropKey, value: unknown) => {
    const name = key in rename ? rename[key] : NOTION_DEFAULT_PROPS[key];
    if (name) properties[name] = value;
  };
  const origin = [l.meta.utm_source, l.meta.utm_medium, l.meta.utm_campaign].filter(Boolean).join(" / ") || l.meta.referrer || "direto";
  set("company", { title: rich(l.company) });
  set("name", { rich_text: rich(l.name) });
  set("email", { email: l.email });
  if (l.whatsappE164) set("whatsapp", { phone_number: `+${l.whatsappE164}` });
  set("audience", { select: option(l.audienceLabel) });
  set("queue", { select: option(l.queue) });
  set("tier", { select: option(l.tier) });
  if (l.goal) set("goal", { select: option(l.goal) });
  if (l.budget) set("budget", { select: option(l.budget) });
  set("verticals", { multi_select: l.verticalNames.map(option) });
  set("receivedAt", { date: { start: l.receivedAt } });
  set("source", { rich_text: rich(origin) });
  set("id", { rich_text: rich(l.id) });

  // Paragraph blocks hold at most 2000 characters of text each.
  // The last paragraph is the proof of consent (exact sentence shown next to the checkbox + when).
  const paragraphs = [...chunk(l.briefing), `Consentimento: sim — ${l.consentText} (${l.receivedAt})`];
  return {
    parent: { database_id: databaseId },
    properties,
    children: paragraphs.map((c) => ({ object: "block", type: "paragraph", paragraph: { rich_text: rich(c) } })),
  };
}

export const notion: Connector = {
  id: "notion",
  label: "Notion (banco de dados)",
  kind: "record",
  isConfigured: (e) => env(e, "NOTION_TOKEN").length > 0 && env(e, "NOTION_DATABASE_ID").length > 0,
  deliver(lead, ctx) {
    return postJson(this.id, "https://api.notion.com/v1/pages", notionPayload(lead, env(ctx.env, "NOTION_DATABASE_ID"), jsonMap(ctx.env, "NOTION_PROPERTIES")), ctx, {
      headers: { authorization: `Bearer ${env(ctx.env, "NOTION_TOKEN")}`, "notion-version": env(ctx.env, "NOTION_VERSION") || "2022-06-28" },
    });
  },
};
