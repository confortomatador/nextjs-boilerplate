import { briefingText, validate, type Lead } from "@/lib/briefing";
import { AUDIENCES } from "@/lib/content";
import { VERTICALS } from "@/lib/verticals";

/**
 * Contact submission endpoint.
 *
 * Delivery is configured with the CONTACT_WEBHOOK_URL environment variable
 * (e.g. a CRM, Zapier/Make hook or an internal mail service). Without it the
 * endpoint answers 503 `not_configured` and the UI offers honest fallbacks —
 * it never pretends a message was sent.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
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

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return Response.json({ ok: false, code: "rate_limited" }, { status: 429 });

  let raw: Record<string, unknown>;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ ok: false, code: "bad_request" }, { status: 400 });
  }

  // Honeypot: bots fill hidden fields. Answer like a success, deliver nothing.
  if (str(raw.website, 200)) return Response.json({ ok: true }, { status: 200 });

  const lead: Lead = {
    audience: AUDIENCES.some((a) => a.id === raw.audience) ? (raw.audience as Lead["audience"]) : "",
    verticals: Array.isArray(raw.verticals) ? (raw.verticals.filter((v) => VERTICALS.some((x) => x.id === v)) as Lead["verticals"]) : [],
    goal: str(raw.goal, 120),
    budget: str(raw.budget, 80),
    name: str(raw.name, 120),
    company: str(raw.company, 160),
    email: str(raw.email, 200),
    whatsapp: str(raw.whatsapp, 30),
    message: str(raw.message, 2000),
    consent: raw.consent === true,
  };
  const errors = validate(lead, "all");
  if (Object.keys(errors).length) return Response.json({ ok: false, code: "invalid", errors }, { status: 422 });

  const hook = process.env.CONTACT_WEBHOOK_URL;
  if (!hook) return Response.json({ ok: false, code: "not_configured" }, { status: 503 });

  try {
    const res = await fetch(hook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...lead, briefing: briefingText(lead), receivedAt: new Date().toISOString(), source: "website" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return Response.json({ ok: false, code: "delivery_failed" }, { status: 502 });
  } catch {
    return Response.json({ ok: false, code: "delivery_failed" }, { status: 502 });
  }
  return Response.json({ ok: true }, { status: 200 });
}
