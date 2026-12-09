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
 *   200 { ok: true }                               honeypot (nothing is delivered; the form only
 *                                                  shows success when `delivered` is non-empty)
 *   400 { ok: false, code: "bad_request" }         malformed / oversized body, not JSON, cross-site
 *   422 { ok: false, code: "invalid", errors }
 *   429 { ok: false, code: "rate_limited" }
 *   502 { ok: false, code: "delivery_failed" }     every configured system of record failed
 *   503 { ok: false, code: "not_configured" }      no system of record configured — the UI
 *                                                  offers honest fallbacks, never a fake success
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_KEYS = 5000;
/**
 * Best-effort, per-instance rate limit. It slows casual abuse; it is NOT real abuse protection
 * (each serverless instance has its own map) — that needs a bot challenge or a shared store.
 */
const hits = new Map<string, number[]>();

/**
 * Address the limiter keys on. Platform headers first (Vercel overwrites them with the real client
 * address); otherwise the LAST hop of X-Forwarded-For — the one appended by the nearest proxy, the
 * only one a client cannot choose. null when no address is known: the limiter is then skipped
 * rather than throttling every such visitor through one shared bucket.
 */
function clientAddress(h: Headers): string | null {
  const first = (v: string | null) => v?.split(",")[0]?.trim() || "";
  const direct = first(h.get("x-vercel-forwarded-for")) || first(h.get("x-real-ip"));
  if (direct) return direct;
  const hops = (h.get("x-forwarded-for") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return hops.length ? hops[hops.length - 1] : null;
}

function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.delete(ip); // re-insert: Map order = least recently seen first
  hits.set(ip, list);
  for (const key of hits.keys()) {
    if (hits.size <= MAX_KEYS) break;
    hits.delete(key);
  }
  return list.length > MAX_PER_WINDOW;
}

/** Reads the body as text, refusing (null) as soon as it exceeds MAX_BODY_BYTES — counted in bytes, before buffering it all. */
async function readBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

const bad = () => Response.json({ ok: false, code: "bad_request" }, { status: 400 });

/** Capped string without control characters; a cap that lands inside a surrogate pair is repaired. */
const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max).toWellFormed().replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "") : "");
/** Single-line fields: also drop line breaks (they end up in e-mail subjects and CRM fields). */
const line = (v: unknown, max: number) => str(v, max).replace(/[\r\n\t]+/g, " ");

export async function POST(request: Request) {
  // Only the site's own JSON requests. A cross-site page can only send "simple" content types
  // without a preflight, so requiring application/json keeps other origins from posting leads.
  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? "")) return bad();
  if (request.headers.get("sec-fetch-site") === "cross-site") return bad();

  const ip = clientAddress(request.headers);
  if (ip && limited(ip)) return Response.json({ ok: false, code: "rate_limited" }, { status: 429 });

  let raw: Record<string, unknown>;
  try {
    const text = await readBody(request);
    if (text === null) return bad();
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    raw = parsed as Record<string, unknown>;
  } catch {
    return bad();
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
