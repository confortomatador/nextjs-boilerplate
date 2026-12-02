"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import { AUDIENCES } from "@/lib/content";
import { BUDGETS, GOALS, briefingText, validate, type Errors, type Lead } from "@/lib/briefing";
import { readIntent, type Intent } from "@/lib/intent";
import { track } from "@/lib/track";
import { VERTICALS } from "@/lib/verticals";

const EMPTY: Lead = { audience: "", verticals: [], goal: "", budget: "", name: "", company: "", email: "", whatsapp: "", message: "", consent: false, website: "" };
const STEPS = ["Perfil", "Objetivo", "Contato"] as const;

type Status = "idle" | "sending" | "sent" | "fallback";

export default function ContactForm() {
  const [lead, setLead] = useState<Lead>(EMPTY);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failReason, setFailReason] = useState("");
  const [copied, setCopied] = useState(false);
  const started = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);

  // Apply audience / vertical chosen elsewhere on the page.
  useEffect(() => {
    const apply = (i: Intent) =>
      setLead((l) => ({
        ...l,
        audience: i.audience ?? l.audience,
        verticals: i.vertical && !l.verticals.includes(i.vertical) ? [...l.verticals, i.vertical] : l.verticals,
      }));
    apply(readIntent());
    const h = (e: Event) => apply((e as CustomEvent<Intent>).detail);
    window.addEventListener("echo:intent", h);
    return () => window.removeEventListener("echo:intent", h);
  }, []);

  // Move focus to the step heading on step change (not on first render).
  useEffect(() => {
    if (firstStep.current) { firstStep.current = false; return; }
    heading.current?.focus();
  }, [step, status]);

  const set = <K extends keyof Lead>(k: K, v: Lead[K]) => {
    if (!started.current) { started.current = true; track("contact_start"); }
    setLead((l) => ({ ...l, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const focusFirstError = (e: Errors) => {
    const k = Object.keys(e)[0];
    if (k) requestAnimationFrame(() => (document.querySelector(`[data-field="${k}"]`) as HTMLElement | null)?.focus());
  };

  const next = () => {
    const e = validate(lead, step);
    setErrors(e);
    if (Object.keys(e).length) return focusFirstError(e);
    track("contact_step_complete", { step: step + 1 });
    setStep((s) => (s < 2 ? ((s + 1) as 1 | 2) : s));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (step < 2) return next();
    const e = validate(lead, "all");
    setErrors(e);
    if (Object.keys(e).length) return focusFirstError(e);
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(lead) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus("sent");
        track("contact_submit_success", { audience: lead.audience });
        return;
      }
      setFailReason(
        data.code === "not_configured"
          ? "O envio automático ainda não está ativo neste site."
          : data.code === "rate_limited"
            ? "Recebemos muitas tentativas em pouco tempo."
            : "Não foi possível enviar agora.",
      );
      track("contact_submit_error", { code: String(data.code || res.status) });
    } catch {
      setFailReason("Não foi possível enviar agora — verifique sua conexão.");
      track("contact_submit_error", { code: "network" });
    }
    setStatus("fallback");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(briefingText(lead));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  if (status === "sent") {
    return (
      <div className="form-done" role="status">
        <h3 ref={heading} tabIndex={-1} className="form-title">Sinal recebido.</h3>
        <p>Obrigado, {lead.name.split(" ")[0]}. Seu briefing chegou ao time da Echo e vamos responder pelo e-mail informado.</p>
      </div>
    );
  }

  if (status === "fallback") {
    const text = briefingText(lead);
    return (
      <div className="form-done">
        <h3 ref={heading} tabIndex={-1} className="form-title">Seu briefing está pronto.</h3>
        <p role="alert">
          {failReason} <strong>Sua mensagem ainda não foi enviada.</strong> Copie o briefing abaixo e envie por um dos canais oficiais.
        </p>
        <label htmlFor="briefing-out" className="field-label">Briefing</label>
        <textarea id="briefing-out" className="input briefing" readOnly value={text} rows={10} />
        <div className="form-actions">
          <button type="button" className="btn btn-lime" onClick={copy}>{copied ? "Briefing copiado" : "Copiar briefing"}</button>
          <a className="btn btn-ghost" href={`https://ig.me/m/${BRAND.instagram.digital.handle.slice(1)}`} target="_blank" rel="noopener noreferrer">
            Enviar pelo Instagram Direct <span className="sr-only">(abre em nova aba)</span>
          </a>
          {BRAND.email && (
            <a className="btn btn-ghost" href={`mailto:${BRAND.email}?subject=${encodeURIComponent("Briefing — " + lead.company)}&body=${encodeURIComponent(text)}`}>Enviar por e-mail</a>
          )}
          {BRAND.whatsapp && (
            <a className="btn btn-ghost" href={`https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer">Enviar pelo WhatsApp</a>
          )}
          <button type="button" className="btn btn-text" onClick={() => setStatus("idle")}>Voltar e editar</button>
        </div>
        <p className="fine" aria-live="polite">{copied ? "Copiado para a área de transferência." : ""}</p>
      </div>
    );
  }

  const err = (k: keyof Lead) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `err-${k}` } : {});
  const errMsg = (k: keyof Lead) => (errors[k] ? <p id={`err-${k}`} className="field-error">{errors[k]}</p> : null);

  return (
    <form className="form" onSubmit={submit} noValidate>
      <ol className="steps" aria-label="Etapas">
        {STEPS.map((s, i) => (
          <li key={s} className={i === step ? "now" : i < step ? "done" : ""} aria-current={i === step ? "step" : undefined}>
            <span className="px">0{i + 1}</span> {s}
          </li>
        ))}
      </ol>

      <h3 ref={heading} tabIndex={-1} className="form-title">
        {step === 0 ? "Quem está falando?" : step === 1 ? "O que você quer construir?" : "Como falamos com você?"}
      </h3>

      {step === 0 && (
        <fieldset className="choice-grid">
          <legend className="sr-only">Perfil</legend>
          {AUDIENCES.map((a, i) => (
            <label key={a.id} className={`choice ${lead.audience === a.id ? "on" : ""}`}>
              <input
                type="radio"
                name="audience"
                value={a.id}
                checked={lead.audience === a.id}
                onChange={() => set("audience", a.id)}
                {...(i === 0 ? { "data-field": "audience" } : {})}
                {...err("audience")}
              />
              <span className="choice-t">{a.formLabel}</span>
              <span className="choice-d">{a.hint}</span>
            </label>
          ))}
          {errMsg("audience")}
        </fieldset>
      )}

      {step === 1 && (
        <>
          <div className="field">
            <label htmlFor="f-goal" className="field-label">Objetivo principal</label>
            <select id="f-goal" data-field="goal" className="input" value={lead.goal} onChange={(e) => set("goal", e.target.value)} {...err("goal")}>
              <option value="">Selecione</option>
              {GOALS.map((g) => <option key={g}>{g}</option>)}
            </select>
            {errMsg("goal")}
          </div>
          <fieldset className="field">
            <legend className="field-label">Verticais de interesse <span className="opt">(opcional)</span></legend>
            <div className="chips">
              {VERTICALS.map((v) => {
                const on = lead.verticals.includes(v.id);
                return (
                  <label key={v.id} className={`chip ${on ? "on" : ""}`}>
                    <input type="checkbox" checked={on} onChange={() => set("verticals", on ? lead.verticals.filter((x) => x !== v.id) : [...lead.verticals, v.id])} />
                    {v.name}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="field">
            <label htmlFor="f-budget" className="field-label">Faixa de investimento <span className="opt">(opcional)</span></label>
            <select id="f-budget" className="input" value={lead.budget} onChange={(e) => set("budget", e.target.value)}>
              <option value="">Prefiro não informar</option>
              {BUDGETS.map((b) => <option key={b}>{b}</option>)}
            </select>
          </div>
        </>
      )}

      {step === 2 && (
        <div className="field-grid">
          <div className="field">
            <label htmlFor="f-name" className="field-label">Nome</label>
            <input id="f-name" data-field="name" className="input" autoComplete="name" value={lead.name} onChange={(e) => set("name", e.target.value)} {...err("name")} />
            {errMsg("name")}
          </div>
          <div className="field">
            <label htmlFor="f-company" className="field-label">Empresa ou perfil</label>
            <input id="f-company" data-field="company" className="input" autoComplete="organization" value={lead.company} onChange={(e) => set("company", e.target.value)} {...err("company")} />
            {errMsg("company")}
          </div>
          <div className="field">
            <label htmlFor="f-email" className="field-label">E-mail</label>
            <input id="f-email" data-field="email" type="email" inputMode="email" className="input" autoComplete="email" value={lead.email} onChange={(e) => set("email", e.target.value)} {...err("email")} />
            {errMsg("email")}
          </div>
          <div className="field">
            <label htmlFor="f-wa" className="field-label">WhatsApp <span className="opt">(opcional)</span></label>
            <input id="f-wa" data-field="whatsapp" type="tel" inputMode="tel" className="input" autoComplete="tel" value={lead.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} {...err("whatsapp")} />
            {errMsg("whatsapp")}
          </div>
          <div className="field field-wide">
            <label htmlFor="f-msg" className="field-label">Mensagem</label>
            <textarea id="f-msg" data-field="message" className="input" rows={5} maxLength={2000} value={lead.message} onChange={(e) => set("message", e.target.value)} {...err("message")} />
            {errMsg("message")}
          </div>
          <div className="hp" aria-hidden="true">
            <label htmlFor="f-website">Website</label>
            <input id="f-website" tabIndex={-1} autoComplete="off" value={lead.website} onChange={(e) => setLead((l) => ({ ...l, website: e.target.value }))} />
          </div>
          <div className="field field-wide">
            <label className="check">
              <input type="checkbox" data-field="consent" checked={lead.consent} onChange={(e) => set("consent", e.target.checked)} {...err("consent")} />
              <span>
                Concordo que a Echo Digital use estes dados apenas para responder ao meu contato, conforme a <Link href="/privacidade">Política de Privacidade</Link>.
              </span>
            </label>
            {errMsg("consent")}
          </div>
        </div>
      )}

      <div className="form-actions">
        {step > 0 && (
          <button type="button" className="btn btn-text" onClick={() => setStep((s) => (s - 1) as 0 | 1)}>
            ← Voltar
          </button>
        )}
        {step < 2 ? (
          <button type="button" className="btn btn-lime" onClick={next}>
            Continuar <span aria-hidden="true">→</span>
          </button>
        ) : (
          <button type="submit" className="btn btn-primary" disabled={status === "sending"} aria-busy={status === "sending"}>
            {status === "sending" ? "Enviando…" : "Começar um projeto"}
          </button>
        )}
      </div>
    </form>
  );
}
