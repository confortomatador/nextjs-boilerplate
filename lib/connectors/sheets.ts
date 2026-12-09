import { flatRow } from "./enrich";
import { env, isHttpsUrl, postJson } from "./http";
import type { Connector } from "./types";

/**
 * Google Sheets — through an Apps Script Web App (automations/google-sheets-apps-script.gs).
 *
 * Env: GOOGLE_SHEETS_WEBAPP_URL (the /exec URL), GOOGLE_SHEETS_SECRET (same value as in the script).
 *
 * Apps Script cannot read request headers, so the shared secret travels in the JSON body.
 * Apps Script also answers HTTP 200 even when the script fails, so success is only
 * accepted when the body is JSON with { "ok": true }.
 */

/** Spreadsheet-safe text: a leading = + - @ would be evaluated as a formula. */
export const cell = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export const sheets: Connector = {
  id: "sheets",
  label: "Google Sheets (Apps Script)",
  kind: "record",
  isConfigured: (e) => isHttpsUrl(env(e, "GOOGLE_SHEETS_WEBAPP_URL")) && env(e, "GOOGLE_SHEETS_SECRET").length > 0,
  deliver(lead, ctx) {
    const row = Object.fromEntries(Object.entries(flatRow(lead)).map(([k, v]) => [k, cell(v)]));
    return postJson(this.id, env(ctx.env, "GOOGLE_SHEETS_WEBAPP_URL"), { secret: env(ctx.env, "GOOGLE_SHEETS_SECRET"), row }, ctx, {
      // Apps Script /exec answers through a 302 to googleusercontent; the { ok: true } body check below guards it.
      redirect: "follow",
      accept: async (res) => {
        const data: unknown = await res.json();
        return Boolean(data && typeof data === "object" && (data as { ok?: unknown }).ok === true);
      },
    });
  },
};
