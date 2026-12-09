import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { describe, test } from "node:test";

import type { Lead } from "../lib/briefing";
import { BUDGETS } from "../lib/briefing";
import { airtable } from "../lib/connectors/airtable";
import { enrich, normalizeWhatsapp, tierFor, CONSENT_TEXT } from "../lib/connectors/enrich";
import { hubspot } from "../lib/connectors/hubspot";
import { CONNECTORS, dispatch } from "../lib/connectors/index";
import { notion } from "../lib/connectors/notion";
import { rdstation } from "../lib/connectors/rdstation";
import { resendAutoreply, resendNotify } from "../lib/connectors/resend";
import { sheets } from "../lib/connectors/sheets";
import { slack } from "../lib/connectors/slack";
import type { Connector, DeliveryContext, Env } from "../lib/connectors/types";
import { signWebhook, verifyWebhook, webhook } from "../lib/connectors/webhook";
import { sanitizeLeadMeta } from "../lib/lead-meta";

/* ---------- fixtures ---------- */

const LEAD: Lead = {
  audience: "marca",
  verticals: ["influenciadores", "afiliados"],
  goal: "Vender mais",
  budget: "R$ 20 mil a R$ 80 mil",
  name: "  Ana Paula Souza ",
  company: "Loja Exemplo <b>&</b>",
  email: "Ana@Exemplo.com.br",
  whatsapp: "(11) 99999-0000",
  message: "Queremos lançar a coleção de inverno com creators de moda.",
  consent: true,
};
const META = { utm_source: "instagram", utm_medium: "social", utm_campaign: "inverno", referrer: "instagram.com", landing: "/" };
const NOW = new Date("2026-01-15T12:00:00.000Z");
const enriched = (over: Partial<Lead> = {}, meta: unknown = META) =>
  enrich({ ...LEAD, ...over }, { meta, siteUrl: "https://www.example.com/", now: NOW, id: "00000000-0000-4000-8000-000000000001" });

interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  json: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  signal: AbortSignal | null;
  redirect: RequestRedirect | undefined;
}

/** A fetch double that records every call and answers with `respond`. */
function mockFetch(respond: (call: Call) => Response | Promise<Response> = () => new Response("{}", { status: 200 })) {
  const calls: Call[] = [];
  const fn = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const headers: Record<string, string> = {};
    new Headers(init?.headers).forEach((v, k) => (headers[k] = v));
    const body = typeof init?.body === "string" ? init.body : "";
    let json: unknown = null;
    try {
      json = JSON.parse(body);
    } catch {}
    const call: Call = { url: String(input), method: init?.method ?? "GET", headers, body, json, signal: init?.signal ?? null, redirect: init?.redirect };
    calls.push(call);
    return respond(call);
  }) as typeof fetch;
  return { fn, calls };
}

const ctx = (env: Env, fetchFn: typeof fetch, timeoutMs = 2000): DeliveryContext => ({ env, fetch: fetchFn, timeoutMs });

const ENV: Record<string, Env> = {
  webhook: { CONTACT_WEBHOOK_URL: "https://hooks.example.test/in", CONTACT_WEBHOOK_SECRET: "test-secret" },
  hubspot: { HUBSPOT_PORTAL_ID: "1234567", HUBSPOT_FORM_GUID: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" },
  rdstation: { RDSTATION_API_KEY: "rd-test-key", RDSTATION_CONVERSION_ID: "site-teste" },
  "resend-notify": { RESEND_API_KEY: "re_test", CONTACT_FROM_EMAIL: "Echo <site@example.test>", CONTACT_NOTIFY_EMAIL: "a@example.test, b@example.test" },
  "resend-autoreply": { RESEND_API_KEY: "re_test", CONTACT_FROM_EMAIL: "Echo <site@example.test>", CONTACT_NOTIFY_EMAIL: "a@example.test", CONTACT_AUTOREPLY: "true" },
  slack: { SLACK_WEBHOOK_URL: "https://hooks.slack.test/services/T/B/X" },
  sheets: { GOOGLE_SHEETS_WEBAPP_URL: "https://script.google.test/macros/s/ID/exec", GOOGLE_SHEETS_SECRET: "sheet-secret" },
  notion: { NOTION_TOKEN: "ntn_test", NOTION_DATABASE_ID: "0123456789abcdef0123456789abcdef" },
  airtable: { AIRTABLE_TOKEN: "pat_test", AIRTABLE_BASE_ID: "appTEST123", AIRTABLE_TABLE: "Leads do site" },
};

/* ---------- enrichment ---------- */

describe("enrich", () => {
  test("tier follows the declared budget band only", () => {
    assert.equal(tierFor("Acima de R$ 250 mil"), "A");
    assert.equal(tierFor("R$ 80 mil a R$ 250 mil"), "A");
    assert.equal(tierFor("R$ 20 mil a R$ 80 mil"), "B");
    assert.equal(tierFor("Até R$ 20 mil"), "C");
    assert.equal(tierFor("Ainda não sei"), "unknown");
    assert.equal(tierFor(""), "unknown");
    assert.equal(tierFor("qualquer outra coisa"), "unknown");
  });

  test("every budget option of the form has an explicit tier rule", async () => {
    const { TIER_BY_BUDGET } = await import("../lib/connectors/enrich");
    for (const b of BUDGETS) assert.ok(b in TIER_BY_BUDGET, `missing tier rule for "${b}"`);
  });

  test("queue follows the audience", () => {
    assert.equal(enriched({ audience: "marca" }).queue, "marcas");
    assert.equal(enriched({ audience: "creator" }).queue, "creators");
    assert.equal(enriched({ audience: "esporte" }).queue, "sports");
    assert.equal(enriched({ audience: "negocios" }).queue, "negocios");
  });

  test("derives labels, names, briefing, contact normalisation and pageUri", () => {
    const l = enriched();
    assert.equal(l.audienceLabel, "Sou marca");
    assert.equal(l.verticalNames.length, 2);
    assert.equal(l.tier, "B");
    assert.equal(l.name, "Ana Paula Souza");
    assert.equal(l.email, "ana@exemplo.com.br");
    assert.equal(l.whatsappE164, "5511999990000");
    assert.equal(l.receivedAt, "2026-01-15T12:00:00.000Z");
    assert.equal(l.source, "website");
    assert.equal(l.pageUri, "https://www.example.com/");
    assert.equal(l.consentText, CONSENT_TEXT);
    assert.match(l.briefing, /BRIEFING — ECHO DIGITAL/);
    assert.match(l.briefing, /Ana Paula Souza/);
    assert.deepEqual(l.meta, META);
  });

  test("normalizeWhatsapp", () => {
    assert.equal(normalizeWhatsapp(""), "");
    assert.equal(normalizeWhatsapp("11 3333-4444"), "551133334444");
    assert.equal(normalizeWhatsapp("+55 (11) 99999-0000"), "5511999990000");
    assert.equal(normalizeWhatsapp("011 99999-0000"), "5511999990000");
  });

  test("refuses an unvalidated lead", () => {
    assert.throws(() => enrich({ ...LEAD, audience: "" }));
  });

  test("meta is sanitised: unknown keys dropped, strings capped, control chars removed", () => {
    const m = sanitizeLeadMeta({ utm_source: " insta\ngram ", evil: "x", utm_medium: 42, landing: "/" + "a".repeat(500), referrer: "" });
    assert.deepEqual(Object.keys(m).sort(), ["landing", "utm_source"]);
    assert.equal(m.utm_source, "insta gram");
    assert.equal(m.landing!.length, 160);
    assert.deepEqual(sanitizeLeadMeta("nope"), {});
    assert.deepEqual(sanitizeLeadMeta(null), {});
    assert.deepEqual(sanitizeLeadMeta(["utm_source"]), {});
  });
});

/* ---------- each connector's request ---------- */

describe("webhook", () => {
  test("is configured only with an https URL", () => {
    assert.equal(webhook.isConfigured({}), false);
    assert.equal(webhook.isConfigured({ CONTACT_WEBHOOK_URL: "http://insecure.test" }), false);
    assert.equal(webhook.isConfigured({ CONTACT_WEBHOOK_URL: "not a url" }), false);
    assert.equal(webhook.isConfigured(ENV.webhook), true);
  });

  test("posts the full payload and a verifiable HMAC signature", async () => {
    const { fn, calls } = mockFetch();
    const res = await webhook.deliver(enriched(), ctx(ENV.webhook, fn));
    assert.deepEqual(res, { id: "webhook", ok: true, status: 200 });
    const c = calls[0];
    assert.equal(c.url, "https://hooks.example.test/in");
    assert.equal(c.method, "POST");
    assert.equal(c.headers["content-type"], "application/json");
    assert.equal(c.headers["x-echo-event"], "lead.created");
    assert.ok(c.signal instanceof AbortSignal);
    assert.equal(c.json.version, 1);
    assert.equal(c.json.email, "ana@exemplo.com.br");
    assert.deepEqual(c.json.routing, { queue: "marcas", tier: "B" });
    assert.deepEqual(c.json.meta, META);
    assert.equal(c.json.consent, true);
    assert.ok(c.json.briefing.includes("Loja Exemplo"));

    // Independent recomputation, exactly as documented for receivers.
    const ts = c.headers["x-echo-timestamp"];
    const expected = "sha256=" + createHmac("sha256", "test-secret").update(`${ts}.${c.body}`).digest("hex");
    assert.equal(c.headers["x-echo-signature"], expected);
    assert.equal(verifyWebhook("test-secret", ts, c.body, c.headers["x-echo-signature"]), true);
    // Receivers that only get the parsed JSON (n8n, Make) can re-serialise it and still match the raw body.
    assert.equal(JSON.stringify(JSON.parse(c.body)), c.body);
  });

  test("signature verification rejects tampering, wrong secret and replays", () => {
    const body = '{"a":1}';
    const sig = signWebhook("s3cret", "1700000000", body);
    assert.equal(verifyWebhook("s3cret", "1700000000", body, sig, 1700000100), true);
    assert.equal(verifyWebhook("s3cret", "1700000000", '{"a":2}', sig, 1700000100), false);
    assert.equal(verifyWebhook("other", "1700000000", body, sig, 1700000100), false);
    assert.equal(verifyWebhook("s3cret", "1700000001", body, sig, 1700000100), false);
    assert.equal(verifyWebhook("s3cret", "1700000000", body, sig, 1700009999), false);
    assert.equal(verifyWebhook("s3cret", "1700000000", body, "sha256=00", 1700000100), false);
  });

  test("sends no signature headers without a secret", async () => {
    const { fn, calls } = mockFetch();
    await webhook.deliver(enriched(), ctx({ CONTACT_WEBHOOK_URL: ENV.webhook.CONTACT_WEBHOOK_URL }, fn));
    assert.equal(calls[0].headers["x-echo-signature"], undefined);
    assert.equal(calls[0].headers["x-echo-timestamp"], undefined);
  });
});

describe("hubspot", () => {
  test("submits to the Forms API with fields, context and consent", async () => {
    const { fn, calls } = mockFetch();
    const res = await hubspot.deliver(enriched(), ctx(ENV.hubspot, fn));
    assert.equal(res.ok, true);
    const c = calls[0];
    assert.equal(c.url, "https://api.hsforms.com/submissions/v3/integration/submit/1234567/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee");
    assert.equal(c.headers.authorization, undefined);
    const fields = Object.fromEntries(c.json.fields.map((f: { name: string; value: string }) => [f.name, f.value]));
    assert.equal(fields.email, "ana@exemplo.com.br");
    assert.equal(fields.firstname, "Ana");
    assert.equal(fields.lastname, "Paula Souza");
    assert.equal(fields.company, "Loja Exemplo <b>&</b>");
    assert.equal(fields.phone, "+5511999990000");
    assert.ok(fields.message.includes("BRIEFING"));
    assert.ok(c.json.fields.every((f: { objectTypeId: string }) => f.objectTypeId === "0-1"));
    assert.equal(Object.keys(fields).some((k) => k.startsWith("echo_")), false);
    assert.equal(c.json.submittedAt, NOW.getTime());
    assert.equal(c.json.context.pageUri, "https://www.example.com/");
    assert.equal(c.json.legalConsentOptions.consent.consentToProcess, true);
    assert.equal(c.json.legalConsentOptions.consent.text, CONSENT_TEXT);
    assert.equal(c.json.legalConsentOptions.consent.communications, undefined);
  });

  test("custom properties only with a prefix; consent can be skipped", async () => {
    const { fn, calls } = mockFetch();
    await hubspot.deliver(enriched(), ctx({ ...ENV.hubspot, HUBSPOT_FIELD_PREFIX: "echo_", HUBSPOT_SKIP_CONSENT: "true" }, fn));
    const fields = Object.fromEntries(calls[0].json.fields.map((f: { name: string; value: string }) => [f.name, f.value]));
    assert.equal(fields.echo_perfil, "Sou marca");
    assert.equal(fields.echo_tier, "B");
    assert.equal(fields.echo_fila, "marcas");
    assert.equal(fields.echo_utm_source, "instagram");
    assert.equal(calls[0].json.legalConsentOptions, undefined);
  });

  test("needs both ids", () => {
    assert.equal(hubspot.isConfigured({ HUBSPOT_PORTAL_ID: "1234567" }), false);
    assert.equal(hubspot.isConfigured({ HUBSPOT_PORTAL_ID: "abc", HUBSPOT_FORM_GUID: ENV.hubspot.HUBSPOT_FORM_GUID }), false);
    assert.equal(hubspot.isConfigured(ENV.hubspot), true);
  });
});

describe("rdstation", () => {
  test("sends a CONVERSION event with cf_ fields, traffic and legal basis", async () => {
    const { fn, calls } = mockFetch();
    const res = await rdstation.deliver(enriched(), ctx(ENV.rdstation, fn));
    assert.equal(res.ok, true);
    const c = calls[0];
    assert.equal(c.url, "https://api.rd.services/platform/conversions?api_key=rd-test-key");
    assert.equal(c.json.event_type, "CONVERSION");
    assert.equal(c.json.event_family, "CDP");
    const p = c.json.payload;
    assert.equal(p.conversion_identifier, "site-teste");
    assert.equal(p.email, "ana@exemplo.com.br");
    assert.equal(p.name, "Ana Paula Souza");
    assert.equal(p.mobile_phone, "+5511999990000");
    assert.equal(p.cf_perfil, "Sou marca");
    assert.equal(p.cf_objetivo, "Vender mais");
    assert.equal(p.cf_verba, "R$ 20 mil a R$ 80 mil");
    assert.equal(p.cf_tier, "B");
    assert.equal(p.cf_fila, "marcas");
    assert.ok(p.cf_verticais.includes(","));
    assert.equal(p.traffic_source, "instagram");
    assert.equal(p.traffic_campaign, "inverno");
    assert.deepEqual(p.legal_bases, [{ category: "data_processing", type: "consent", status: "granted" }]);
    assert.equal("available_for_mailing" in p, false);
  });

  test("default conversion id and optional custom fields", async () => {
    const { fn, calls } = mockFetch();
    await rdstation.deliver(enriched(), ctx({ RDSTATION_API_KEY: "k", RDSTATION_SKIP_CUSTOM_FIELDS: "true" }, fn));
    const p = calls[0].json.payload;
    assert.equal(p.conversion_identifier, "site-comecar-um-projeto");
    assert.equal(Object.keys(p).some((k) => k.startsWith("cf_")), false);
  });
});

describe("resend", () => {
  test("notification goes to the team with reply-to the lead", async () => {
    const { fn, calls } = mockFetch();
    const res = await resendNotify.deliver(enriched(), ctx(ENV["resend-notify"], fn));
    assert.equal(res.ok, true);
    const c = calls[0];
    assert.equal(c.url, "https://api.resend.com/emails");
    assert.equal(c.headers.authorization, "Bearer re_test");
    assert.equal(c.headers["idempotency-key"], "notify-00000000-0000-4000-8000-000000000001");
    assert.equal(c.json.from, "Echo <site@example.test>");
    assert.deepEqual(c.json.to, ["a@example.test", "b@example.test"]);
    assert.equal(c.json.reply_to, "ana@exemplo.com.br");
    assert.match(c.json.subject, /^Novo briefing \[marcas · B\]/);
    assert.ok(c.json.text.includes("BRIEFING — ECHO DIGITAL"));
    assert.ok(c.json.text.includes("utm_source: instagram"));
    assert.ok(c.json.text.includes(`Consentimento: sim — ${enriched().consentText}`));
    assert.equal(c.json.html, undefined);
  });

  test("autoreply is opt-in, goes to the lead and promises no deadline by default", async () => {
    assert.equal(resendAutoreply.isConfigured(ENV["resend-notify"]), false);
    assert.equal(resendAutoreply.isConfigured(ENV["resend-autoreply"]), true);
    assert.equal(resendAutoreply.kind, "best-effort");
    const { fn, calls } = mockFetch();
    await resendAutoreply.deliver(enriched(), ctx(ENV["resend-autoreply"], fn));
    const c = calls[0];
    assert.deepEqual(c.json.to, ["ana@exemplo.com.br"]);
    assert.equal(c.json.reply_to, "a@example.test");
    assert.ok(c.json.text.startsWith("Olá.\n"));
    assert.doesNotMatch(c.json.text, /horas|dias úteis|em até|24h/i);
  });

  test("autoreply relays nothing the visitor typed (the recipient address is unverified)", async () => {
    const { fn, calls } = mockFetch();
    await resendAutoreply.deliver(enriched({ name: "Zuleica Quartzo", company: "Empresa Xilofone", message: "Texto livre kiwi-jabuticaba do visitante." }), ctx(ENV["resend-autoreply"], fn));
    const sent = JSON.stringify(calls[0].json);
    for (const typed of ["Zuleica", "Quartzo", "Xilofone", "kiwi-jabuticaba", "BRIEFING"]) assert.equal(sent.includes(typed), false, typed);
  });

  test("autoreply mentions a deadline only when CONTACT_REPLY_SLA is set", async () => {
    const { fn, calls } = mockFetch();
    await resendAutoreply.deliver(enriched(), ctx({ ...ENV["resend-autoreply"], CONTACT_REPLY_SLA: "em até 2 dias úteis" }, fn));
    assert.ok(calls[0].json.text.includes("o retorno acontece em até 2 dias úteis."));
  });

  test("notify needs key, sender and recipient", () => {
    assert.equal(resendNotify.isConfigured({ RESEND_API_KEY: "re" }), false);
    assert.equal(resendNotify.isConfigured({ RESEND_API_KEY: "re", CONTACT_FROM_EMAIL: "x@y.test" }), false);
    assert.equal(resendNotify.isConfigured(ENV["resend-notify"]), true);
  });
});

describe("slack", () => {
  test("compact Block Kit message without contact data by default", async () => {
    const { fn, calls } = mockFetch(() => new Response("ok", { status: 200 }));
    const long = "x".repeat(1500);
    const res = await slack.deliver(enriched({ message: long }), ctx(ENV.slack, fn));
    assert.equal(res.ok, true);
    const c = calls[0];
    assert.equal(c.url, ENV.slack.SLACK_WEBHOOK_URL);
    assert.equal(c.json.blocks[0].type, "header");
    assert.ok(c.body.includes("Sou marca"));
    assert.ok(c.body.includes("Vender mais"));
    assert.ok(c.body.includes("· B"));
    assert.equal(c.body.includes("ana@exemplo.com.br"), false);
    assert.equal(c.body.includes("5511999990000"), false);
    assert.equal(c.body.includes("Ana Paula"), false);
    assert.equal(c.body.includes(long), false, "message must be truncated");
    assert.ok(c.body.includes("…"));
    // mrkdwn control characters from user input are escaped
    assert.ok(c.body.includes("Loja Exemplo &lt;b&gt;&amp;&lt;/b&gt;"));
    assert.equal(slack.kind, "best-effort");
  });

  test("contact data only with SLACK_INCLUDE_CONTACT=true", async () => {
    const { fn, calls } = mockFetch();
    await slack.deliver(enriched(), ctx({ ...ENV.slack, SLACK_INCLUDE_CONTACT: "true" }, fn));
    assert.ok(calls[0].body.includes("ana@exemplo.com.br"));
    assert.ok(calls[0].body.includes("+5511999990000"));
    assert.equal(calls[0].json.text.includes("ana@exemplo.com.br"), false);
  });
});

describe("sheets", () => {
  test("posts a flat row with the shared secret and requires {ok:true}", async () => {
    const { fn, calls } = mockFetch(() => new Response('{"ok":true}', { status: 200 }));
    const res = await sheets.deliver(enriched({ company: "=HYPERLINK(1)" }), ctx(ENV.sheets, fn));
    assert.equal(res.ok, true);
    const c = calls[0];
    assert.equal(c.url, ENV.sheets.GOOGLE_SHEETS_WEBAPP_URL);
    assert.equal(c.json.secret, "sheet-secret");
    assert.equal(c.json.row.email, "ana@exemplo.com.br");
    assert.equal(c.json.row.tier, "B");
    assert.equal(c.json.row.queue, "marcas");
    assert.equal(c.json.row.utm_campaign, "inverno");
    assert.equal(c.json.row.company, "'=HYPERLINK(1)", "formula injection is neutralised");
    assert.equal(c.redirect, "follow", "Apps Script answers /exec through a 302");
    assert.ok(Object.values(c.json.row).every((v) => typeof v === "string"));
  });

  test("a 200 without {ok:true} (Apps Script error page) is a failure", async () => {
    const html = mockFetch(() => new Response("<html>erro</html>", { status: 200 }));
    assert.deepEqual(await sheets.deliver(enriched(), ctx(ENV.sheets, html.fn)), { id: "sheets", ok: false, status: 200, error: "rejected" });
    const denied = mockFetch(() => new Response('{"ok":false,"error":"unauthorized"}', { status: 200 }));
    assert.equal((await sheets.deliver(enriched(), ctx(ENV.sheets, denied.fn))).ok, false);
  });

  test("needs URL and secret", () => {
    assert.equal(sheets.isConfigured({ GOOGLE_SHEETS_WEBAPP_URL: ENV.sheets.GOOGLE_SHEETS_WEBAPP_URL }), false);
    assert.equal(sheets.isConfigured(ENV.sheets), true);
  });
});

describe("notion", () => {
  test("creates a page with typed properties and the briefing as body", async () => {
    const { fn, calls } = mockFetch();
    const res = await notion.deliver(enriched(), ctx(ENV.notion, fn));
    assert.equal(res.ok, true);
    const c = calls[0];
    assert.equal(c.url, "https://api.notion.com/v1/pages");
    assert.equal(c.headers.authorization, "Bearer ntn_test");
    assert.equal(c.headers["notion-version"], "2022-06-28");
    assert.deepEqual(c.json.parent, { database_id: ENV.notion.NOTION_DATABASE_ID });
    const p = c.json.properties;
    assert.equal(p["Empresa"].title[0].text.content, "Loja Exemplo <b>&</b>");
    assert.equal(p["E-mail"].email, "ana@exemplo.com.br");
    assert.equal(p["WhatsApp"].phone_number, "+5511999990000");
    assert.equal(p["Perfil"].select.name, "Sou marca");
    assert.equal(p["Tier"].select.name, "B");
    assert.equal(p["Fila"].select.name, "marcas");
    assert.equal(p["Verticais"].multi_select.length, 2);
    assert.ok(p["Verticais"].multi_select.every((o: { name: string }) => !o.name.includes(",")));
    assert.equal(p["Recebido em"].date.start, "2026-01-15T12:00:00.000Z");
    assert.equal(c.json.children[0].type, "paragraph");
    assert.ok(c.json.children[0].paragraph.rich_text[0].text.content.includes("BRIEFING"));
    const lastBlock = c.json.children.at(-1).paragraph.rich_text[0].text.content;
    assert.equal(lastBlock, `Consentimento: sim — ${enriched().consentText} (2026-01-15T12:00:00.000Z)`);
  });

  test("emoji-only long messages never produce an ill-formed chunk", async () => {
    const { fn, calls } = mockFetch();
    await notion.deliver(enriched({ message: "😀".repeat(1000) }), ctx(ENV.notion, fn));
    const texts: string[] = calls[0].json.children.map((b: any) => b.paragraph.rich_text[0].text.content); // eslint-disable-line @typescript-eslint/no-explicit-any
    assert.ok(texts.length >= 3);
    assert.ok(texts.every((t) => t.isWellFormed() && t.length <= 2000));
    assert.ok(texts.join("").includes("😀".repeat(1000)), "nothing is lost at the cuts");
  });

  test("property names can be renamed or skipped; version can be overridden", async () => {
    const { fn, calls } = mockFetch();
    await notion.deliver(enriched(), ctx({ ...ENV.notion, NOTION_VERSION: "2025-09-03", NOTION_PROPERTIES: '{"company":"Conta","id":""}' }, fn));
    const p = calls[0].json.properties;
    assert.ok("Conta" in p && !("Empresa" in p) && !("ID" in p));
    assert.equal(calls[0].headers["notion-version"], "2025-09-03");
  });

  test("long briefings are split into blocks of at most 2000 characters", async () => {
    const { fn, calls } = mockFetch();
    await notion.deliver(enriched({ message: "m".repeat(2000) }), ctx(ENV.notion, fn));
    const blocks = calls[0].json.children;
    assert.ok(blocks.length >= 2);
    assert.ok(blocks.every((b: any) => b.paragraph.rich_text[0].text.content.length <= 2000)); // eslint-disable-line @typescript-eslint/no-explicit-any
  });
});

describe("airtable", () => {
  test("creates one record with typecast", async () => {
    const { fn, calls } = mockFetch();
    const res = await airtable.deliver(enriched(), ctx(ENV.airtable, fn));
    assert.equal(res.ok, true);
    const c = calls[0];
    assert.equal(c.url, "https://api.airtable.com/v0/appTEST123/Leads%20do%20site");
    assert.equal(c.headers.authorization, "Bearer pat_test");
    assert.equal(c.json.typecast, true);
    assert.equal(c.json.records.length, 1);
    const f = c.json.records[0].fields;
    assert.equal(f["E-mail"], "ana@exemplo.com.br");
    assert.equal(f["Empresa"], "Loja Exemplo <b>&</b>");
    assert.equal(f["Tier"], "B");
    assert.equal(f["Fila"], "marcas");
    assert.equal(f["Perfil"], "Sou marca");
    assert.ok(Array.isArray(f["Verticais"]) && f["Verticais"].length === 2);
    assert.equal(f["UTM source"], "instagram");
    assert.equal("UTM term" in f, false, "empty values are omitted");
  });

  test("columns can be renamed or skipped", async () => {
    const { fn, calls } = mockFetch();
    await airtable.deliver(enriched(), ctx({ ...ENV.airtable, AIRTABLE_FIELDS: '{"company":"Conta","message":""}' }, fn));
    const f = calls[0].json.records[0].fields;
    assert.ok("Conta" in f && !("Empresa" in f) && !("Mensagem" in f));
  });

  test("text reaches Airtable as typed; the spreadsheet guard stays in Sheets only", async () => {
    const a = mockFetch();
    await airtable.deliver(enriched({ company: "@perfil", message: "- começa com um traço, e segue normalmente." }), ctx(ENV.airtable, a.fn));
    assert.equal(a.calls[0].json.records[0].fields["Empresa"], "@perfil");
    assert.equal(a.calls[0].json.records[0].fields["Mensagem"], "- começa com um traço, e segue normalmente.");
    const s = mockFetch(() => new Response('{"ok":true}', { status: 200 }));
    await sheets.deliver(enriched({ company: "@perfil" }), ctx(ENV.sheets, s.fn));
    assert.equal(s.calls[0].json.row.company, "'@perfil");
  });
});

/* ---------- failure handling: nobody throws ---------- */

describe("failures", () => {
  for (const c of CONNECTORS) {
    test(`${c.id}: 4xx, 5xx, network errors and timeouts become results`, async () => {
      const env = ENV[c.id];
      assert.ok(env && c.isConfigured(env), "fixture env must configure the connector");
      assert.equal(c.isConfigured({}), false);

      const secret = "SECRET-BODY-ana@exemplo.com.br";
      const r400 = await c.deliver(enriched(), ctx(env, mockFetch(() => new Response(secret, { status: 400 })).fn));
      assert.deepEqual(r400, { id: c.id, ok: false, status: 400, error: "http_400" });
      const r500 = await c.deliver(enriched(), ctx(env, mockFetch(() => new Response(secret, { status: 503 })).fn));
      assert.deepEqual(r500, { id: c.id, ok: false, status: 503, error: "http_503" });

      // A redirect is a failure: following a 301/302/303 would replay the POST as a body-less GET
      // and count its 200 as a delivery. Only Sheets (Apps Script answers through a 302) follows.
      const moved = mockFetch(() => new Response(null, { status: 301, headers: { location: "https://elsewhere.example.test/" } }));
      assert.deepEqual(await c.deliver(enriched(), ctx(env, moved.fn)), { id: c.id, ok: false, status: 301, error: "http_301" });
      assert.equal(moved.calls[0].redirect, c.id === "sheets" ? "follow" : "manual");

      const boom = (async () => {
        throw new TypeError("fetch failed: ana@exemplo.com.br");
      }) as unknown as typeof fetch;
      assert.deepEqual(await c.deliver(enriched(), ctx(env, boom)), { id: c.id, ok: false, error: "network" });

      // A server that never answers: the AbortSignal.timeout passed by the connector must fire.
      // (AbortSignal.timeout uses an unref'd timer, so a ref'd one keeps the test process alive meanwhile.)
      const hang = ((_: unknown, init?: RequestInit) =>
        new Promise((_res, rej) => {
          const keepAlive = setTimeout(() => rej(new Error("signal never fired")), 5000);
          init!.signal!.addEventListener("abort", () => {
            clearTimeout(keepAlive);
            rej(init!.signal!.reason);
          });
        })) as unknown as typeof fetch;
      assert.deepEqual(await c.deliver(enriched(), ctx(env, hang, 30)), { id: c.id, ok: false, error: "timeout" });
    });
  }
});

/* ---------- dispatch policy ---------- */

describe("dispatch", () => {
  const all: Env = Object.assign({}, ...Object.values(ENV));
  const quiet = { log: () => {} };

  test("nothing configured → not_configured and no request", async () => {
    const { fn, calls } = mockFetch();
    const out = await dispatch(enriched(), { env: {}, fetch: fn, ...quiet });
    assert.deepEqual(out, { code: "not_configured", delivered: [], results: [] });
    assert.equal(calls.length, 0);
  });

  test("only best-effort connectors configured → not_configured and no request", async () => {
    const { fn, calls } = mockFetch();
    const out = await dispatch(enriched(), { env: ENV.slack, fetch: fn, ...quiet });
    assert.equal(out.code, "not_configured");
    assert.equal(calls.length, 0);
  });

  test("everything configured and healthy → ok, every connector called once", async () => {
    const { fn, calls } = mockFetch((c) => new Response(c.url.includes("script.google") ? '{"ok":true}' : "{}", { status: 200 }));
    const out = await dispatch(enriched(), { env: all, fetch: fn, ...quiet });
    assert.equal(out.code, "ok");
    assert.deepEqual(out.delivered.sort(), ["airtable", "hubspot", "notion", "rdstation", "resend-notify", "sheets", "webhook"]);
    assert.equal(out.results.length, CONNECTORS.length);
    assert.equal(calls.length, CONNECTORS.length);
  });

  test("one record connector ok while the others fail → ok", async () => {
    const { fn } = mockFetch((c) => new Response("{}", { status: c.url.includes("api.notion.com") ? 200 : 500 }));
    const out = await dispatch(enriched(), { env: all, fetch: fn, ...quiet });
    assert.equal(out.code, "ok");
    assert.deepEqual(out.delivered, ["notion"]);
    assert.equal(out.results.find((r) => r.id === "webhook")?.error, "http_500");
  });

  test("all record connectors fail → delivery_failed, and best-effort ones are not even called", async () => {
    const { fn, calls } = mockFetch((c) => new Response("{}", { status: /slack|resend/.test(c.url) ? 200 : 500 }));
    const env = { ...ENV.webhook, ...ENV.hubspot, ...ENV.slack };
    const out = await dispatch(enriched(), { env, fetch: fn, ...quiet });
    assert.equal(out.code, "delivery_failed");
    assert.deepEqual(out.delivered, []);
    assert.equal(calls.some((c) => c.url.includes("slack")), false);
  });

  test("best-effort success never rescues a failed record delivery", async () => {
    // Resend notify fails (record), autoreply would succeed: still delivery_failed and no autoreply sent.
    let n = 0;
    const { fn, calls } = mockFetch(() => new Response("{}", { status: n++ === 0 ? 500 : 200 }));
    const out = await dispatch(enriched(), { env: ENV["resend-autoreply"], fetch: fn, ...quiet });
    assert.equal(out.code, "delivery_failed");
    assert.equal(calls.length, 1);
  });

  test("best-effort failures are ignored", async () => {
    const { fn } = mockFetch((c) => new Response("{}", { status: c.url.includes("slack") ? 500 : 200 }));
    const out = await dispatch(enriched(), { env: { ...ENV.webhook, ...ENV.slack }, fetch: fn, ...quiet });
    assert.equal(out.code, "ok");
    assert.deepEqual(out.delivered, ["webhook"]);
    assert.equal(out.results.find((r) => r.id === "slack")?.ok, false);
  });

  test("a connector that throws or rejects is contained", async () => {
    const bad: Connector = { id: "bad", label: "bad", kind: "record", isConfigured: () => true, deliver: () => Promise.reject(new Error("x")) };
    const worse: Connector = {
      id: "worse",
      label: "worse",
      kind: "record",
      isConfigured: () => {
        throw new Error("y");
      },
      deliver: async () => ({ id: "worse", ok: true }),
    };
    const good: Connector = { id: "good", label: "good", kind: "record", isConfigured: () => true, deliver: async () => ({ id: "good", ok: true, status: 200 }) };
    const out = await dispatch(enriched(), { env: {}, connectors: [bad, worse, good], ...quiet });
    assert.equal(out.code, "ok");
    assert.deepEqual(out.delivered, ["good"]);
    assert.deepEqual(out.results[0], { id: "bad", ok: false, error: "exception" });
  });

  test("the log line carries ids and statuses only", async () => {
    const lines: string[] = [];
    const { fn } = mockFetch((c) => new Response("{}", { status: c.url.includes("slack") ? 500 : 200 }));
    await dispatch(enriched(), { env: { ...ENV.webhook, ...ENV.slack, SLACK_INCLUDE_CONTACT: "true" }, fetch: fn, log: (l) => lines.push(l) });
    assert.deepEqual(lines, ["[contact] ok webhook=ok slack=http_500"]);
  });
});
