/**
 * Echo Digital — brand constants and official institutional statements.
 *
 * The mission, vision and values below are reproduced VERBATIM from the
 * official institutional material. Do not paraphrase them.
 */

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000";

// Canonical, Open Graph, sitemap and robots are all built from SITE_URL: say so once (server/build
// only) instead of shipping localhost URLs silently.
if (typeof window === "undefined" && process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL) {
  const g = globalThis as { __echoSiteUrlWarned?: boolean };
  if (!g.__echoSiteUrlWarned) {
    g.__echoSiteUrlWarned = true;
    console.warn("[echo] NEXT_PUBLIC_SITE_URL is not set: canonical, Open Graph, sitemap.xml and robots.txt will point to http://localhost:3000.");
  }
}

export const BRAND = {
  name: "Echo Digital",
  signature: "Nós fazemos sua marca ecoar.",
  closing: "Don't just make noise. Make echo.",
  tagline: "Um hub para marcas, creators e atletas que querem ser ouvidos mais de uma vez.",
  primaryCta: "Começar um projeto",
  instagram: {
    digital: { handle: "@echodigital.br", url: "https://www.instagram.com/echodigital.br/" },
    sports: { handle: "@echosports.br", url: "https://www.instagram.com/echosports.br/" },
  },
  /**
   * [NEEDS INPUT] Verified public contact channels. Leave empty until the
   * agency confirms them — the UI hides any channel that is not set.
   */
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "",
  whatsapp: process.env.NEXT_PUBLIC_CONTACT_WHATSAPP || "", // digits only, e.g. 5511999999999
} as const;

export const INSTITUTIONAL = {
  mission: "Dar voz a criadores autênticos e criar conexões estratégicas entre pessoas e marcas.",
  vision:
    "Ser referência em comunicação humanizada e estratégica para influenciadores e marcas que querem mais que alcance: querem relevância.",
  values: [
    { name: "Autenticidade", metaphor: "Um sinal que mantém sua identidade original." },
    { name: "Resultado com propósito", metaphor: "Um sinal que chega a um destino que importa." },
    { name: "Respeito à voz de cada criador", metaphor: "Sinais distintos que coexistem sem perder a individualidade." },
    { name: "Representatividade", metaphor: "Uma rede com muitas vozes visíveis." },
  ],
} as const;

export const NAV = [
  { href: "#inicio", label: "Início" },
  { href: "#projetos", label: "Projetos" },
  { href: "#solucoes", label: "Soluções" },
  { href: "#sports", label: "Echo Sports" },
  { href: "#sobre", label: "Sobre" },
  { href: "#contato", label: "Contato" },
] as const;
