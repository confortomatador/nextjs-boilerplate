import { env, flag, isHttpsUrl, postJson, truncate } from "./http";
import type { Connector, EnrichedLead } from "./types";

/**
 * Slack — incoming webhook with a compact Block Kit message. Best-effort alert.
 *
 * Env: SLACK_WEBHOOK_URL (required), SLACK_INCLUDE_CONTACT ("true" to show e-mail/WhatsApp;
 *      by default the alert carries no direct contact data — open the CRM/e-mail for that).
 */

// Slack mrkdwn: escape the three control characters so user text cannot inject links or mentions.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function slackPayload(l: EnrichedLead, includeContact: boolean) {
  const field = (label: string, value: string) => ({ type: "mrkdwn", text: `*${label}*\n${esc(value) || "—"}` });
  const fields = [
    field("Perfil", l.audienceLabel),
    field("Empresa ou perfil", truncate(l.company, 80)),
    field("Objetivo", l.goal),
    field("Verba · tier", `${l.budget || "não informada"} · ${l.tier}`),
    field("Verticais", l.verticalNames.join(", ") || "A definir"),
    field("Fila", l.queue),
  ];
  const blocks: unknown[] = [
    { type: "header", text: { type: "plain_text", text: truncate(`Novo briefing — ${l.queue}`, 150), emoji: false } },
    { type: "section", fields },
    { type: "section", text: { type: "mrkdwn", text: `*Mensagem*\n${esc(truncate(l.message, 280))}` } },
  ];
  if (includeContact) {
    blocks.push({
      type: "section",
      fields: [field("Nome", l.name), field("E-mail", l.email), ...(l.whatsappE164 ? [field("WhatsApp", `+${l.whatsappE164}`)] : [])],
    });
  }
  const origin = [l.meta.utm_source && `utm_source=${l.meta.utm_source}`, l.meta.utm_campaign && `utm_campaign=${l.meta.utm_campaign}`, l.meta.referrer && `ref=${l.meta.referrer}`]
    .filter(Boolean)
    .join(" · ");
  blocks.push({ type: "context", elements: [{ type: "mrkdwn", text: esc(`${l.receivedAt} · id ${l.id}${origin ? ` · ${origin}` : ""}`) }] });
  return {
    // Fallback text for notifications: no personal contact data.
    text: `Novo briefing (${l.queue}, tier ${l.tier}) — ${esc(truncate(l.company, 80))}`,
    blocks,
  };
}

export const slack: Connector = {
  id: "slack",
  label: "Alerta no Slack",
  kind: "best-effort",
  isConfigured: (e) => isHttpsUrl(env(e, "SLACK_WEBHOOK_URL")),
  deliver(lead, ctx) {
    return postJson(this.id, env(ctx.env, "SLACK_WEBHOOK_URL"), slackPayload(lead, flag(ctx.env, "SLACK_INCLUDE_CONTACT")), ctx);
  },
};
