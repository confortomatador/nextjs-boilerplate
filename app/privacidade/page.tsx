import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Como a Echo Digital trata os dados enviados pelo site.",
  alternates: { canonical: "/privacidade" },
};

/**
 * [NEEDS INPUT] Base text prepared for LGPD review. Must be validated by the
 * agency's legal counsel and completed with the controller's legal name,
 * CNPJ, address and DPO contact before publication.
 */
export default function Privacidade() {
  return (
    <main id="conteudo" className="legal sec-ivory">
      <div className="wrap legal-in">
        <Link href="/" className="btn btn-text">← Voltar ao início</Link>
        <h1 className="display">Política de Privacidade</h1>
        <p className="lede">Transparência sobre os dados que você compartilha com a Echo Digital por meio deste site.</p>

        <h2>1. Quais dados coletamos</h2>
        <p>Pelo formulário “Começar um projeto”: nome, empresa ou perfil, e-mail, WhatsApp (opcional), objetivo, verticais de interesse, faixa de investimento (opcional) e a mensagem que você escrever. Não coletamos dados sensíveis.</p>

        <h2>2. Para que usamos</h2>
        <p>Exclusivamente para responder ao seu contato e conversar sobre o projeto proposto. A base legal é o seu consentimento, registrado no envio do formulário.</p>

        <h2>3. Experiências interativas</h2>
        <p>O Echo Signal Lab gera a composição inteiramente no seu navegador. O texto digitado não é enviado nem armazenado. Links compartilhados contêm apenas um código numérico do sinal.</p>

        <h2>4. Preferências e medição</h2>
        <p>O site guarda localmente, no seu navegador, a preferência de efeitos visuais. Nenhuma ferramenta de analytics de terceiros é carregada sem o seu consentimento, e o conteúdo de formulários nunca é enviado a ferramentas de medição.</p>

        <h2>5. Compartilhamento</h2>
        <p>Os dados do formulário são encaminhados apenas ao sistema de atendimento da Echo Digital. Não vendemos dados pessoais.</p>

        <h2>6. Seus direitos</h2>
        <p>Você pode solicitar acesso, correção, portabilidade ou exclusão dos seus dados, e revogar o consentimento a qualquer momento, pelos canais oficiais da Echo Digital{BRAND.email ? <> ou pelo e-mail <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a></> : <> , como o Instagram <a href={BRAND.instagram.digital.url}>{BRAND.instagram.digital.handle}</a></>}.</p>

        <h2>7. Retenção</h2>
        <p>Mantemos os dados apenas pelo tempo necessário para tratar a sua solicitação e cumprir obrigações legais.</p>
      </div>
    </main>
  );
}
