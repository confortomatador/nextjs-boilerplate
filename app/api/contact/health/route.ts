import { timingSafeEqual } from "node:crypto";
import { configuredConnectors } from "@/lib/connectors";

/**
 * Operational check: which connectors are configured (ids only — no values, no secrets).
 * Disabled (404) unless CONTACT_HEALTH_TOKEN is set; call it with
 *   curl -H "authorization: Bearer $CONTACT_HEALTH_TOKEN" https://<site>/api/contact/health
 * It does not call any vendor.
 */
export async function GET(request: Request) {
  const token = (process.env.CONTACT_HEALTH_TOKEN ?? "").trim();
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(token);
  const b = Buffer.from(given);
  if (token.length < 16 || a.length !== b.length || !timingSafeEqual(a, b)) return new Response("Not found", { status: 404 });

  const connectors = configuredConnectors();
  return Response.json(
    { ok: connectors.some((c) => c.kind === "record"), connectors },
    { status: 200, headers: { "cache-control": "no-store" } },
  );
}
