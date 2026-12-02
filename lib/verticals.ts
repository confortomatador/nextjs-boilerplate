/**
 * The seven official strategic verticals. Names and one-line positioning are
 * reproduced from the institutional material. `focus` lists the themes the
 * brief asks each vertical to communicate — they describe intent, not
 * guaranteed outcomes.
 */

export type VerticalId =
  | "influenciadores"
  | "afiliados"
  | "rp"
  | "experience"
  | "b2b"
  | "marca-propria"
  | "midia";

export type Motif = "humans" | "branches" | "waves" | "converge" | "bridge" | "emerge" | "beams";

export interface Vertical {
  id: VerticalId;
  number: string;
  name: string;
  line: string;
  /** What business question this vertical answers. */
  problem: string;
  focus: string[];
  /** Small honest caveat shown when the vertical names a commercial objective. */
  note?: string;
  motif: Motif;
  /** Deliverables preserved from the existing website's fronts ([site]). */
  deliverables: string[];
  /** Case ids explicitly approved as related to this vertical. Empty until validated. */
  relatedCases: string[];
}

export const VERTICALS: Vertical[] = [
  {
    id: "influenciadores",
    number: "01",
    name: "Influenciadores e artistas",
    line: "Campanhas com creators e celebridades para ampliar sua mensagem.",
    problem: "Para marcas que precisam ser ditas por vozes em que o público já confia.",
    focus: ["Conexões autênticas entre creators e marcas", "Casting estratégico", "Campanhas personalizadas", "Audiências relevantes", "Alinhamento criativo"],
    motif: "humans",
    deliverables: ["Mapeamento de creators", "Negociação e contratos", "Gestão de campanha", "Nano a celebridades"],
    relatedCases: [],
  },
  {
    id: "afiliados",
    number: "02",
    name: "Afiliados e TikTok Shop",
    line: "Rede de afiliados para vender mais e baixar o CAC.",
    problem: "Para marcas que querem transformar descoberta de produto em venda, com creators no centro.",
    focus: ["Commerce liderado por creators", "Redes de afiliados", "Descoberta de produtos", "Social commerce", "Estratégias orientadas a performance"],
    note: "Aumento de vendas e redução de CAC são objetivos de cada estratégia — não resultados garantidos.",
    motif: "branches",
    deliverables: ["Programa de afiliados", "Operação de TikTok Shop", "Live commerce", "Comissões e repasses"],
    relatedCases: [],
  },
  {
    id: "rp",
    number: "03",
    name: "Relações públicas",
    line: "Assessoria de imprensa para fortalecer a reputação da marca.",
    problem: "Para marcas e talentos que precisam de visibilidade com contexto e reputação.",
    focus: ["Visibilidade estratégica", "Relacionamento com a imprensa", "Reputação", "Posicionamento público", "Comunicação relevante"],
    motif: "waves",
    deliverables: ["Assessoria de imprensa", "Seeding de produto", "Monitoramento de menções", "Gestão de crise"],
    relatedCases: [],
  },
  {
    id: "experience",
    number: "04",
    name: "Brand Experience",
    line: "Experiências memoráveis que aproximam marcas e pessoas.",
    problem: "Para marcas que querem ser vividas, não apenas vistas.",
    focus: ["Ativações de marca", "Experiências e eventos", "Interação humana", "Conexões no mundo real", "Storytelling criativo"],
    motif: "converge",
    deliverables: ["Eventos proprietários", "Press trips", "Cobertura por creators"],
    relatedCases: [],
  },
  {
    id: "b2b",
    number: "05",
    name: "Brand to Brand",
    line: "Parcerias entre marcas que geram valor mútuo e viralização.",
    problem: "Para marcas que podem crescer juntas ao somar públicos complementares.",
    focus: ["Colaborações estratégicas", "Públicos complementares", "Co-marketing", "Oportunidades comerciais compartilhadas", "Parcerias entre marcas"],
    note: "Viralização é uma ambição criativa, nunca uma garantia.",
    motif: "bridge",
    deliverables: ["Collabs entre marcas"],
    relatedCases: [],
  },
  {
    id: "marca-propria",
    number: "06",
    name: "Marca própria",
    line: "Criação de marcas do zero e infoprodutos com creators.",
    problem: "Para creators que querem transformar influência em um negócio próprio.",
    focus: ["Empreendedorismo de creators", "Desenvolvimento de marca", "Negócios liderados por creators", "Produtos próprios", "Desenvolvimento de infoprodutos"],
    motif: "emerge",
    deliverables: ["Posicionamento", "Produtos próprios"],
    relatedCases: [],
  },
  {
    id: "midia",
    number: "07",
    name: "Mídia e canais",
    line: "Planejamento e compra de mídia em canais estratégicos e não convencionais.",
    problem: "Para mensagens que precisam chegar mais longe pelos caminhos certos.",
    focus: ["Distribuição estratégica", "Planejamento de mídia", "Canais relevantes", "Amplificação de mensagens", "Conectividade com audiências"],
    motif: "beams",
    deliverables: ["Whitelisting de creators", "Testes criativos", "Otimização por CPA e ROAS", "Remarketing"],
    relatedCases: [],
  },
];

export const CAPABILITIES = [
  {
    title: "Conexões estratégicas",
    kicker: "Conectamos",
    line: "Conexão entre influenciadores e marcas, pessoas e negócios. Parcerias reais.",
  },
  {
    title: "Campanhas criativas",
    kicker: "Criamos",
    line: "Campanhas criativas e estratégicas. Planejamento e execução de ações personalizadas.",
  },
  {
    title: "Produção audiovisual",
    kicker: "Captamos",
    line: "Criamos, captamos e conectamos. Conteúdo com cara de feed: squads de UGC, roteiros e ganchos, edição vertical e variações para teste.",
  },
] as const;
