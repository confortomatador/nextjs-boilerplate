import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono, Pixelify_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { BRAND, INSTITUTIONAL, SITE_URL } from "@/lib/brand";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
  axes: ["wdth"],
});
const body = Geist({ variable: "--font-body", subsets: ["latin"], display: "swap" });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"], display: "swap", preload: false });
const pixel = Pixelify_Sans({ variable: "--font-pixel", subsets: ["latin"], display: "swap", preload: false });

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
  alternates: { canonical: "/" },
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
  themeColor: "#0A0A0A",
  colorScheme: "dark light",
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

/** Runs before paint: restores the visitor's effects preference and flags JS. */
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{var f=localStorage.getItem('echo-fx');if(f==='full'||f==='lite'||f==='static'){d.dataset.fx=f;return}}catch(e){}d.dataset.fx=matchMedia('(prefers-reduced-motion: reduce)').matches?'static':'auto'})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      className={`${display.variable} ${body.variable} ${mono.variable} ${pixel.variable}`}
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
        <a className="skip" href="#conteudo">
          Pular para o conteúdo
        </a>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
