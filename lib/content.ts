/** Editorial content that is not part of the institutional or portfolio data. */

export type AudienceId = "marca" | "creator" | "esporte" | "negocios";

export const AUDIENCES: { id: AudienceId; label: string; formLabel: string; line: string; hint: string }[] = [
  {
    id: "marca",
    label: "Para marcas",
    formLabel: "Marca ou empresa",
    line: "Creators, campanhas, mídia, experiências e parcerias comerciais para a sua marca ser ouvida pelas pessoas certas.",
    hint: "Influenciadores · Mídia · Brand Experience",
  },
  {
    id: "creator",
    label: "Para creators e artistas",
    formLabel: "Creator ou artista",
    line: "Posicionamento, parcerias, monetização e caminhos para transformar sua voz em negócio.",
    hint: "Parcerias · Afiliados · Marca própria",
  },
  {
    id: "esporte",
    label: "Para o esporte",
    formLabel: "Atleta ou organização esportiva",
    line: "Atletas, clubes, ligas e eventos conectados a novas possibilidades de comunicação e negócios.",
    hint: "Echo Sports",
  },
  {
    id: "negocios",
    label: "Para negócios",
    formLabel: "Parceiro de negócios",
    line: "Brand to Brand, marcas lideradas por creators e oportunidades comerciais estratégicas.",
    hint: "Brand to Brand · Marca própria",
  },
];

/**
 * Echo OS workflow — stage names preserved from the existing website.
 * Descriptions are written as an ILLUSTRATIVE process and must be validated.
 * [NEEDS INPUT] confirm stage descriptions and which capabilities are live.
 */
export const ECHO_OS_STAGES = [
  { n: "01", name: "Briefing", line: "Tudo começa pela escuta: objetivo, público, contexto e o que a marca quer dizer." },
  { n: "02", name: "Radar", line: "Mapeamento de vozes, conversas e contextos com afinidade real com a mensagem." },
  { n: "03", name: "Escudo", line: "Alinhamento de marca e cuidado com reputação antes de qualquer sinal ir ao ar." },
  { n: "04", name: "Fluxo", line: "Produção, aprovações e publicação organizadas em um só ritmo." },
  { n: "05", name: "Pulso", line: "Acompanhamento contínuo da campanha enquanto ela acontece." },
  { n: "06", name: "Fechamento", line: "Consolidação do que foi entregue e aprendizados para o próximo eco." },
] as const;

/** Measurement frameworks — illustrative indicators, not results. */
export const MEASUREMENT = [
  {
    id: "awareness",
    name: "Awareness",
    question: "Quantas pessoas a mensagem alcançou — e quais?",
    indicators: ["Alcance", "Impressões", "Visualizações completas", "Perfil da audiência alcançada"],
  },
  {
    id: "consideracao",
    name: "Consideração",
    question: "A mensagem gerou interesse genuíno?",
    indicators: ["Engajamento", "Salvamentos e compartilhamentos", "Comentários qualificados", "Visitas ao perfil da marca"],
  },
  {
    id: "conversao",
    name: "Conversão",
    question: "O interesse virou ação?",
    indicators: ["Cliques", "Uso de cupons e links rastreáveis", "Vendas atribuídas", "Custo por aquisição"],
  },
  {
    id: "reputacao",
    name: "Reputação",
    question: "Como a marca passou a ser percebida?",
    indicators: ["Sentimento das menções", "Volume de conversa espontânea", "Presença na imprensa", "Associação com os temas desejados"],
  },
] as const;

/** Sports calendar — phase names preserved from the existing website. [NEEDS INPUT] confirmed services per phase. */
export const SPORTS_PHASES = [
  { name: "Pré-temporada", line: "Narrativas que preparam a torcida antes do primeiro apito." },
  { name: "Semana de jogo", line: "Expectativa construída dia após dia." },
  { name: "Dia de jogo", line: "O momento em que tudo acontece ao vivo." },
  { name: "Pós-jogo", line: "A conversa que continua depois do resultado." },
  { name: "Fora de temporada", line: "A relação com o público não tira férias." },
] as const;

export const SPORTS_AUDIENCES = ["Atletas", "Clubes e ligas", "Marcas", "Eventos"] as const;

export const FAQ = [
  {
    q: "O que faz a Echo Digital?",
    a: "A Echo Digital é um ecossistema de influência, criatividade e negócios. Conectamos talentos, creators, artistas, marcas, mídia e oportunidades comerciais — de campanhas com influenciadores a experiências de marca, relações públicas, produção audiovisual e criação de marcas próprias.",
  },
  {
    q: "Quais são as sete verticais da agência?",
    a: "Influenciadores e artistas; Afiliados e TikTok Shop; Relações públicas; Brand Experience; Brand to Brand; Marca própria; e Mídia e canais.",
  },
  {
    q: "Como funciona uma campanha de marketing de influência?",
    a: "Começa pelo briefing: entender o objetivo da marca e o público que ela precisa alcançar. A partir daí, identificamos vozes com afinidade real com a mensagem, construímos a estratégia criativa, executamos as ações personalizadas e acompanhamos a campanha com indicadores coerentes com o objetivo definido.",
  },
  {
    q: "A Echo trabalha com creators e artistas?",
    a: "Sim. Nossa missão é dar voz a criadores autênticos e criar conexões estratégicas entre pessoas e marcas — sempre com respeito à voz de cada criador.",
  },
  {
    q: "Como funcionam as parcerias entre marcas?",
    a: "Na vertical Brand to Brand, aproximamos marcas com públicos complementares para criar colaborações e ações de co-marketing que gerem valor para os dois lados.",
  },
  {
    q: "A Echo desenvolve marcas próprias com creators?",
    a: "Sim. A vertical Marca própria trabalha a criação de marcas do zero e de infoprodutos com creators.",
  },
  {
    q: "O que é a Echo Sports?",
    a: "É o capítulo esportivo do ecossistema Echo: conectamos o universo esportivo — atletas, clubes, ligas, marcas e eventos — a novas possibilidades de comunicação, relevância e negócios. Para conhecer o escopo de cada projeto, fale com a gente.",
  },
  {
    q: "Como iniciar um projeto?",
    a: "Clique em “Começar um projeto”, conte quem você é e o que quer construir. Em poucos passos você monta um briefing que pode ser enviado diretamente para o nosso time.",
  },
  {
    q: "Como os resultados são acompanhados?",
    a: "Cada objetivo pede um tipo de leitura. Campanhas de awareness, consideração, conversão e reputação são acompanhadas com indicadores diferentes, definidos junto com a marca no início do projeto.",
  },
] as const;
