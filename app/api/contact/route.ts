import { validate, type Lead } from "@/lib/briefing";
import { SITE_URL } from "@/lib/brand";
import { AUDIENCES } from "@/lib/content";
import { dispatch, enrich } from "@/lib/connectors";
import { sanitizeLeadMeta } from "@/lib/lead-meta";
import { VERTICALS } from "@/lib/verticals";

/**
 * Contact submission endpoint.
 *
 * Validates the lead, then hands it to the form connectors (lib/connectors):
 * webhook, HubSpot, RD Station, Resend, Google Sheets, Notion, Airtable, Slack.
 * Each one is enabled only by its environment variables (.env.example,
 * docs/AUTOMATIONS.md).
 *
 * RESPONSE CONTRACT with the form (do not change the codes):
 *   200 { ok: true, delivered: string[] }          at least one system of record accepted it
 *   200 { ok: true }                               honeypot (nothing is delivered)
 *   400 { ok: false, code: "bad_request" }
 *   422 { ok: false, code: "invalid", errors }
 *   429 { ok: false, code: "rate_limited" }
 *   502 { ok: false, code: "delivery_failed" }     every configured system of record failed
 *   503 { ok: false, code: "not_configured" }      no system of record configured — the UI
 *                                                  offers honest fallbacks, never a fake success
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_BODY_BYTES = 32 * 1024;
const hits = new Map<string, number[]>(); // best-effort, per-instance rate limit

function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > MAX_PER_WINDOW;
}

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "") : "");
/** Single-line fields: also drop line breaks (they end up in e-mail subjects and CRM fields). */
const line = (v: unknown, max: number) => str(v, max).replace(/[\r\n\t]+/g, " ");

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return Response.json({ ok: false, code: "rate_limited" }, { status: 429 });

  let raw: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return Response.json({ ok: false, code: "bad_request" }, { status: 400 });
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    raw = parsed as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, code: "bad_request" }, { status: 400 });
  }

  // Honeypot: bots fill hidden fields. Answer like a success, deliver nothing.
  if (str(raw.website, 200)) return Response.json({ ok: true }, { status: 200 });

  const lead: Lead = {
    audience: AUDIENCES.some((a) => a.id === raw.audience) ? (raw.audience as Lead["audience"]) : "",
    verticals: Array.isArray(raw.verticals) ? ([...new Set(raw.verticals.filter((v) => VERTICALS.some((x) => x.id === v)))] as Lead["verticals"]) : [],
    goal: line(raw.goal, 120),
    budget: line(raw.budget, 80),
    name: line(raw.name, 120),
    company: line(raw.company, 160),
    email: line(raw.email, 200),
    whatsapp: line(raw.whatsapp, 30),
    message: str(raw.message, 2000),
    consent: raw.consent === true,
  };
  const errors = validate(lead, "all");
  if (Object.keys(errors).length) return Response.json({ ok: false, code: "invalid", errors }, { status: 422 });

  const outcome = await dispatch(enrich(lead, { meta: sanitizeLeadMeta(raw.meta), siteUrl: SITE_URL }));
  if (outcome.code === "not_configured") return Response.json({ ok: false, code: "not_configured" }, { status: 503 });
  if (outcome.code === "delivery_failed") return Response.json({ ok: false, code: "delivery_failed" }, { status: 502 });
  return Response.json({ ok: true, delivered: outcome.delivered }, { status: 200 });
}
