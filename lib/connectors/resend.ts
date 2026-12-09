import { env, flag, postJson } from "./http";
import type { Connector, DeliveryContext, EnrichedLead, Env } from "./types";

/**
 * Resend — transactional e-mail over the REST API.
 *   POST https://api.resend.com/emails   (Authorization: Bearer RESEND_API_KEY)
 *
 * Two connectors share this file:
 *   resend-notify     (system of record)  internal notification with the briefing; reply-to = the lead
 *   resend-autoreply  (best-effort)       short pt-BR confirmation to the lead, only when CONTACT_AUTOREPLY=true.
 *                                         Fixed text only: the address is visitor-chosen and unverified, so the
 *                                         mail never relays anything the visitor typed (name, company, message).
 *
 * Env: RESEND_API_KEY, CONTACT_FROM_EMAIL (verified sender, e.g. "Echo Digital <site@seudominio.com.br>"),
 *      CONTACT_NOTIFY_EMAIL (one or more, comma-separated),
 *      CONTACT_AUTOREPLY ("true"), CONTACT_AUTOREPLY_REPLY_TO (optional; defaults to the first notify address),
 *      CONTACT_REPLY_SLA (optional phrase, e.g. "em até 2 dias úteis" — without it no deadline is promised).
 */

const ENDPOINT = "https://api.resend.com/emails";

const list = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const base = (e: Env) => env(e, "RESEND_API_KEY").length > 0 && env(e, "CONTACT_FROM_EMAIL").length > 0;
const headerSafe = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

export function notifyEmail(l: EnrichedLead, e: Env) {
  const meta = Object.entries(l.meta)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n");
  const text = [
    `Fila sugerida: ${l.queue}`,
    `Tier (pela verba declarada): ${l.tier}`,
    `Recebido em: ${l.receivedAt}`,
    `ID: ${l.id}`,
    `Consentimento: sim — ${l.consentText}`,
    "",
    l.briefing,
    ...(meta ? ["", "Origem:", meta] : []),
    "",
    "Responda a este e-mail para falar direto com a pessoa.",
  ].join("\n");
  return {
    from: env(e, "CONTACT_FROM_EMAIL"),
    to: list(env(e, "CONTACT_NOTIFY_EMAIL")),
    reply_to: l.email,
    subject: headerSafe(`Novo briefing [${l.queue} · ${l.tier}] — ${l.company}`).slice(0, 180),
    text,
    tags: [
      { name: "type", value: "lead_notify" },
      { name: "queue", value: l.queue },
    ],
  };
}

export function autoreplyEmail(l: EnrichedLead, e: Env) {
  const sla = env(e, "CONTACT_REPLY_SLA");
  const replyTo = env(e, "CONTACT_AUTOREPLY_REPLY_TO") || list(env(e, "CONTACT_NOTIFY_EMAIL"))[0] || "";
  const text = [
    "Olá.",
    "",
    "Seu briefing chegou à Echo Digital. Uma pessoa da equipe vai ler o que você escreveu antes de responder" +
      (sla ? ` — o retorno acontece ${sla}.` : "."),
    "",
    replyTo ? "Se quiser corrigir ou acrescentar algo, é só responder a este e-mail." : "Esta é uma mensagem automática.",
    "Se você não enviou este briefing, pode ignorar esta mensagem.",
    "",
    "Echo Digital",
    "Nós fazemos sua marca ecoar.",
  ].join("\n");
  return {
    from: env(e, "CONTACT_FROM_EMAIL"),
    to: [l.email],
    ...(replyTo ? { reply_to: replyTo } : {}),
    subject: "Recebemos seu briefing — Echo Digital",
    text,
    tags: [{ name: "type", value: "lead_autoreply" }],
  };
}

const send = (id: string, payload: unknown, ctx: DeliveryContext, key: string) =>
  postJson(id, ENDPOINT, payload, ctx, { headers: { authorization: `Bearer ${env(ctx.env, "RESEND_API_KEY")}`, "idempotency-key": key } });

export const resendNotify: Connector = {
  id: "resend-notify",
  label: "E-mail interno (Resend)",
  kind: "record",
  isConfigured: (e) => base(e) && list(env(e, "CONTACT_NOTIFY_EMAIL")).length > 0,
  deliver(lead, ctx) {
    return send(this.id, notifyEmail(lead, ctx.env), ctx, `notify-${lead.id}`);
  },
};

export const resendAutoreply: Connector = {
  id: "resend-autoreply",
  label: "Resposta automática ao lead (Resend)",
  kind: "best-effort",
  isConfigured: (e) => base(e) && flag(e, "CONTACT_AUTOREPLY"),
  deliver(lead, ctx) {
    return send(this.id, autoreplyEmail(lead, ctx.env), ctx, `autoreply-${lead.id}`);
  },
};
