/**
 * Editorial content that is not part of the institutional or portfolio data.
 *
 * Source legend used in comments:
 *   [site]  preserved from the existing Echo Digital website (Echo_Digital.html)
 *   [ig]    published on the official Instagram @echodigital.br
 *   [new]   written for this version — validate with the agency
 */

export type AudienceId = "marca" | "creator" | "esporte" | "negocios";

export const AUDIENCES: { id: AudienceId; label: string; formLabel: string; line: string; hint: string }[] = [
  {
    id: "marca",
    label: "Para marcas",
    formLabel: "Sou marca",
    line: "Creators, campanhas, mídia, experiências e parcerias comerciais para a sua marca ser ouvida pelas pessoas certas.",
    hint: "Influenciadores · Mídia · Brand Experience",
  },
  {
    id: "creator",
    label: "Para creators e artistas",
    formLabel: "Sou creator",
    line: "Posicionamento, parcerias, monetização e caminhos para transformar sua voz em negócio.",
    hint: "Parcerias · Afiliados · Marca própria",
  },
  {
    id: "esporte",
    label: "Para o esporte",
    formLabel: "Atleta ou clube",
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

/** [site] Hero ticker — fronts and platforms. */
export const TICKER_FRONTS = ["Influência", "UGC", "Afiliados", "TikTok Shop", "Creator Ads", "Automação", "Brand Experience", "Esporte"] as const;
export const TICKER_PLATFORMS = ["Instagram", "TikTok", "YouTube", "Twitch", "Kwai", "WhatsApp", "Podcasts", "Lives"] as const;

/** [ig] Market events featured on @echodigital.br. Presence only — not clients or projects. */
export const EVENTS = [
  { name: "SBC Summit Rio", note: "Rio de Janeiro" },
  { name: "BiS SiGMA South America", note: "São Paulo · 06 a 09 de abril" },
  { name: "ICE Barcelona", note: "Barcelona" },
  { name: "Influent Summit 2025", note: "Brasil" },
  { name: "São Paulo Innovation Week", note: "São Paulo" },
] as const;

/** [ig] Leadership named on the official profile (repost of an Ego Brazil news piece). */
export const TEAM = [{ name: "Pablo Belo", role: "CEO e fundador" }] as const;

/** [site] Echo OS — stage demo. All numbers are SAMPLE DATA, shown as such. */
export const ECHO_OS_STAGES = [
  {
    n: "01",
    name: "Briefing",
    title: "O briefing vira escopo",
    line: "A marca responde um formulário. O sistema devolve escopo, cronograma e verba por creator, prontos para aprovar.",
    log: ["briefing recebido · categoria: skincare · objetivo: vendas", "escopo sugerido: 12 creators · 4 semanas · 3 formatos", "cronograma e verba por creator gerados", "aguardando aprovação de 1 pessoa"],
  },
  {
    n: "02",
    name: "Radar",
    title: "Radar encontra quem fala com o seu público",
    line: "A descoberta cruza audiência, nicho e histórico de conteúdo. A lista curta segue para a curadoria humana, que decide.",
    log: ["base cruzada por audiência, nicho e histórico de conteúdo", "214 perfis aderentes · 31 pré-selecionados", "sobreposição de audiência entre perfis calculada", "lista curta enviada para a curadoria"],
  },
  {
    n: "03",
    name: "Escudo",
    title: "Escudo checa o histórico antes do contrato",
    line: "Varredura do conteúdo público de cada creator para apontar riscos de marca. Cada alerta vem com o motivo.",
    log: ["varredura do histórico público: vídeo, imagem, áudio e texto", "31 perfis analisados · 2 sinalizados para revisão", "motivo registrado em cada sinalização", "decisão final com o time de curadoria"],
  },
  {
    n: "04",
    name: "Fluxo",
    title: "Fluxo junta contrato, roteiro e aprovação",
    line: "Tudo passa por uma fila só. Quem precisa aprovar recebe lembrete, e o calendário se ajusta a cada etapa concluída.",
    log: ["contratos emitidos com escopo, prazos e direitos de uso", "7 roteiros na fila de aprovação · lembrete em 24 h", "vídeo 07 aprovado com 1 ajuste", "calendário de publicação atualizado"],
  },
  {
    n: "05",
    name: "Pulso",
    title: "Pulso acompanha cada publicação",
    line: "O post é capturado na hora em que vai ao ar. As métricas alimentam o painel sem ninguém pedir print de tela.",
    log: ["publicação detectada · métricas coletadas na fonte", "alcance, retenção e cliques por creator no painel", "cupom ECHO10 · vendas atribuídas em tempo real", "creator 04 acima da média · sugerir impulsionamento"],
  },
  {
    n: "06",
    name: "Fechamento",
    title: "Fechamento sem correria",
    line: "Relatório, conferência de notas e repasses saem no fim da campanha. Os aprendizados ficam salvos para a próxima.",
    log: ["relatório final com comparativo por creator", "notas fiscais conferidas · repasses agendados", "aprendizados salvos para a próxima campanha", "campanha encerrada"],
  },
] as const;

/** [site] Automation offered for the brand's own operation. */
export const AUTOMATIONS = [
  { name: "Agentes de atendimento", line: "IA respondendo WhatsApp e DMs no tom da marca, com passagem para uma pessoa quando o assunto pede." },
  { name: "CRM e nutrição", line: "Leads de campanha entram direto em fluxos de e-mail e WhatsApp, sem exportar planilha." },
  { name: "Social listening", line: "Monitoramento de menções com alerta de crise antes que o assunto vire pauta." },
  { name: "Painéis em tempo real", line: "Um link com os números da campanha, atualizado sozinho a cada publicação." },
  { name: "Operação de afiliados", line: "Cupons, links, comissões e repasses calculados automaticamente para cada creator." },
  { name: "Presença em IA", line: "Como ChatGPT, Gemini e outros assistentes descrevem e recomendam a sua marca, medido e melhorado." },
] as const;

/** [site] Measurement — every report answers a business question. */
export const MEASUREMENT = [
  { id: "awareness", name: "Awareness", question: "Quanta gente nova viu?", indicators: ["Alcance único", "Frequência", "CPM", "Retenção de vídeo"] },
  { id: "consideracao", name: "Consideração", question: "Quem prestou atenção?", indicators: ["Engajamento qualificado", "CPE", "Salvamentos e compartilhamentos", "Buscas pela marca"] },
  { id: "conversao", name: "Conversão", question: "Quanto vendeu?", indicators: ["Vendas por cupom e link", "CAC", "ROAS", "Ticket médio"] },
  { id: "reputacao", name: "Reputação", question: "O que estão dizendo?", indicators: ["Sentimento", "Share of voice", "Menções em assistentes de IA", "Alertas de risco"] },
] as const;

/** [site] Sports calendar. */
export const SPORTS_PHASES = [
  { tag: "D-30", name: "Pré-temporada", line: "Posicionamento do atleta, calendário de patrocinadores e um banco de conteúdo gravado antes de a bola rolar." },
  { tag: "D-7", name: "Semana de jogo", line: "Aquecimento de pauta com creators, bastidores de treino e ativações dos patrocinadores." },
  { tag: "D-0", name: "Dia de jogo", line: "Cobertura em tempo real, cortes verticais em minutos, creators na arquibancada e na zona mista." },
  { tag: "D+1", name: "Pós-jogo", line: "Melhores momentos, resposta à torcida e relatório de exposição de marca para cada patrocinador." },
  { tag: "Entressafra", name: "Fora de temporada", line: "Projetos próprios do atleta, collabs, eventos e conteúdo que mantém a audiência por perto." },
] as const;

/** [site] Who Echo Sports plays for. */
export const SPORTS_AUDIENCES = [
  { name: "Atletas", items: ["Gestão de imagem e posicionamento", "Prospecção e negociação de patrocínio", "Conteúdo de bastidor e rotina de treino", "Carreira além do campo, da quadra e da pista"] },
  { name: "Clubes e ligas", items: ["Ativação de cotas de patrocínio com creators", "Conteúdo de dia de jogo", "Comunidade e relacionamento com a torcida", "Relatório de exposição para patrocinadores"] },
  { name: "Marcas", items: ["Entrada no esporte por creators e atletas", "Corridas, torneios e eventos proprietários", "Squads de creators por modalidade", "Mensuração ligada a vendas"] },
  { name: "Eventos", items: ["Cobertura por creators credenciados", "Cortes verticais durante o evento", "Ativações de marca no local", "Transmissão e conteúdo pós-evento"] },
] as const;

/** [site] */
export const SPORTS_MODALITIES = ["Futebol", "Corrida de rua", "Beach tennis", "Basquete", "Vôlei", "Lutas", "E-sports", "Surfe", "Skate", "Automobilismo"] as const;

export const FAQ = [
  {
    q: "O que faz a Echo Digital?",
    a: "A Echo Digital é um hub de influência, conteúdo e automação. Conectamos marcas, creators, artistas e atletas — de campanhas com influenciadores a afiliados e TikTok Shop, relações públicas, experiências de marca, parcerias entre marcas, marcas próprias e mídia. Uma equipe, um sistema, do briefing ao relatório.",
  },
  {
    q: "Quais são as sete verticais da agência?",
    a: "Influenciadores e artistas; Afiliados e TikTok Shop; Relações públicas; Brand Experience; Brand to Brand; Marca própria; e Mídia e canais.",
  },
  {
    q: "Como funciona uma campanha de marketing de influência?",
    a: "Começa pelo briefing, que vira escopo, cronograma e verba por creator. Depois vem a descoberta de creators pela audiência que eles têm — e não pelo tamanho do número no perfil —, a checagem de histórico antes do contrato, a produção com aprovações organizadas, o acompanhamento de cada publicação e um fechamento com relatório e aprendizados.",
  },
  {
    q: "A Echo trabalha com creators e artistas?",
    a: "Sim. Nossa missão é dar voz a criadores autênticos e criar conexões estratégicas entre pessoas e marcas. Para creators e atletas, cuidamos de posicionamento, agenda comercial, contratos e novas fontes de receita — sempre com respeito à voz de cada criador.",
  },
  {
    q: "Como funcionam as parcerias entre marcas?",
    a: "Na vertical Brand to Brand, aproximamos marcas com públicos complementares para criar collabs e ações de co-marketing que gerem valor para os dois lados.",
  },
  {
    q: "A Echo desenvolve marcas próprias com creators?",
    a: "Sim. A vertical Marca própria trabalha a criação de marcas do zero e de infoprodutos com creators.",
  },
  {
    q: "Quais serviços a Echo Sports oferece?",
    a: "A Echo Sports é o braço esportivo do hub. Atende atletas (imagem, patrocínio, conteúdo e carreira), clubes e ligas (ativação de cotas, conteúdo de dia de jogo, torcida e relatórios para patrocinadores), marcas (entrada no esporte, eventos proprietários e squads de creators) e eventos (cobertura por creators credenciados, cortes verticais e ativações) — da pré-temporada à entressafra.",
  },
  {
    q: "Como iniciar um projeto?",
    a: "Clique em “Começar um projeto”, diga quem você é, o objetivo e a faixa de verba. Em poucos passos você monta um briefing para o nosso time.",
  },
  {
    q: "Como os resultados são acompanhados?",
    a: "Antes da campanha, combinamos qual pergunta de negócio ela precisa responder — quanta gente nova viu, quem prestou atenção, quanto vendeu ou o que estão dizendo. As métricas vêm dela.",
  },
] as const;
