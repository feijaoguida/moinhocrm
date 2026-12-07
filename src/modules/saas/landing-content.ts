import { SAAS_BRAND_NAME, SAAS_DEFAULT_DESCRIPTION } from "@/modules/saas/seo";

export interface SaasNavItem {
  label: string;
  href: string;
}

export interface SaasFeatureItem {
  code: string;
  title: string;
  summary: string;
  highlights: string[];
}

export interface SaasShowcaseLink {
  label: string;
  description: string;
  href: string;
  tag: string;
}

export interface SaasRoutingMode {
  badge: string;
  title: string;
  example: string;
  description: string;
}

export interface SaasOnboardingStep {
  step: string;
  title: string;
  description: string;
}

export interface SaasPlanProfile {
  key: "starter" | "professional" | "enterprise";
  name: string;
  badge?: string;
  subtitle: string;
  ctaLabel: string;
  included: string[];
}

export interface SaasFaqItem {
  question: string;
  answer: string;
}

export const SAAS_NAV_ITEMS: SaasNavItem[] = [
  { label: "Recursos", href: "#recursos" },
  { label: "Vitrine ao Vivo", href: "#vitrine" },
  { label: "Como Funciona", href: "#como-funciona" },
  { label: "Planos", href: "#planos" },
  { label: "FAQ", href: "#faq" },
];

export const SAAS_HERO_PILLARS: string[] = [
  "Page Builder visual com 15 blocos tipados e histórico de revisões",
  "Catálogo técnico B2B sob consulta com fichas, galeria e PDFs",
  "Domínio próprio com guia DNS (Registro.br) e SSL automático",
  "Isolamento multi-tenant real, RBAC, LGPD e SEO técnico nativo",
];

export const SAAS_FEATURES: SaasFeatureItem[] = [
  {
    code: "01",
    title: "Page Builder Visual com Governança",
    summary:
      "Monte e atualize páginas institucionais sem depender de código, com separação real entre rascunho e versão publicada no ar.",
    highlights: [
      "15 blocos tipados e validados para operação B2B",
      "Preview responsivo (Desktop, Tablet e Mobile) com token seguro",
      "Histórico completo de revisões e restauração em 1 clique",
    ],
  },
  {
    code: "02",
    title: "Catálogo Industrial B2B Sob Consulta",
    summary:
      "Apresente máquinas, equipamentos e soluções técnicas com organização hierárquica e solicitação de orçamento integrada.",
    highlights: [
      "Categorias hierárquicas, ficha técnica estruturada e aplicações",
      "Galeria otimizada e anexos técnicos em PDF por produto",
      "Portfólio de projetos/cases e artigos técnicos com editor rich text",
    ],
  },
  {
    code: "03",
    title: "Multi-Domínio e SSL Automático",
    summary:
      "Coloque sua operação no ar imediatamente no endereço da plataforma e conecte seu domínio próprio quando desejar.",
    highlights: [
      "Acesso imediato via /suaempresa ou subdomínio dedicado",
      "Guia passo a passo de DNS (A, CNAME e TXT) para Registro.br",
      "Verificação DNS no painel e emissão automática de certificado SSL",
    ],
  },
  {
    code: "04",
    title: "SEO Técnico e Descoberta por IA",
    summary:
      "Arquitetura SSR focada em velocidade, rastreabilidade limpa para o Google e controle explícito sobre buscadores de IA.",
    highlights: [
      "Metadados, preview SERP/social e canonical por página, produto e artigo",
      "JSON-LD factual, sitemap.xml e robots.txt dinâmicos por empresa",
      "Controle independente de OAI-SearchBot e GPTBot + redirects 301",
    ],
  },
  {
    code: "05",
    title: "Copiloto de IA Editorial e SEO",
    summary:
      "Acelere a escrita de páginas, descrições técnicas e títulos de SEO com revisão humana obrigatória antes de publicar.",
    highlights: [
      "Geração baseada apenas em fatos confirmados pela sua equipe",
      "Chaves de API isoladas por empresa com criptografia AES-256-GCM",
      "Cotas mensais configuráveis e aprovação explícita antes de ir ao ar",
    ],
  },
  {
    code: "06",
    title: "Captação de Leads LGPD e Segurança",
    summary:
      "Receba pedidos de orçamento com segurança, organize o atendimento comercial e mantenha rastreabilidade total das ações.",
    highlights: [
      "Formulários com aceite LGPD, anti-spam (honeypot + rate limit) e SMTP",
      "Triagem comercial com status, notas internas e exportação CSV",
      "Controle de acesso RBAC por perfil e trilha completa de auditoria",
    ],
  },
];

export const SAAS_SHOWCASE_LINKS: SaasShowcaseLink[] = [
  {
    tag: "Página Inicial",
    label: "Site Institucional Moinho Máquinas",
    description:
      "Veja a página principal montada com blocos tipados do Page Builder, banners, cases e navegação multi-nível.",
    href: "/moinhomaquinas",
  },
  {
    tag: "Catálogo Técnico",
    label: "Equipamentos Industriais Sob Consulta",
    description:
      "Explore categorias, especificações estruturadas, galeria e formulário de orçamento contextual por equipamento.",
    href: "/moinhomaquinas/equipamentos",
  },
  {
    tag: "Portfólio",
    label: "Projetos e Instalações Realizadas",
    description:
      "Página de cases industriais com páginas individuais, breadcrumbs e dados estruturados para SEO.",
    href: "/moinhomaquinas/projetos",
  },
  {
    tag: "Conversão B2B",
    label: "Contato e Solicitação de Orçamento",
    description:
      "Formulário técnico com consentimento LGPD, validação server-side e integração direta com o painel de leads.",
    href: "/moinhomaquinas/contato",
  },
];

export const SAAS_ROUTING_MODES: SaasRoutingMode[] = [
  {
    badge: "Passo 1 · Imediato",
    title: "Endereço na Plataforma",
    example: "/moinhomaquinas",
    description:
      "Assim que o ambiente é provisionado no Backoffice, o site já nasce acessível na URL da plataforma sem esperar DNS.",
  },
  {
    badge: "Passo 2 · Subdomínio",
    title: "Subdomínio Dedicado",
    example: "suaempresa.moinhocms.com.br",
    description:
      "Quando o domínio raiz do SaaS está configurado em wildcard, cada cliente opera automaticamente em subdomínio próprio.",
  },
  {
    badge: "Passo 3 · Marca Própria",
    title: "Domínio Próprio + SSL",
    example: "suaempresa.com.br",
    description:
      "Conecte seu domínio do Registro.br pelo painel com instruções copiáveis, verificação de DNS e HTTPS automático.",
  },
];

export const SAAS_ONBOARDING_STEPS: SaasOnboardingStep[] = [
  {
    step: "01",
    title: "Provisionamento imediato da sua empresa",
    description:
      "Criamos seu ambiente isolado com administrador inicial, estrutura base de páginas, perfis de acesso e URL imediata.",
  },
  {
    step: "02",
    title: "Personalização visual no painel /admin",
    description:
      "Sua equipe organiza páginas no Page Builder, cadastra equipamentos, cases, artigos, menus, identidade visual e SEO.",
  },
  {
    step: "03",
    title: "Publicação no seu domínio com SSL",
    description:
      "Adicione seu domínio no painel, aplique os registros DNS no Registro.br, valide em 1 clique e publique com segurança.",
  },
];

export const SAAS_PLAN_PROFILES: SaasPlanProfile[] = [
  {
    key: "starter",
    name: "Starter",
    subtitle:
      "Ideal para colocar o site institucional e o catálogo técnico da sua empresa no ar com agilidade e autonomia.",
    ctaLabel: "Solicitar proposta Starter",
    included: [
      "Site institucional SSR com Page Builder visual",
      "Catálogo técnico de equipamentos sob consulta",
      "Acesso imediato via endereço /suaempresa ou subdomínio",
      "Captação de leads com LGPD, triagem e exportação CSV",
      "SEO técnico automático (sitemap.xml, robots.txt e JSON-LD)",
    ],
  },
  {
    key: "professional",
    name: "Profissional",
    badge: "Mais procurado",
    subtitle:
      "Para indústrias e operações B2B que buscam marca própria, governança editorial e aceleração com IA assistiva.",
    ctaLabel: "Solicitar proposta Profissional",
    included: [
      "Tudo do formato Starter",
      "Domínio próprio (.com.br) com guia DNS Registro.br e SSL automático",
      "Separação Rascunho vs. Publicado, agendamentos e histórico de versões",
      "Copiloto de IA editorial e SEO com revisão humana obrigatória",
      "Múltiplos usuários com controle de permissões (RBAC) e auditoria",
    ],
  },
  {
    key: "enterprise",
    name: "Enterprise",
    subtitle:
      "Projetado para grupos industriais, fabricantes com múltiplas linhas/marcas e necessidades dedicadas de implantação.",
    ctaLabel: "Falar sobre projeto Enterprise",
    included: [
      "Tudo do formato Profissional",
      "Gestão multi-unidades / múltiplos sites sob a mesma plataforma",
      "Apoio dedicado na migração de conteúdo e redirecionamentos 301",
      "Configuração assistida de SMTP corporativo, GA4/GTM e storage S3/R2",
      "Acompanhamento técnico de implantação e treinamento da equipe",
    ],
  },
];

export const SAAS_FAQ_ITEMS: SaasFaqItem[] = [
  {
    question: "Posso usar meu domínio próprio comprado no Registro.br?",
    answer:
      "Sim. Você cadastra o domínio diretamente no painel administrativo, recebe os registros DNS exatos (A, CNAME e TXT quando necessário) para copiar no Registro.br e aciona a verificação no próprio painel. Assim que validado, o certificado SSL (HTTPS) é emitido automaticamente.",
  },
  {
    question: "Preciso de programador para alterar textos, banners ou equipamentos?",
    answer:
      "Não. O painel /admin conta com Page Builder visual de blocos tipados, editor rich text, biblioteca visual de mídia e formulários dedicados para produtos, cases, artigos, menus e SEO. Você pode salvar rascunhos, visualizar o preview e publicar somente quando estiver pronto.",
  },
  {
    question: "Os dados e leads da minha empresa ficam isolados de outros clientes?",
    answer:
      "Sim. A arquitetura é multi-tenant com isolamento estrito no servidor em todas as consultas, sessões autenticadas, mídias e leads. Cada empresa possui sua própria base lógica isolada por tenant, controle de permissões (RBAC) e trilha de auditoria.",
  },
  {
    question: "Como funciona a captação de leads e a adequação à LGPD?",
    answer:
      "Os formulários de contato e de orçamento por equipamento exigem consentimento explícito LGPD com registro de data/versão, contam com proteção anti-spam (honeypot e rate limit), notificam sua equipe por e-mail SMTP e permitem triagem interna com exportação CSV.",
  },
  {
    question: "O site é otimizado para Google e buscadores com IA?",
    answer:
      "Sim. As páginas públicas são renderizadas no servidor (SSR) com metadados configuráveis por entidade, JSON-LD factual, sitemap.xml e robots.txt dinâmicos por domínio, permitindo configurar separadamente buscadores tradicionais, busca por IA (OAI-SearchBot) e bots de treinamento (GPTBot).",
  },
  {
    question: "Como funciona a contratação e o início da implantação?",
    answer:
      "Preencha o formulário de demonstração nesta página informando o segmento e o perfil desejado. Nossa equipe entra em contato para apresentar a plataforma, alinhar o escopo e provisionar o ambiente inicial da sua empresa.",
  },
];

export function buildSaasOrganizationJsonLd(
  baseOrigin: string,
  opts?: { brandName?: string; description?: string },
) {
  const normalized = baseOrigin.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: opts?.brandName?.trim() || SAAS_BRAND_NAME,
    url: `${normalized}/`,
    description: opts?.description?.trim() || SAAS_DEFAULT_DESCRIPTION,
  };
}

export function buildSaasSoftwareJsonLd(
  baseOrigin: string,
  opts?: { brandName?: string; description?: string; pillars?: string[] },
) {
  const normalized = baseOrigin.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: opts?.brandName?.trim() || SAAS_BRAND_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: `${normalized}/`,
    description: opts?.description?.trim() || SAAS_DEFAULT_DESCRIPTION,
    featureList: opts?.pillars && opts.pillars.length > 0 ? opts.pillars : SAAS_HERO_PILLARS,
  };
}

export function buildSaasFaqJsonLd(items?: SaasFaqItem[]) {
  const list = items && items.length > 0 ? items : SAAS_FAQ_ITEMS;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
