"use client";

/**
 * Contact briefing — three progressive steps (Perfil → Objetivo → Contato) in the ruled form grammar.
 *
 * Honesty contract: the success state is shown ONLY when POST /api/contact answers
 * 200 { ok: true, delivered: [..] } with at least one system of record in `delivered`.
 * A bare 200 { ok: true } (the route's silent honeypot answer) is NOT a delivery.
 * Every other outcome (not configured, rate limited, delivery failed, network error) shows the
 * fallback state with the briefing text ready to copy and the official channels.
 * track() never receives form values.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BRAND } from "@/lib/brand";
import { AUDIENCES } from "@/lib/content";
import { BUDGETS, GOALS, briefingText, validate, type Errors, type Lead } from "@/lib/briefing";
import { readIntent, type Intent } from "@/lib/intent";
import { collectLeadMeta } from "@/lib/lead-meta";
import { track } from "@/lib/track";
import { VERTICALS, type VerticalId } from "@/lib/verticals";
import { ArrowLink, Checkbox, CheckRows, Cta, FieldError, FieldGroup, Input, Picto, Select, Textarea, TextLink } from "@/components/ui";
import { cn } from "@/lib/cn";

const EMPTY: Lead = { audience: "", verticals: [], goal: "", budget: "", name: "", company: "", email: "", whatsapp: "", message: "", consent: false, website: "" };
const STEPS = ["Perfil", "Objetivo", "Contato"] as const;
const TITLES = ["Quem está falando?", "O que você quer construir?", "Como falamos com você?"] as const;

type Step = 0 | 1 | 2;
type Status = "idle" | "sending" | "sent" | "fallback";

const HEADING = "voice-display text-pretty outline-offset-[6px]";

export default function ContactForm() {
  const [lead, setLead] = useState<Lead>(EMPTY);
  const [step, setStep] = useState<Step>(0);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failReason, setFailReason] = useState("");
  const [copied, setCopied] = useState(false);
  const started = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const firstView = useRef(true);

  // Apply the audience / vertical chosen elsewhere on the page (session intent + live event).
  useEffect(() => {
    const apply = (i: Intent | undefined) => {
      if (!i) return;
      setLead((l) => ({
        ...l,
        audience: i.audience ?? l.audience,
        verticals: i.vertical && !l.verticals.includes(i.vertical) ? [...l.verticals, i.vertical] : l.verticals,
      }));
    };
    const raf = requestAnimationFrame(() => apply(readIntent()));
    const onIntent = (e: Event) => apply((e as CustomEvent<Intent>).detail);
    window.addEventListener("echo:intent", onIntent);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("echo:intent", onIntent);
    };
  }, []);

  // Move focus to the heading whenever the visible view changes (never on first render, never while sending).
  const view = status === "sent" || status === "fallback" ? status : `step-${step}`;
  useEffect(() => {
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    heading.current?.focus();
  }, [view]);

  const set = <K extends keyof Lead>(k: K, v: Lead[K]) => {
    if (!started.current) {
      started.current = true;
      track("contact_start");
    }
    setLead((l) => ({ ...l, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const focusFirstError = (e: Errors) => {
    const k = Object.keys(e)[0];
    if (k) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-field="${k}"]`)?.focus());
  };

  const next = () => {
    const e = validate(lead, step);
    setErrors(e);
    if (Object.keys(e).length) return focusFirstError(e);
    track("contact_step_complete", { step: step + 1 });
    setStep((s) => (s < 2 ? ((s + 1) as Step) : s));
  };

  const back = () => {
    setErrors({});
    setStep((s) => (s > 0 ? ((s - 1) as Step) : s));
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    if (status === "sending") return;
    if (step < 2) return next();
    const e = validate(lead, "all");
    setErrors(e);
    if (Object.keys(e).length) return focusFirstError(e);
    setStatus("sending");
    setCopied(false);
    try {
      let meta: ReturnType<typeof collectLeadMeta> | undefined;
      try {
        meta = collectLeadMeta();
      } catch {}
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...lead, meta }),
      });
      const data: { ok?: boolean; code?: string; delivered?: unknown } = await res.json().catch(() => ({}));
      if (res.status === 200 && data.ok === true && Array.isArray(data.delivered) && data.delivered.length > 0) {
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
      document.querySelector<HTMLTextAreaElement>("#briefing-out")?.select();
    }
  };

  /* ------------------------------- success -------------------------------- */

  if (status === "sent") {
    return (
      <div role="status" className="border-t-2 pt-[1.4rem]">
        <h3 ref={heading} tabIndex={-1} className={HEADING}>
          <Picto name="check" /> Sinal recebido.
        </h3>
        <p className="voice-ui mt-[1em] max-w-[22em]">
          Obrigado, {lead.name.trim().split(/\s+/)[0]}. Seu briefing chegou ao time da Echo e vamos responder pelo e-mail informado.
        </p>
      </div>
    );
  }

  /* ------------------------------- fallback ------------------------------- */

  if (status === "fallback") {
    const text = briefingText(lead);
    return (
      <div data-testid="contact-fallback" className="border-t-2 pt-[1.4rem]">
        <h3 ref={heading} tabIndex={-1} className={HEADING}>
          Seu briefing está pronto.
        </h3>
        <p role="alert" className="voice-ui mt-[1em] max-w-[24em]">
          {failReason}{" "}
          <strong className="font-normal underline decoration-2 underline-offset-[0.18em]">Sua mensagem ainda não foi enviada.</strong> Copie o briefing abaixo e envie por um dos canais oficiais.
        </p>

        <FieldGroup className="mt-[2.4rem]">
          <Textarea
            label="Briefing"
            id="briefing-out"
            data-testid="briefing-output"
            data-lenis-prevent
            readOnly
            value={text}
            rows={10}
            className="text-body max-h-[22em] overflow-y-auto whitespace-pre-wrap pb-4 pt-2 [field-sizing:fixed]"
          />
        </FieldGroup>

        <div className="mt-[1.6rem] flex flex-wrap items-center gap-x-[1.6em] gap-y-2">
          <Cta onClick={copy} arrow={copied ? "check" : "arrow-down"} shuffle={false}>
            {copied ? "Briefing copiado" : "Copiar briefing"}
          </Cta>
          <p className="text-small text-soft" aria-live="polite">
            {copied ? "Copiado para a área de transferência." : ""}
          </p>
        </div>

        <div className="mt-[2.4rem]">
          <ArrowLink href={`https://ig.me/m/${BRAND.instagram.digital.handle.slice(1)}`} last={!BRAND.email && !BRAND.whatsapp}>
            Enviar pelo Instagram Direct
          </ArrowLink>
          {BRAND.email ? (
            <ArrowLink
              href={`mailto:${BRAND.email}?subject=${encodeURIComponent("Briefing — " + lead.company)}&body=${encodeURIComponent(text)}`}
              last={!BRAND.whatsapp}
            >
              Enviar por e-mail
            </ArrowLink>
          ) : null}
          {BRAND.whatsapp ? (
            <ArrowLink href={`https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(text)}`} last>
              Enviar pelo WhatsApp
            </ArrowLink>
          ) : null}
        </div>

        <BackButton className="mt-[1.6rem]" onClick={() => setStatus("idle")}>
          Voltar e editar
        </BackButton>
      </div>
    );
  }

  /* --------------------------------- form --------------------------------- */

  const sending = status === "sending";
  const aria = (k: keyof Lead) => (errors[k] ? { "aria-invalid": true as const, "aria-describedby": `err-${k}` } : {});
  const err = (k: keyof Lead, className?: string) => (
    <FieldError id={`err-${k}`} className={className}>
      {errors[k]}
    </FieldError>
  );

  return (
    <form data-testid="contact-form" noValidate onSubmit={submit} aria-label="Briefing">
      <ol aria-label="Etapas" className="voice-ui flex flex-wrap gap-x-[0.3em] border-b-2 pb-[0.4em]">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className={cn("whitespace-nowrap", i !== step && "text-soft")}>
            {i === step ? <span aria-hidden="true" className="mr-[0.35em] inline-block size-[0.5em] translate-y-[-0.06em] border-2 border-ink bg-lime" /> : null}
            <span className="tabular-nums">0{i + 1}</span> {s}
            {i < STEPS.length - 1 ? <span aria-hidden="true">,</span> : null}
          </li>
        ))}
      </ol>

      <h3 ref={heading} tabIndex={-1} className={cn(HEADING, "mt-[0.5em]")}>
        {TITLES[step]}
      </h3>

      <div className="mt-[2.4rem] md:mt-[3.2rem]">
        {step === 0 && (
          <fieldset className="m-0 min-w-0 border-0 p-0" aria-describedby={errors.audience ? "err-audience" : undefined}>
            <legend className="sr-only">Perfil</legend>
            <div className="border-b-2">
              {AUDIENCES.map((a, i) => (
                <label
                  key={a.id}
                  className={cn(
                    "voice-ui relative flex min-h-11 cursor-pointer items-baseline justify-between gap-gutter border-t-2 py-[max(0.34em,9px)]",
                    "transition-[padding] duration-500 ease-echo hover:pl-[0.4em] has-[:checked]:pl-[0.4em]",
                    "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-(--focus)",
                  )}
                >
                  <input
                    type="radio"
                    name="audience"
                    value={a.id}
                    checked={lead.audience === a.id}
                    onChange={() => set("audience", a.id)}
                    className="peer sr-only"
                    {...(i === 0 ? { "data-field": "audience" } : {})}
                    {...aria("audience")}
                  />
                  <span className="min-w-0">
                    {a.formLabel}
                    <span className="text-small text-soft mt-1 block">{a.hint}</span>
                  </span>
                  <span aria-hidden="true" className="size-[0.62em] shrink-0 border-2 peer-checked:bg-lime" />
                </label>
              ))}
            </div>
            {err("audience", "pt-3")}
          </fieldset>
        )}

        {step === 1 && (
          <div className="border-b-2">
            <Select className="min-h-11"
              label="Objetivo principal"
              id="f-goal"
              name="goal"
              data-field="goal"
              placeholder="Selecione"
              options={GOALS}
              value={lead.goal}
              onChange={(e) => set("goal", e.target.value)}
              {...aria("goal")}
            />
            {err("goal")}
            <div className="border-t-2 pt-[10px]">
            <CheckRows
              className="[&>div]:border-b-0"
              legend={
                <>
                  Verticais de interesse <span className="text-soft font-normal">(opcional)</span>
                </>
              }
              name="verticals"
              values={lead.verticals}
              onValuesChange={(v) => set("verticals", v as VerticalId[])}
              options={VERTICALS.map((v) => ({ value: v.id, label: v.name }))}
            />
            </div>
            <Select className="min-h-11"
              label="Verba mensal"
              optional
              id="f-budget"
              name="budget"
              data-field="budget"
              placeholder="Prefiro não informar"
              options={BUDGETS}
              value={lead.budget}
              onChange={(e) => set("budget", e.target.value)}
            />
          </div>
        )}

        {step === 2 && (
          <>
            <FieldGroup>
              <Input className="min-h-11" label="Nome" id="f-name" name="name" data-field="name" autoComplete="name" required value={lead.name} onChange={(e) => set("name", e.target.value)} {...aria("name")} />
              {err("name")}
              <Input className="min-h-11"
                label="Empresa ou perfil"
                id="f-company"
                name="company"
                data-field="company"
                autoComplete="organization"
                required
                value={lead.company}
                onChange={(e) => set("company", e.target.value)}
                {...aria("company")}
              />
              {err("company")}
              <Input className="min-h-11"
                label="E-mail"
                id="f-email"
                name="email"
                data-field="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="off"
                spellCheck={false}
                required
                value={lead.email}
                onChange={(e) => set("email", e.target.value)}
                {...aria("email")}
              />
              {err("email")}
              <Input className="min-h-11"
                label="WhatsApp"
                optional
                id="f-wa"
                name="whatsapp"
                data-field="whatsapp"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={lead.whatsapp}
                onChange={(e) => set("whatsapp", e.target.value)}
                {...aria("whatsapp")}
              />
              {err("whatsapp")}
              <Textarea
                label="Mensagem"
                id="f-msg"
                name="message"
                data-field="message"
                rows={4}
                maxLength={2000}
                required
                value={lead.message}
                onChange={(e) => set("message", e.target.value)}
                {...aria("message")}
              />
              {err("message")}
            </FieldGroup>

            {/* Honeypot: off-screen, out of the tab order and hidden from assistive tech. Real people never fill it. */}
            <div aria-hidden="true" className="pointer-events-none absolute -left-[200vw] top-auto size-px overflow-hidden opacity-0">
              <label htmlFor="f-website">Website</label>
              <input id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={lead.website ?? ""} onChange={(e) => setLead((l) => ({ ...l, website: e.target.value }))} />
            </div>

            <Checkbox className="mt-[1.2rem]" id="f-consent" name="consent" data-field="consent" required checked={lead.consent} onChange={(e) => set("consent", e.target.checked)} {...aria("consent")}>
              Concordo que a Echo Digital use estes dados apenas para responder ao meu contato, conforme a{" "}
              <TextLink href="/privacidade" shuffle={false}>
                Política de Privacidade
              </TextLink>
              .
            </Checkbox>
            {err("consent")}
          </>
        )}
      </div>

      <div className="mt-[2rem] flex flex-wrap items-center justify-between gap-x-gutter gap-y-3">
        {step > 0 ? <BackButton onClick={back}>Voltar</BackButton> : <span aria-hidden="true" />}
        {step < 2 ? (
          // Both are submit buttons, so Enter in any field of a step advances it (submit() → next()).
          // Distinct keys make React REPLACE the node between steps: with a shared node, the click
          // that advanced from step 2 landed on a button that had just become the final submit and
          // sent the (empty) step 3 as well.
          <Cta key="next" type="submit" data-testid="contact-next">
            Continuar
          </Cta>
        ) : (
          <Cta key="submit" type="submit" data-testid="contact-submit" shuffle={false} aria-busy={sending} aria-disabled={sending || undefined}>
            {sending ? "Enviando…" : BRAND.primaryCta}
          </Cta>
        )}
      </div>
    </form>
  );
}

/** Secondary text button with a leading arrow ("← Voltar"). The kit's Cta only has a trailing arrow. */
function BackButton({ children, onClick, className }: { children: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("group/back voice-ui inline-flex min-h-11 items-center gap-[0.5em] text-soft transition-colors duration-300 hover:text-ink focus-visible:text-ink", className)}
    >
      <Picto name="arrow-left" className="h-[0.62em] transition-transform duration-500 ease-echo group-hover/back:-translate-x-[0.25em]" />
      <span>{children}</span>
    </button>
  );
}
