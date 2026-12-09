import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Serif, Inter_Tight } from "next/font/google";
import { BRAND, INSTITUTIONAL, SITE_URL } from "@/lib/brand";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import "./globals.css";

/* Display voice: one weight, roman + italic. Wired to the Tailwind theme in globals.css (--font-display). */
const display = Instrument_Serif({
  variable: "--ff-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});
/* Text/UI voice. */
const sans = Inter_Tight({
  variable: "--ff-sans",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});
/* Console / tiny technical labels only. */
const mono = Geist_Mono({
  variable: "--ff-mono",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
});

const title = "Echo Digital | Agência de Marketing de Influência";
const description =
  "A Echo Digital conecta talentos, marcas e oportunidades com marketing de influência, experiências, mídia, criatividade e negócios.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s | Echo Digital" },
  description,
  applicationName: BRAND.name,
  keywords: [
    "agência de marketing de influência",
    "agência de influenciadores",
    "marketing de influência",
    "gestão de creators",
    "marketing esportivo",
    "TikTok Shop",
    "marketing de afiliados",
    "relações públicas",
    "Brand Experience",
    "Brand to Brand",
    "produção audiovisual",
    "marca própria com creators",
    "social commerce",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "/",
    siteName: BRAND.name,
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#F5F5EA",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: BRAND.name,
      url: SITE_URL,
      slogan: BRAND.signature,
      description,
      sameAs: [BRAND.instagram.digital.url, BRAND.instagram.sports.url],
      knowsAbout: ["Marketing de influência", "Creator economy", "Marketing esportivo", "Social commerce"],
      ...(BRAND.email ? { email: BRAND.email } : {}),
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: BRAND.name,
      inLanguage: "pt-BR",
      publisher: { "@id": `${SITE_URL}/#org` },
      description: INSTITUTIONAL.mission,
    },
  ],
};

/**
 * Runs before paint: flags JS, restores the visitor's effects preference (data-fx-pref = the choice,
 * data-fx = the resolved mode) and notes the first scroll/pointer/key input (data-touched), so the
 * deep-link correction in SmoothScroll never moves a page the visitor has already started to use.
 */
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');var u=function(){d.dataset.touched='1'};['wheel','touchstart','pointerdown','keydown'].forEach(function(t){addEventListener(t,u,{once:true,passive:true})});try{var f=localStorage.getItem('echo-fx');if(f==='full'||f==='lite'||f==='static'){d.dataset.fxPref=f;d.dataset.fx=f;return}}catch(e){}d.dataset.fxPref='auto';d.dataset.fx=matchMedia('(prefers-reduced-motion: reduce)').matches?'static':'auto'})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      className={`${display.variable} ${sans.variable} ${mono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body>
        <a
          href="#conteudo"
          className="on-lime voice-ui fixed left-margin top-2 z-[100] -translate-y-[200%] px-4 py-3 focus-visible:translate-y-0"
        >
          Pular para o conteúdo
        </a>
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
