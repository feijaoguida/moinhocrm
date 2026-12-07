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
  { label: "Plataforma", href: "#plataforma" },
  { label: "Recursos", href: "#recursos" },
  { label: "Para quem é", href: "#para-quem-e" },
  { label: "Como funciona", href: "#como-funciona" },
  { label: "Vitrine", href: "#vitrine" },
  { label: "Planos", href: "#planos" },
  { label: "FAQ", href: "#faq" },
];

export const SAAS_HERO_PILLARS: string[] = [
  "Editor visual de páginas e seções personalizáveis sem código",
  "Catálogo de produtos e serviços com solicitação de orçamento",
  "Domínio próprio com SSL automático e gestão centralizada",
  "SEO técnico, captação de leads LGPD e IA com revisão humana",
];

export const SAAS_FEATURES: SaasFeatureItem[] = [
  {
    code: "01",
    title: "Criação de websites",
    summary:
      "Monte páginas profissionais utilizando componentes e seções personalizáveis. Organize textos, imagens, vídeos, banners e botões sem precisar escrever código.",
    highlights: [
      "Construtor visual com seções tipadas e responsivas",
      "Identidade visual, cabeçalho, rodapé e menus sob medida",
      "Preview em tempo real e histórico de revisões antes de publicar",
    ],
  },
  {
    code: "02",
    title: "Produtos e catálogos",
    summary:
      "Apresente produtos, serviços, especificações técnicas, imagens, categorias e solicitações de orçamento em uma vitrine organizada.",
    highlights: [
      "Categorias hierárquicas, fichas técnicas e aplicações",
      "Galeria de imagens otimizada e anexos técnicos em PDF",
      "Solicitação de orçamento contextual integrada ao painel",
    ],
  },
  {
    code: "03",
    title: "Conteúdo e publicações",
    summary:
      "Mantenha informações institucionais e publicações atualizadas. Organize conteúdos e construa uma presença sólida e informativa para seus visitantes.",
    highlights: [
      "Editor rich text para artigos, notícias e portfólio de cases",
      "Separação real entre rascunho, agendamento e versão publicada",
      "Biblioteca centralizada de mídia com organização por pastas",
    ],
  },
  {
    code: "04",
    title: "Contatos e oportunidades",
    summary:
      "Receba solicitações por meio de formulários e organize os contatos comerciais em um ambiente centralizado para sua equipe acompanhar.",
    highlights: [
      "Captação de leads com consentimento LGPD e proteção anti-spam",
      "Notificações automáticas por e-mail e triagem por status",
      "Histórico de atendimento, notas internas e exportação CSV",
    ],
  },
  {
    code: "05",
    title: "SEO e descoberta por IA",
    summary:
      "Utilize recursos de SEO técnico, metadados, URLs organizadas, dados estruturados e conteúdo bem estruturado para facilitar a compreensão do seu site.",
    highlights: [
      "Metadados, canonical e preview SERP/social por página e produto",
      "Sitemap XML, robots.txt dinâmico e dados estruturados JSON-LD",
      "Controle granular para buscadores tradicionais e bots de IA + redirects 301",
    ],
  },
  {
    code: "06",
    title: "Inteligência artificial",
    summary:
      "Utilize IA como aliada para sugerir textos, descrições, títulos e melhorias. Você mantém o controle, revisa o conteúdo e decide o que será publicado.",
    highlights: [
      "Assistência editorial baseada em informações confirmadas da empresa",
      "Revisão humana obrigatória antes de qualquer publicação",
      "Chaves de API isoladas e criptografadas com cotas configuráveis",
    ],
  },
  {
    code: "07",
    title: "Infraestrutura e gestão",
    summary:
      "Domínios próprios, hospedagem gerenciada, SSL automático, usuários, permissões e controle de versões para sua empresa crescer com segurança.",
    highlights: [
      "Ambientes independentes e isolados por empresa",
      "Controle de usuários e permissões por perfil (RBAC)",
      "Trilha de auditoria completa e publicação com controle de versões",
    ],
  },
];

export const SAAS_BUSINESS_SEGMENTS: string[] = [
  "Websites institucionais",
  "Catálogos de produtos e equipamentos",
  "Sites comerciais e corporativos",
  "Páginas de serviços",
  "Blogs e portais de conteúdo",
  "Landing pages para campanhas",
  "Sites com solicitação de orçamento",
];

export const SAAS_TECH_ADVANTAGES: string[] = [
  "Ambientes independentes por empresa",
  "Controle de usuários e permissões",
  "Recursos de SEO técnico integrados",
  "Assistência por inteligência artificial",
  "Gestão de conteúdo e mídia",
  "Publicação com controle de versões",
];

export const SAAS_INSTITUTIONAL_PHRASES: Array<{ context: string; phrase: string }> = [
  { context: "Institucional", phrase: "Seu negócio. Seu espaço digital." },
  { context: "Marketing", phrase: "Sua presença digital começa aqui." },
  { context: "Autonomia", phrase: "Seu site, suas regras, seu controle." },
  { context: "Tecnologia", phrase: "Tecnologia que acompanha seu negócio." },
  { context: "Crescimento", phrase: "Crie hoje. Evolua sempre." },
  { context: "IA", phrase: "Inteligência para criar. Autonomia para decidir." },
];

export const SAAS_SHOWCASE_LINKS: SaasShowcaseLink[] = [
  {
    tag: "Tema Industrial",
    label: "Moinho Máquinas — Site & Catálogo",
    description:
      "Ambiente completo com identidade industrial (Grafite & Laranja), Page Builder visual, equipamentos e cases.",
    href: "/moinhomaquinas",
  },
  {
    tag: "Catálogo Técnico",
    label: "Equipamentos Sob Consulta",
    description:
      "Categorias hierárquicas, especificações estruturadas, galeria e formulário de orçamento integrado.",
    href: "/moinhomaquinas/equipamentos",
  },
  {
    tag: "Tema Corporativo",
    label: "JC Bebedouros — Identidade Própria",
    description:
      "Outro cliente na mesma plataforma com paleta Azul Marinho & Água, tipografia própria e atendimento direto.",
    href: "/jcbebedouros",
  },
  {
    tag: "Conversão",
    label: "Contato e Solicitação de Orçamento",
    description:
      "Formulário estruturado com consentimento LGPD, validação no servidor e envio para o painel da empresa.",
    href: "/moinhomaquinas/contato",
  },
];

export const SAAS_ROUTING_MODES: SaasRoutingMode[] = [
  {
    badge: "rkspace.com.br",
    title: "Site Institucional & Acesso Rápido",
    example: "rkspace.com.br/suaempresa",
    description:
      "Sua empresa já nasce com presença acessível na plataforma desde o primeiro minuto, sem depender de DNS.",
  },
  {
    badge: "cliente.rkspace.com.br",
    title: "Espaço Dedicado por Empresa",
    example: "suaempresa.rkspace.com.br",
    description:
      "Subdomínio individual e ambiente administrativo isolado para sua equipe gerenciar páginas, produtos e leads.",
  },
  {
    badge: "Domínio Próprio + SSL",
    title: "Sua Marca em Primeiro Lugar",
    example: "suaempresa.com.br",
    description:
      "Conecte o domínio personalizado da própria empresa com guia de DNS passo a passo e HTTPS automático.",
  },
];

export const SAAS_ONBOARDING_STEPS: SaasOnboardingStep[] = [
  {
    step: "01",
    title: "Criamos seu ambiente",
    description:
      "Sua empresa recebe um espaço próprio na plataforma, com acesso administrativo, permissões e estrutura inicial.",
  },
  {
    step: "02",
    title: "Personalize seu website",
    description:
      "Utilize o editor visual para montar páginas, organizar produtos, configurar informações e personalizar a identidade do seu site.",
  },
  {
    step: "03",
    title: "Publique e compartilhe",
    description:
      "Publique seu website, conecte seu domínio próprio com SSL automático e disponibilize sua presença digital para seus clientes.",
  },
  {
    step: "04",
    title: "Continue evoluindo",
    description:
      "Atualize conteúdos, cadastre produtos, acompanhe contatos e melhore sua presença digital sempre que necessário.",
  },
];

export const SAAS_PLAN_PROFILES: SaasPlanProfile[] = [
  {
    key: "starter",
    name: "Starter",
    subtitle:
      "Ideal para pequenas empresas colocarem seu site institucional e catálogo inicial no ar com agilidade e autonomia.",
    ctaLabel: "Solicitar proposta Starter",
    included: [
      "Site institucional completo com editor visual de páginas",
      "Catálogo de produtos e serviços sob consulta",
      "Espaço dedicado com acesso imediato na plataforma",
      "Captação de leads com LGPD, triagem e exportação CSV",
      "SEO técnico automático (sitemap.xml, robots.txt e JSON-LD)",
    ],
  },
  {
    key: "professional",
    name: "Profissional",
    badge: "Mais procurado",
    subtitle:
      "Para empresas em crescimento que buscam identidade própria, domínio personalizado, governança editorial e IA assistiva.",
    ctaLabel: "Solicitar proposta Profissional",
    included: [
      "Tudo do plano Starter",
      "Domínio próprio (.com.br) com guia DNS e SSL automático",
      "Rascunho vs. Publicado, agendamentos e histórico de versões",
      "Assistente de IA editorial e SEO com revisão humana obrigatória",
      "Múltiplos usuários com controle de permissões (RBAC) e auditoria",
    ],
  },
  {
    key: "enterprise",
    name: "Enterprise",
    subtitle:
      "Projetado para médias e grandes empresas com múltiplas marcas, catálogos extensos e acompanhamento de implantação.",
    ctaLabel: "Falar sobre projeto Enterprise",
    included: [
      "Tudo do plano Profissional",
      "Gestão de múltiplos sites e identidades independentes",
      "Apoio dedicado na migração de conteúdo e redirecionamentos 301",
      "Configuração assistida de SMTP corporativo, GA4/GTM e storage S3/R2",
      "Acompanhamento técnico de implantação e treinamento da equipe",
    ],
  },
];

export const SAAS_FAQ_ITEMS: SaasFaqItem[] = [
  {
    question: "Posso usar o domínio próprio da minha empresa?",
    answer:
      "Sim. Você cadastra o domínio diretamente no painel, recebe as instruções exatas de DNS (A, CNAME e TXT quando necessário) para configurar no seu provedor ou Registro.br e valida em um clique com emissão automática de certificado SSL (HTTPS).",
  },
  {
    question: "Preciso de programador para alterar textos, banners ou páginas?",
    answer:
      "Não. O painel administrativo oferece editor visual com seções personalizáveis, editor de textos, biblioteca de mídia e formulários dedicados para produtos, conteúdos, menus e SEO. Você salva rascunhos, visualiza o preview e publica quando aprovar.",
  },
  {
    question: "Cada empresa tem realmente seu próprio espaço e identidade visual?",
    answer:
      "Sim. A arquitetura da RKSpace é multi-tenant com isolamento estrito no servidor. Cada empresa define suas próprias cores, tipografia, logomarca, favicon, menus, páginas, produtos, usuários e leads — sem interferir nos demais clientes.",
  },
  {
    question: "Como funciona a inteligência artificial na plataforma?",
    answer:
      "A IA atua como aliada para sugerir textos, descrições, títulos e melhorias de SEO com base nas informações da sua empresa. Toda sugestão passa por revisão humana obrigatória antes de ser publicada.",
  },
  {
    question: "A RKSpace garante primeira página no Google ou posicionamento em buscadores?",
    answer:
      "Nenhuma plataforma pode prometer posicionamento externo garantido. A RKSpace fornece a base técnica recomendada — renderização SSR rápida, metadados completos, URLs organizadas, dados estruturados JSON-LD, sitemap.xml e controle para buscadores tradicionais e de IA — para potencializar a estrutura e a descoberta do seu conteúdo.",
  },
  {
    question: "Como funciona a captação de leads e a adequação à LGPD?",
    answer:
      "Os formulários contam com consentimento explícito LGPD com registro de data e versão, proteção anti-spam (honeypot e rate limit), notificação opcional por e-mail SMTP e gestão centralizada com status, notas e exportação CSV.",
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
