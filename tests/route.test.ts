import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, test } from "node:test";

import { POST } from "../app/api/contact/route";
import { GET as HEALTH } from "../app/api/contact/health/route";

const VARS = [
  "CONTACT_WEBHOOK_URL", "CONTACT_WEBHOOK_SECRET", "HUBSPOT_PORTAL_ID", "HUBSPOT_FORM_GUID", "RDSTATION_API_KEY", "RESEND_API_KEY",
  "CONTACT_FROM_EMAIL", "CONTACT_NOTIFY_EMAIL", "CONTACT_AUTOREPLY", "SLACK_WEBHOOK_URL", "GOOGLE_SHEETS_WEBAPP_URL", "GOOGLE_SHEETS_SECRET",
  "NOTION_TOKEN", "NOTION_DATABASE_ID", "AIRTABLE_TOKEN", "AIRTABLE_BASE_ID", "AIRTABLE_TABLE", "CONTACT_HEALTH_TOKEN",
];

const VALID = {
  audience: "creator",
  verticals: ["influenciadores", "nao-existe", "influenciadores"],
  goal: "Criar minha própria marca",
  budget: "",
  name: "Bia Lima",
  company: "@bialima",
  email: "bia@example.test",
  whatsapp: "",
  message: "Quero estruturar parcerias de longo prazo.",
  consent: true,
  meta: { utm_source: "tiktok", landing: "/", hacker: "<script>" },
};

let ipSeq = 0;
const post = (body: unknown, ip = `10.0.0.${++ipSeq}`) =>
  POST(new Request("http://localhost/api/contact", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": ip }, body: typeof body === "string" ? body : JSON.stringify(body) }));

describe("POST /api/contact", () => {
  const realFetch = globalThis.fetch;
  const realInfo = console.info;
  let calls: { url: string; json: any }[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  let logs: string[] = [];
  let status = 200;

  beforeEach(() => {
    for (const v of VARS) delete process.env[v];
    calls = [];
    logs = [];
    status = 200;
    globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(url), json: JSON.parse(String(init?.body)) });
      return new Response("{}", { status });
    }) as typeof fetch;
    console.info = (...a: unknown[]) => void logs.push(a.join(" "));
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    console.info = realInfo;
  });

  test("503 not_configured without any connector", async () => {
    const res = await post(VALID);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false, code: "not_configured" });
    assert.equal(calls.length, 0);
  });

  test("200 with delivered ids; payload is sanitised and enriched; logs carry no PII", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    const res = await post(VALID);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, delivered: ["webhook"] });
    assert.equal(calls.length, 1);
    const p = calls[0].json;
    assert.deepEqual(p.verticals, ["influenciadores"]);
    assert.deepEqual(p.meta, { utm_source: "tiktok", landing: "/" });
    assert.deepEqual(p.routing, { queue: "creators", tier: "unknown" });
    assert.equal(p.source, "website");
    assert.deepEqual(logs, ["[contact] ok webhook=ok"]);
    assert.equal(logs.join().includes("bia"), false);
  });

  test("502 delivery_failed when every configured connector fails", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    status = 500;
    const res = await post(VALID);
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { ok: false, code: "delivery_failed" });
  });

  test("422 invalid with field errors, before any delivery", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    const res = await post({ ...VALID, email: "nope", consent: false, audience: "alien" });
    assert.equal(res.status, 422);
    const data = await res.json();
    assert.equal(data.ok, false);
    assert.equal(data.code, "invalid");
    assert.deepEqual(Object.keys(data.errors).sort(), ["audience", "consent", "email"]);
    assert.equal(calls.length, 0);
  });

  test("honeypot answers 200 silently and delivers nothing", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    const res = await post({ ...VALID, website: "http://spam.test" });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(calls.length, 0);
  });

  test("400 bad_request for malformed, non-object or oversized bodies", async () => {
    for (const body of ["{nope", "[]", '"text"', JSON.stringify({ ...VALID, message: "x".repeat(40000) })]) {
      const res = await post(body);
      assert.equal(res.status, 400);
      assert.deepEqual(await res.json(), { ok: false, code: "bad_request" });
    }
  });

  test("the body cap counts bytes, not UTF-16 units", async () => {
    // 29,000 "é" = 29,000 string units but 58,000 bytes: over the 32 KB cap.
    const res = await post(JSON.stringify({ ...VALID, message: "é".repeat(29000) }));
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { ok: false, code: "bad_request" });
  });

  test("400 for a declared content-length over the cap, without reading the body", async () => {
    const body = new ReadableStream<Uint8Array>({ pull: (c) => c.close() });
    const req = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", "content-length": "20000000", "x-forwarded-for": "10.9.0.1" },
      body,
      duplex: "half",
    } as RequestInit);
    assert.equal((await POST(req)).status, 400);
    assert.equal(req.bodyUsed, false);
  });

  test("400 for non-JSON content types and cross-site requests (no preflight-free cross-origin posts)", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    const send = (headers: Record<string, string>) =>
      POST(new Request("http://localhost/api/contact", { method: "POST", headers: { "x-forwarded-for": "10.9.0.2", ...headers }, body: JSON.stringify(VALID) }));
    const refused: Record<string, string>[] = [{ "content-type": "text/plain" }, { "content-type": "application/x-www-form-urlencoded" }, { "content-type": "application/json", "sec-fetch-site": "cross-site" }];
    for (const headers of refused) {
      const res = await send(headers);
      assert.equal(res.status, 400);
      assert.deepEqual(await res.json(), { ok: false, code: "bad_request" });
    }
    assert.equal((await send({ "content-type": "application/json; charset=utf-8", "sec-fetch-site": "same-origin" })).status, 200);
    assert.equal(calls.length, 1);
  });

  test("422 for an address that is a list or a display-name form, and for unlisted goal / budget", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    for (const email of ["a,b<c@d.co>", "a@b.co;c@d.co", '"x"@d.co', "a@b.co ", `${"a".repeat(250)}@d.co`]) {
      const res = await post({ ...VALID, email: email.trim() === email ? email : `x ${email}` });
      assert.equal(res.status, 422, email);
      assert.deepEqual(Object.keys((await res.json()).errors), ["email"]);
    }
    const res = await post({ ...VALID, goal: "=HYPERLINK(1) x", budget: "um milhão" });
    assert.equal(res.status, 422);
    assert.deepEqual(Object.keys((await res.json()).errors).sort(), ["budget", "goal"]);
    assert.equal(calls.length, 0);
  });

  test("a cap that lands inside an emoji never leaves a lone surrogate", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    const res = await post({ ...VALID, message: "a" + "😀".repeat(1200) });
    assert.equal(res.status, 200);
    assert.equal(calls[0].json.message.isWellFormed(), true);
    assert.ok(calls[0].json.message.length <= 2000);
  });

  test("length caps and line-break stripping on single-line fields", async () => {
    process.env.CONTACT_WEBHOOK_URL = "https://hooks.example.test/in";
    const res = await post({ ...VALID, company: "Linha 1\r\nBcc: x@y.test" + "c".repeat(400), name: "Bia\u0000 Lima" });
    assert.equal(res.status, 200);
    const p = calls[0].json;
    assert.ok(p.company.length <= 160 && p.company.length >= 158);
    assert.equal(/[\r\n]/.test(p.company), false);
    assert.equal(p.name, "Bia Lima");
  });

  test("429 rate_limited after 5 requests from the same address", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await post(VALID, "203.0.113.9")).status);
    assert.deepEqual(codes, [503, 503, 503, 503, 503, 429]);
  });

  test("the limiter keys on the nearest hop, so a client-chosen first hop cannot dodge it", async () => {
    const codes: number[] = [];
    for (let i = 0; i < 6; i++) codes.push((await post(VALID, `198.51.100.${i}, 203.0.113.77`)).status);
    assert.deepEqual(codes, [503, 503, 503, 503, 503, 429]);
  });

  test("requests without any address are not throttled through one shared bucket", async () => {
    const bare = () => POST(new Request("http://localhost/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(VALID) }));
    const codes: number[] = [];
    for (let i = 0; i < 7; i++) codes.push((await bare()).status);
    assert.deepEqual(codes, [503, 503, 503, 503, 503, 503, 503]);
  });
});

describe("GET /api/contact/health", () => {
  const get = (auth?: string) => HEALTH(new Request("http://localhost/api/contact/health", { headers: auth ? { authorization: auth } : {} }));

  test("404 unless a token is configured and presented", async () => {
    delete process.env.CONTACT_HEALTH_TOKEN;
    assert.equal((await get()).status, 404);
    assert.equal((await get("Bearer anything")).status, 404);
    process.env.CONTACT_HEALTH_TOKEN = "0123456789abcdef0123";
    assert.equal((await get()).status, 404);
    assert.equal((await get("Bearer wrong-token-0123456789")).status, 404);
    // Same length, one character off: exercises the constant-time comparison itself.
    assert.equal((await get("Bearer 0123456789abcdef0124")).status, 404);
  });

  test("lists configured connector ids only", async () => {
    process.env.CONTACT_HEALTH_TOKEN = "0123456789abcdef0123";
    process.env.SLACK_WEBHOOK_URL = "https://hooks.slack.test/services/T/B/SECRET";
    const res = await get("Bearer 0123456789abcdef0123");
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.deepEqual(JSON.parse(text), { ok: false, connectors: [{ id: "slack", kind: "best-effort" }] });
    assert.equal(text.includes("SECRET"), false);
    assert.equal((await get("bearer 0123456789abcdef0123")).status, 200, "the scheme is case-insensitive");
    delete process.env.CONTACT_HEALTH_TOKEN;
    delete process.env.SLACK_WEBHOOK_URL;
  });
});
