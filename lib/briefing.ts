import { AUDIENCES, type AudienceId } from "./content";
import { VERTICALS, type VerticalId } from "./verticals";

export interface Lead {
  audience: AudienceId | "";
  verticals: VerticalId[];
  goal: string;
  budget: string;
  name: string;
  company: string;
  email: string;
  whatsapp: string;
  message: string;
  consent: boolean;
  website?: string; // honeypot
}

export const GOALS = [
  "Lançar um produto ou campanha",
  "Vender mais",
  "Fortalecer a reputação",
  "Criar uma experiência de marca",
  "Construir uma parceria",
  "Criar minha própria marca",
  "Outro objetivo",
] as const;

/** [site] Monthly budget ranges from the existing website. */
export const BUDGETS = ["Ainda não sei", "Até R$ 20 mil", "R$ 20 mil a R$ 80 mil", "R$ 80 mil a R$ 250 mil", "Acima de R$ 250 mil"] as const;

/**
 * One plain address. Besides whitespace and a second "@", it refuses the characters that turn a
 * field into a list or a display-name form (, ; < > ( ) quotes backslash): the value is used
 * verbatim as reply-to and as a recipient by the connectors.
 */
const EMAIL = /^[^\s@,;<>()"'\\]+@[^\s@,;<>()"'\\]+\.[^\s@,;<>()"'\\]{2,}$/;
const validEmail = (v: string) => v.length <= 254 && EMAIL.test(v);

export type Errors = Partial<Record<keyof Lead, string>>;

export function validate(l: Lead, step: 0 | 1 | 2 | "all"): Errors {
  const e: Errors = {};
  const all = step === "all";
  if (all || step === 0) {
    if (!l.audience) e.audience = "Escolha o perfil que mais combina com você.";
  }
  if (all || step === 1) {
    if (!(GOALS as readonly string[]).includes(l.goal)) e.goal = "Escolha o objetivo principal.";
    if (l.budget && !(BUDGETS as readonly string[]).includes(l.budget)) e.budget = "Escolha uma faixa de verba da lista.";
  }
  if (all || step === 2) {
    if (l.name.trim().length < 2) e.name = "Informe seu nome.";
    if (l.company.trim().length < 2) e.company = "Informe a empresa ou o @ do seu perfil.";
    if (!validEmail(l.email.trim())) e.email = "Informe um e-mail válido, como nome@empresa.com.";
    if (l.whatsapp && l.whatsapp.replace(/\D/g, "").length < 10) e.whatsapp = "Informe o WhatsApp com DDD, ou deixe em branco.";
    if (l.message.trim().length < 10) e.message = "Conte em poucas palavras o que você quer construir.";
    if (l.message.length > 2000) e.message = "Use no máximo 2000 caracteres.";
    if (!l.consent) e.consent = "Precisamos do seu consentimento para responder ao contato.";
  }
  return e;
}

export function briefingText(l: Lead) {
  const aud = AUDIENCES.find((a) => a.id === l.audience)?.formLabel ?? "—";
  const vs = l.verticals.map((v) => VERTICALS.find((x) => x.id === v)?.name).filter(Boolean).join(", ") || "A definir";
  return [
    "BRIEFING — ECHO DIGITAL",
    "",
    `Perfil: ${aud}`,
    `Nome: ${l.name}`,
    `Empresa ou perfil: ${l.company}`,
    `E-mail: ${l.email}`,
    l.whatsapp ? `WhatsApp: ${l.whatsapp}` : null,
    `Objetivo principal: ${l.goal || "—"}`,
    `Verticais de interesse: ${vs}`,
    l.budget ? `Verba mensal: ${l.budget}` : null,
    "",
    "Mensagem:",
    l.message,
  ]
    .filter((x) => x !== null)
    .join("\n");
}
