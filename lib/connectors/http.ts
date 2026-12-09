import type { DeliveryContext, DeliveryResult, Env } from "./types";

/** Trimmed env value ("" when unset). */
export const env = (e: Env, key: string) => (e[key] ?? "").trim();
export const flag = (e: Env, key: string) => /^(1|true|yes|on)$/i.test(env(e, key));

/** Never leaves half a surrogate pair at the cut. */
export const truncate = (s: string, max: number) => (s.length > max ? `${s.slice(0, Math.max(0, max - 1)).toWellFormed()}…` : s);

/** Parses a JSON object of string values from an env var; anything invalid yields {}. */
export function jsonMap(e: Env, key: string): Record<string, string> {
  const raw = env(e, key);
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Record<string, string> = {};
    for (const [k, val] of Object.entries(v)) if (typeof val === "string") out[k] = val;
    return out;
  } catch {
    return {};
  }
}

function errorCode(err: unknown) {
  const name = err instanceof Error ? err.name : "";
  if (name === "TimeoutError" || name === "AbortError") return "timeout";
  return "network";
}

export interface PostOptions {
  headers?: Record<string, string>;
  /** Extra check on a 2xx response (e.g. vendors that answer 200 with an error body). */
  accept?: (res: Response) => Promise<boolean>;
  /**
   * Redirect handling. Default "manual": a 301/302/303 would turn the POST into a body-less GET and
   * the final 200 would be counted as a delivery that never carried the lead — so a 3xx is a failure
   * (`http_30x`) and the operator must configure the final URL. Only endpoints that answer through a
   * redirect by design (Apps Script) pass "follow".
   */
  redirect?: RequestRedirect;
}

/**
 * POSTs a body and converts every outcome into a DeliveryResult.
 * Never throws and never puts request/response contents in the result.
 */
export async function post(id: string, url: string, body: string, ctx: DeliveryContext, opts: PostOptions = {}): Promise<DeliveryResult> {
  try {
    const res = await ctx.fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", ...opts.headers },
      body,
      redirect: opts.redirect ?? "manual",
      signal: AbortSignal.timeout(ctx.timeoutMs),
    });
    if (!res.ok) return { id, ok: false, status: res.status, error: `http_${res.status}` };
    if (opts.accept && !(await opts.accept(res).catch(() => false))) return { id, ok: false, status: res.status, error: "rejected" };
    return { id, ok: true, status: res.status };
  } catch (err) {
    return { id, ok: false, error: errorCode(err) };
  }
}

export const postJson = (id: string, url: string, payload: unknown, ctx: DeliveryContext, opts: PostOptions = {}) =>
  post(id, url, JSON.stringify(payload), ctx, opts);

export const isHttpsUrl = (v: string) => {
  try {
    return new URL(v).protocol === "https:";
  } catch {
    return false;
  }
};
