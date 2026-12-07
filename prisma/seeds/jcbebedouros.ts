import type { Prisma, PrismaClient } from "@prisma/client";
import { hashPassword } from "../../src/lib/security/password";
import { PERMISSIONS, SYSTEM_ROLE_DEFINITIONS } from "../../src/modules/auth/permissions";
import { validateSectionInput } from "../../src/modules/page-builder/catalog";

export async function seedJcBebedouros(prisma: PrismaClient) {
  const permissionRecords = new Map<string, string>();
  for (const perm of PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { key: perm.key },
      update: { description: perm.description },
      create: {
        key: perm.key,
        description: perm.description,
      },
      select: { id: true, key: true },
    });
    permissionRecords.set(record.key, record.id);
  }

  const tenant = await prisma.tenant.upsert({
    where: { slug: "jcbebedouros" },
    update: {
      name: "JC Bebedouros",
      status: "ACTIVE",
      planKey: "starter",
      allowCustomDomains: true,
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
    },
    create: {
      name: "JC Bebedouros",
      slug: "jcbebedouros",
      status: "ACTIVE",
      planKey: "starter",
      allowCustomDomains: true,
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
    },
    select: { id: true, slug: true, name: true },
  });

  const roleRecords = new Map<string, string>();
  for (const roleDef of SYSTEM_ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: {
        tenantId_key: {
          tenantId: tenant.id,
          key: roleDef.key,
        },
      },
      update: {
        name: roleDef.name,
        description: roleDef.description,
        isSystem: true,
      },
      create: {
        tenantId: tenant.id,
        key: roleDef.key,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: true,
      },
      select: { id: true, key: true },
    });

    roleRecords.set(role.key, role.id);

    const permissionIds = roleDef.permissions
      .map((key) => permissionRecords.get(key))
      .filter((id): id is string => Boolean(id));

    await prisma.rolePermission.deleteMany({
      where: { roleId: role.id },
    });

    if (permissionIds.length > 0) {
      await prisma.rolePermission.createMany({
        data: permissionIds.map((permissionId) => ({
          roleId: role.id,
          permissionId,
        })),
        skipDuplicates: true,
      });
    }
  }

  const adminRoleId = roleRecords.get("TENANT_ADMIN");
  const editorRoleId = roleRecords.get("EDITOR");
  const commercialRoleId = roleRecords.get("COMMERCIAL");
  if (!adminRoleId || !editorRoleId || !commercialRoleId) {
    throw new Error("System roles for jcbebedouros were not seeded properly.");
  }

  const defaultPassword = process.env.SEED_ADMIN_PASSWORD || "MC123456";
  const defaultPasswordHash = hashPassword(defaultPassword);

  const jcUsers = [
    {
      email: "admin@jcbebedouros.com.br",
      name: "Admin JC Bebedouros",
      roleId: adminRoleId,
    },
    {
      email: "editor@jcbebedouros.com.br",
      name: "Editor JC Bebedouros",
      roleId: editorRoleId,
    },
    {
      email: "comercial@jcbebedouros.com.br",
      name: "Comercial JC Bebedouros",
      roleId: commercialRoleId,
    },
  ];

  let tenantAdminUserId = "";
  for (const item of jcUsers) {
    const user = await prisma.user.upsert({
      where: { email: item.email },
      update: {
        name: item.name,
        passwordHash: defaultPasswordHash,
        isActive: true,
        isPlatformAdmin: false,
      },
      create: {
        email: item.email,
        name: item.name,
        passwordHash: defaultPasswordHash,
        isActive: true,
        isPlatformAdmin: false,
      },
      select: { id: true, email: true },
    });

    if (item.email === "admin@jcbebedouros.com.br") {
      tenantAdminUserId = user.id;
    }

    await prisma.membership.upsert({
      where: {
        userId_tenantId: {
          userId: user.id,
          tenantId: tenant.id,
        },
      },
      update: {
        roleId: item.roleId,
        status: "ACTIVE",
      },
      create: {
        userId: user.id,
        tenantId: tenant.id,
        roleId: item.roleId,
        status: "ACTIVE",
      },
    });
  }

  await prisma.siteSetting.upsert({
    where: { tenantId: tenant.id },
    update: {
      brandName: "JC Bebedouros",
      tagline:
        "Água de qualidade para todos os espaços. Mais de 10 anos atendendo escolas, igrejas, empresas e residências em Goiás e em todo o Brasil.",
      address: "Trindade, Goiás — Despacho para todo o Brasil",
      themeKey: "aqua-clean",
      allowSearchIndexing: true,
      allowOaiSearchBot: true,
      allowGptBot: false,
    },
    create: {
      tenantId: tenant.id,
      brandName: "JC Bebedouros",
      tagline:
        "Água de qualidade para todos os espaços. Mais de 10 anos atendendo escolas, igrejas, empresas e residências em Goiás e em todo o Brasil.",
      contactEmail: null,
      contactPhone: null,
      whatsappNumber: null,
      leadNotificationEmail: null,
      address: "Trindade, Goiás — Despacho para todo o Brasil",
      allowSearchIndexing: true,
      allowOaiSearchBot: true,
      allowGptBot: false,
      themeKey: "aqua-clean",
    },
  });

  // Menus: header & footer
  const headerNavItems = [
    { label: "Início", href: "/", position: 0 },
    { label: "Segmentos", href: "/segmentos", position: 1 },
    { label: "Produtos", href: "/produtos", position: 2 },
    { label: "Sobre a JC", href: "/sobre-contato", position: 3 },
    { label: "Dúvidas", href: "/#duvidas", position: 4 },
    { label: "Contato", href: "/sobre-contato#orcamento", position: 5 },
  ];

  const headerMenu = await prisma.menu.upsert({
    where: { tenantId_key: { tenantId: tenant.id, key: "header" } },
    update: { name: "Navegação Principal" },
    create: { tenantId: tenant.id, key: "header", name: "Navegação Principal" },
    select: { id: true },
  });
  await prisma.menuItem.deleteMany({ where: { menuId: headerMenu.id, tenantId: tenant.id } });
  await prisma.menuItem.createMany({
    data: headerNavItems.map((item) => ({
      tenantId: tenant.id,
      menuId: headerMenu.id,
      ...item,
    })),
  });

  const footerNavItems = [
    { label: "Segmentos atendidos", href: "/segmentos", position: 0 },
    { label: "Produtos", href: "/produtos", position: 1 },
    { label: "Sobre a JC", href: "/sobre-contato", position: 2 },
    { label: "Dúvidas frequentes", href: "/#duvidas", position: 3 },
    { label: "Solicitar orçamento", href: "/sobre-contato#orcamento", position: 4 },
  ];

  const footerMenu = await prisma.menu.upsert({
    where: { tenantId_key: { tenantId: tenant.id, key: "footer" } },
    update: { name: "Navegação Rodapé" },
    create: { tenantId: tenant.id, key: "footer", name: "Navegação Rodapé" },
    select: { id: true },
  });
  await prisma.menuItem.deleteMany({ where: { menuId: footerMenu.id, tenantId: tenant.id } });
  await prisma.menuItem.createMany({
    data: footerNavItems.map((item) => ({
      tenantId: tenant.id,
      menuId: footerMenu.id,
      ...item,
    })),
  });

  // Categories
  const categorySeeds = [
    { name: "Escolas", slug: "escolas", position: 0 },
    { name: "Igrejas", slug: "igrejas", position: 1 },
    { name: "Empresas", slug: "empresas", position: 2 },
    { name: "Residências", slug: "residencias", position: 3 },
  ];

  const catIdBySlug = new Map<string, string>();
  for (const cat of categorySeeds) {
    const upserted = await prisma.productCategory.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: cat.slug } },
      update: { name: cat.name, position: cat.position },
      create: {
        tenantId: tenant.id,
        name: cat.name,
        slug: cat.slug,
        position: cat.position,
      },
      select: { id: true, slug: true },
    });
    catIdBySlug.set(upserted.slug, upserted.id);
  }

  // Products
  const productSeeds = [
    {
      name: "Linha para Escolas",
      slug: "linha-escolar",
      categorySlug: "escolas",
      summary: "Opções indicadas para pátios, corredores e refeitórios escolares.",
      descriptionSanitized:
        "<p>Equipamentos voltados ao atendimento contínuo de alunos, professores e equipes durante o turno escolar.</p>",
      application: "Escolas públicas e privadas, creches, faculdades e centros de ensino.",
      highlights: [
        "Atendimento aos intervalos escolares de grande circulação",
        "Opções indicadas para pátios, corredores e refeitórios",
        "Orientação próxima para gestores e equipes de compras",
      ],
      specifications: [
        { label: "Aplicação principal", value: "Escolas, creches e faculdades" },
        { label: "Ficha técnica oficial", value: "Mediante consulta com nossa equipe" },
        { label: "Logística", value: "Despacho de Trindade/GO para todo o Brasil" },
      ],
    },
    {
      name: "Linha para Igrejas e Templos",
      slug: "linha-igrejas",
      categorySlug: "igrejas",
      summary: "Soluções para oferecer conforto a membros e visitantes.",
      descriptionSanitized:
        "<p>Modelos pensados para halls de entrada, salões de convivência e áreas de apoio durante cultos e reuniões.</p>",
      application: "Igrejas, templos, auditórios e centros comunitários.",
      highlights: [
        "Conforto e acolhimento para membros e visitantes",
        "Indicado para halls de entrada, salões e áreas de apoio",
        "Atendimento em Goiás e despacho para todo o país",
      ],
      specifications: [
        { label: "Aplicação principal", value: "Igrejas, templos e auditórios" },
        { label: "Ficha técnica oficial", value: "Mediante consulta com nossa equipe" },
        { label: "Logística", value: "Despacho de Trindade/GO para todo o Brasil" },
      ],
    },
    {
      name: "Linha para Empresas",
      slug: "linha-empresas",
      categorySlug: "empresas",
      summary: "Bebedouros para rotinas corporativas e atendimento ao público.",
      descriptionSanitized:
        "<p>Soluções para escritórios, recepções, comércios e áreas operacionais com diferentes fluxos de pessoas.</p>",
      application: "Escritórios, clínicas, lojas, indústrias e prestadores de serviço.",
      highlights: [
        "Opções para recepções, escritórios, copas e áreas operacionais",
        "Orientação conforme a quantidade de usuários do local",
        "Cotação ágil para compras corporativas",
      ],
      specifications: [
        { label: "Aplicação principal", value: "Escritórios, clínicas, comércios e indústrias" },
        { label: "Ficha técnica oficial", value: "Mediante consulta com nossa equipe" },
        { label: "Logística", value: "Despacho de Trindade/GO para todo o Brasil" },
      ],
    },
    {
      name: "Linha Residencial",
      slug: "linha-residencial",
      categorySlug: "residencias",
      summary: "Praticidade e água de qualidade para o dia a dia em casa.",
      descriptionSanitized:
        "<p>Opções compactas e funcionais para cozinhas, varandas gourmet e espaços familiares.</p>",
      application: "Casas, apartamentos e áreas de lazer residenciais.",
      highlights: [
        "Equipamentos práticos para cozinhas e áreas de lazer",
        "Atendimento próximo para orientar a escolha antes da compra",
        "Entrega em Goiás e envio organizado para todo o Brasil",
      ],
      specifications: [
        { label: "Aplicação principal", value: "Casas, apartamentos e áreas gourmet" },
        { label: "Ficha técnica oficial", value: "Mediante consulta com nossa equipe" },
        { label: "Logística", value: "Despacho de Trindade/GO para todo o Brasil" },
      ],
    },
  ];

  for (const prod of productSeeds) {
    await prisma.product.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: prod.slug } },
      update: {
        categoryId: catIdBySlug.get(prod.categorySlug) ?? null,
        name: prod.name,
        summary: prod.summary,
        descriptionSanitized: prod.descriptionSanitized,
        application: prod.application,
        highlights: prod.highlights,
        specifications: prod.specifications,
        status: "PUBLISHED",
      },
      create: {
        tenantId: tenant.id,
        categoryId: catIdBySlug.get(prod.categorySlug) ?? null,
        name: prod.name,
        slug: prod.slug,
        summary: prod.summary,
        descriptionSanitized: prod.descriptionSanitized,
        application: prod.application,
        highlights: prod.highlights,
        specifications: prod.specifications,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
  }

  // Pages & Sections
  const segmentItems = [
    {
      key: "escolas",
      label: "Escolas",
      badge: "Bebedouros para Escolas",
      title: "Praticidade para a rotina de alunos, professores e equipes escolares.",
      summary: "Mais praticidade para atender alunos, professores e equipes no dia a dia.",
      description:
        "O intervalo escolar concentra grande circulação de estudantes em poucos minutos. A JC Bebedouros já atendeu diversas escolas em Goiás e em outras regiões do Brasil, orientando gestores na escolha de opções adequadas para corredores, pátios e refeitórios.",
      imageUrl: "/images/jcbebedouros/segmento-escolas.jpg",
      imageAlt: "Ambiente escolar atendido pela JC Bebedouros",
      icon: "school",
      ctaLabel: "Orçamento para escola",
      segmentValue: "Escola",
      highlights: [
        {
          title: "Pátios e áreas de recreio",
          description:
            "Atendimento aos momentos de maior movimento entre aulas e atividades físicas.",
        },
        {
          title: "Corredores e blocos",
          description: "Pontos distribuídos para facilitar o acesso de alunos e docentes.",
        },
        {
          title: "Despacho para todo o país",
          description:
            "Envio organizado a partir de Trindade/GO para instituições de ensino em qualquer estado.",
        },
      ],
    },
    {
      key: "igrejas",
      label: "Igrejas",
      badge: "Bebedouros para Igrejas",
      title: "Conforto e acolhimento para membros, visitantes e equipes.",
      summary:
        "Soluções para oferecer mais conforto a membros, visitantes e equipes durante as atividades e reuniões.",
      description:
        "Cultos, encontros, eventos e reuniões reúnem famílias e visitantes que precisam de pontos de hidratação bem localizados. A JC Bebedouros possui ampla experiência atendendo igrejas em Goiás e em todo o Brasil.",
      imageUrl: "/images/jcbebedouros/segmento-igrejas.jpg",
      imageAlt: "Igreja e salão comunitário atendido pela JC Bebedouros",
      icon: "church",
      ctaLabel: "Orçamento para igreja",
      segmentValue: "Igreja",
      highlights: [
        {
          title: "Halls e áreas de recepção",
          description: "Facilita o acesso à água logo na entrada ou nos espaços de convivência.",
        },
        {
          title: "Eventos e reuniões",
          description:
            "Apoio prático para encontros com grande circulação de membros e visitantes.",
        },
        {
          title: "Atendimento próximo",
          description:
            "Orientação para ajudar a diretoria ou equipe de compras a escolher a melhor opção.",
        },
      ],
    },
    {
      key: "empresas",
      label: "Empresas",
      badge: "Bebedouros para Empresas",
      title: "Apoio diário para colaboradores, clientes e visitantes.",
      summary: "Bebedouros para apoiar a rotina de colaboradores, clientes e visitantes.",
      description:
        "Escritórios, clínicas, comércios e operações precisam de equipamentos confiáveis para manter a equipe e o atendimento ao público bem servidos durante todo o expediente.",
      imageUrl: "/images/jcbebedouros/segmento-empresas.jpg",
      imageAlt: "Ambiente corporativo atendido pela JC Bebedouros",
      icon: "business",
      ctaLabel: "Orçamento para empresa",
      segmentValue: "Empresa",
      highlights: [
        {
          title: "Recepções e atendimento",
          description: "Cuidado com a experiência de clientes que aguardam atendimento.",
        },
        {
          title: "Copas e escritórios",
          description: "Praticidade para a rotina contínua dos times internos.",
        },
        {
          title: "Cotação ágil",
          description: "Atendimento direto para compras corporativas em Goiás e envio nacional.",
        },
      ],
    },
    {
      key: "residencias",
      label: "Residências",
      badge: "Bebedouros Residenciais",
      title: "Mais praticidade e bem-estar para o cotidiano da sua casa.",
      summary: "Opções para levar mais praticidade ao cotidiano da sua casa.",
      description:
        "Para cozinhas, áreas gourmet ou espaços de convivência familiar, a JC Bebedouros orienta você na escolha de uma opção prática e alinhada ao espaço disponível na sua residência.",
      imageUrl: "/images/jcbebedouros/segmento-residencias.jpg",
      imageAlt: "Cozinha residencial moderna com solução JC Bebedouros",
      icon: "home",
      ctaLabel: "Orçamento residencial",
      segmentValue: "Residência",
      highlights: [
        {
          title: "Cozinhas e áreas de apoio",
          description: "Água sempre ao alcance da família sem complicações no dia a dia.",
        },
        {
          title: "Áreas gourmet",
          description: "Conforto para receber familiares e amigos em casa.",
        },
        {
          title: "Orientação direta",
          description: "Tire dúvidas com nossa equipe pelo WhatsApp antes de comprar.",
        },
      ],
    },
  ];

  const pageDefs = [
    {
      title: "JC Bebedouros | Bebedouros para Escolas, Igrejas, Empresas e Residências",
      slug: "home",
      summary:
        "Há mais de 10 anos em Trindade/GO, a JC Bebedouros oferece soluções em bebedouros para escolas, igrejas, empresas e residências com despacho para todo o Brasil.",
      templateKey: "industrial-landing",
      seoTitle: "JC Bebedouros | Bebedouros para Escolas, Igrejas, Empresas e Residências",
      seoDescription:
        "Há mais de 10 anos em Trindade/GO, a JC Bebedouros oferece soluções em bebedouros para escolas, igrejas, empresas e residências com despacho para todo o Brasil. Solicite seu orçamento.",
      sections: [
        {
          type: "hero",
          variant: "split",
          data: {
            sectionId: "inicio",
            eyebrow: "Trindade/GO • Despacho para todo o Brasil",
            headline: "O bebedouro certo para sua escola, igreja, empresa ou residência.",
            subheadline:
              "Há mais de 10 anos, a JC Bebedouros atende clientes em Goiás e em todo o Brasil, oferecendo soluções para diferentes espaços e necessidades.",
            imageUrl: "/images/jcbebedouros/bebedouro-inox-hero.jpg",
            imageAlt:
              "Bebedouro em aço inox da JC Bebedouros para escolas, igrejas, empresas e residências",
            primaryCta: { label: "Solicitar orçamento", href: "/#orcamento" },
            secondaryCta: { label: "Conhecer os produtos", href: "/#produtos" },
          },
        },
        {
          type: "metrics",
          variant: "dark",
          data: {
            heading: "Diferenciais de confiança",
            showHeading: false,
            items: [
              {
                value: "Mais de 10 anos de experiência",
                label: "Histórico sólido de mercado",
                icon: "workspace_premium",
              },
              {
                value: "Atendimento próximo",
                label: "Orientação para sua escolha",
                icon: "support_agent",
              },
              {
                value: "Despacho nacional",
                label: "Enviamos para todo o Brasil",
                icon: "local_shipping",
              },
              {
                value: "Sede em Trindade/GO",
                label: "Atendimento em todo Goiás",
                icon: "location_on",
              },
            ],
          },
        },
        {
          type: "segments_showcase",
          variant: "grid",
          data: {
            sectionId: "segmentos",
            heading: "Cada espaço tem uma necessidade. A JC tem uma solução.",
            subheading:
              "Atendemos instituições e residências com orientação prática para que você escolha o equipamento mais adequado ao fluxo do seu ambiente.",
            items: segmentItems,
          },
        },
        {
          type: "products_grid",
          variant: "cards",
          data: {
            sectionId: "produtos",
            heading: "Soluções e linhas de produtos",
            subheading:
              "Conheça as linhas de atendimento da JC Bebedouros. Fale com nossa equipe para consultar modelos disponíveis e fichas técnicas.",
            maxItems: 6,
            cta: { label: "Ver catálogo completo", href: "/produtos" },
            specNote: "Especificações técnicas conforme catálogo oficial da JC Bebedouros",
          },
        },
        {
          type: "features_grid",
          variant: "default",
          data: {
            sectionId: "diferenciais",
            heading: "Por que comprar com a JC Bebedouros?",
            items: [
              {
                title: "Mais de 10 anos de experiência",
                description:
                  "Uma trajetória construída atendendo diferentes tipos de clientes em Goiás e em outras regiões do país.",
                icon: "verified",
              },
              {
                title: "Atendimento para diferentes segmentos",
                description:
                  "Soluções direcionadas para escolas, igrejas, empresas e residências, respeitando a rotina de cada espaço.",
                icon: "groups",
              },
              {
                title: "Atendimento próximo",
                description:
                  "Orientação direta para ajudar você a identificar o equipamento adequado antes de fechar o pedido.",
                icon: "handshake",
              },
              {
                title: "Despacho nacional",
                description:
                  "A empresa está sediada em Trindade/GO e realiza despacho para todo o Brasil.",
                icon: "public",
              },
            ],
          },
        },
        {
          type: "image_text",
          variant: "default",
          data: {
            sectionId: "sobre",
            eyebrow: "Sobre a JC Bebedouros",
            heading: "Experiência que aproxima. Atendimento que acompanha você.",
            body: "Com mais de 10 anos de atuação, a JC Bebedouros construiu sua trajetória atendendo escolas, igrejas e empresas em Goiás e em diferentes regiões do Brasil. Estamos em Trindade/GO e trabalhamos para ajudar cada cliente a encontrar uma solução adequada à sua necessidade, com atendimento próximo e despacho para todo o território nacional.",
            imageUrl: "/images/jcbebedouros/institucional-despacho-nacional.jpg",
            imageAlt: "Estrutura comercial e despacho nacional da JC Bebedouros em Trindade/GO",
            imagePosition: "left",
            cta: { label: "Falar com a JC Bebedouros", href: "/#orcamento" },
          },
        },
        {
          type: "faq",
          variant: "default",
          data: {
            sectionId: "duvidas",
            heading: "Dúvidas frequentes",
            subheading:
              "Informações rápidas sobre atendimento, orçamento e envio para todo o país.",
            items: [
              {
                question: "A JC Bebedouros despacha para fora de Goiás?",
                answer:
                  "Sim. Estamos localizados em Trindade/GO, atendemos todo o estado de Goiás e realizamos despacho para todas as regiões do Brasil.",
              },
              {
                question: "Como solicito um orçamento para minha escola, igreja ou empresa?",
                answer:
                  "Basta preencher o formulário abaixo com seus dados, cidade/UF e tipo de espaço, ou clicar no botão de WhatsApp para falar diretamente com nossa equipe comercial.",
              },
              {
                question: "Vocês ajudam a escolher o modelo ideal quando ainda tenho dúvida?",
                answer:
                  "Sim. Conte onde o bebedouro será instalado e a necessidade aproximada do ambiente para que nossa equipe indique as opções mais adequadas.",
              },
              {
                question: "Vocês também atendem residências?",
                answer:
                  "Sim. Atendemos escolas, igrejas, empresas e também residências em Goiás e em todo o território nacional.",
              },
            ],
          },
        },
        {
          type: "quote_form",
          variant: "home",
          data: {
            sectionId: "orcamento",
            heading: "Vamos encontrar o bebedouro ideal para você?",
            description:
              "Conte para a JC Bebedouros onde o produto será utilizado e o que você precisa. Nossa equipe vai ajudar com o atendimento e as informações para seu orçamento.",
            calloutTitle: "Prefere atendimento direto?",
            calloutDescription:
              "Clique abaixo para iniciar uma conversa no WhatsApp já identificada com sua solicitação.",
            whatsappLabel: "Falar no WhatsApp",
            submitLabel: "Enviar solicitação de orçamento",
            source: "home-quote-form",
          },
        },
      ],
    },
    {
      title: "Segmentos Atendidos — JC Bebedouros",
      slug: "segmentos",
      summary:
        "Soluções em bebedouros pensadas para escolas, igrejas, empresas e residências com atendimento próximo em Goiás e despacho nacional.",
      templateKey: "institutional",
      seoTitle: "Segmentos Atendidos | JC Bebedouros",
      seoDescription:
        "Veja como a JC Bebedouros atende escolas, igrejas, empresas e residências em Trindade/GO e em todo o Brasil.",
      sections: [
        {
          type: "segments_showcase",
          variant: "tabs",
          data: {
            breadcrumbLabel: "Segmentos",
            heading: "Soluções pensadas para cada tipo de espaço",
            subheading:
              "Selecione seu segmento abaixo para conferir aplicações recomendadas, benefícios de atendimento e solicitar um orçamento direcionado.",
            items: segmentItems,
          },
        },
      ],
    },
    {
      title: "Catálogo de Produtos — JC Bebedouros",
      slug: "produtos",
      summary:
        "Explore as linhas de atendimento da JC Bebedouros para escolas, igrejas, empresas e residências.",
      templateKey: "catalog-showcase",
      seoTitle: "Produtos | JC Bebedouros",
      seoDescription:
        "Catálogo de soluções em bebedouros para escolas, igrejas, empresas e residências da JC Bebedouros.",
      sections: [
        {
          type: "products_grid",
          variant: "interactive_catalog",
          data: {
            breadcrumbLabel: "Produtos",
            heading: "Catálogo de soluções em bebedouros",
            subheading:
              "Explore as linhas de atendimento da JC Bebedouros. A estrutura do catálogo está preparada para receber os modelos oficiais, fichas técnicas e galerias fornecidas pela empresa.",
            maxItems: 12,
            searchPlaceholder: "Ex.: escola, igreja, empresa...",
            emptyTitle: "Nenhuma linha encontrada para esse filtro",
            emptyDescription:
              "Limpe a busca ou fale diretamente com nossa equipe para consultar modelos disponíveis.",
            specNote: "Especificações técnicas oficiais mediante consulta.",
          },
        },
      ],
    },
    {
      title: "Sobre a JC e Contato — JC Bebedouros",
      slug: "sobre-contato",
      summary:
        "Mais de 10 anos levando soluções em bebedouros de Trindade/GO para todo o Brasil. Solicite seu orçamento.",
      templateKey: "institutional",
      seoTitle: "Sobre a JC e Contato | JC Bebedouros",
      seoDescription:
        "Conheça a trajetória da JC Bebedouros em Trindade/GO e solicite um orçamento para sua escola, igreja, empresa ou residência.",
      sections: [
        {
          type: "image_text",
          variant: "highlight",
          data: {
            eyebrow: "Nossa trajetória",
            heading:
              "Mais de 10 anos levando soluções em bebedouros de Trindade/GO para todo o Brasil.",
            body: "A JC Bebedouros construiu sua história com base em Trindade, Goiás, atendendo escolas, igrejas, empresas e residências em todo o estado e em diversas regiões do país.\n\nNosso compromisso é unir atendimento próximo e orientação transparente para ajudar cada cliente a equipar seu espaço com segurança, mantendo despacho organizado para todo o território nacional.",
            imageUrl: "/images/jcbebedouros/institucional-despacho-nacional.jpg",
            imageAlt: "Showroom e área de despacho da JC Bebedouros em Trindade/GO",
            imagePosition: "right",
          },
        },
        {
          type: "metrics",
          variant: "default",
          data: {
            heading: "Nossos pilares",
            showHeading: false,
            items: [
              {
                value: "10+ anos",
                label: "Experiência de mercado",
                note: "Atuação contínua atendendo diferentes necessidades.",
              },
              {
                value: "Trindade/GO",
                label: "Origem goiana",
                note: "Presença forte em Goiás com atendimento próximo.",
              },
              {
                value: "Todo o Brasil",
                label: "Despacho nacional",
                note: "Envio para escolas, igrejas, empresas e residências no país inteiro.",
              },
            ],
          },
        },
        {
          type: "quote_form",
          variant: "contact",
          data: {
            sectionId: "orcamento",
            heading: "Solicite seu orçamento",
            description:
              "Preencha os dados ao lado ou chame diretamente no WhatsApp. Nossa equipe retorna com a orientação adequada para o seu espaço.",
            whatsappLabel: "Iniciar conversa no WhatsApp",
            submitLabel: "Enviar solicitação",
            source: "sobre-contato-page",
            channels: {
              locationLabel: "Localização",
              locationText: "Trindade, Goiás (endereço completo editável antes da publicação)",
              phoneLabel: "Telefone e WhatsApp",
              phoneText: "Configuração editável para o número oficial da empresa",
              emailLabel: "E-mail comercial",
              emailText: "Campo preparado para o e-mail oficial @jcbebedouro.com.br",
            },
          },
        },
      ],
    },
  ];

  for (const pageDef of pageDefs) {
    const validatedSections = pageDef.sections.map((sec, idx) => {
      const validated = validateSectionInput({
        type: sec.type,
        variant: sec.variant,
        data: sec.data,
      });
      return {
        ...validated,
        position: idx,
      };
    });

    const existing = await prisma.page.findUnique({
      where: { tenantId_slug: { tenantId: tenant.id, slug: pageDef.slug } },
      select: { id: true },
    });

    if (!existing) {
      await prisma.page.create({
        data: {
          tenantId: tenant.id,
          title: pageDef.title,
          slug: pageDef.slug,
          summary: pageDef.summary,
          templateKey: pageDef.templateKey,
          status: "PUBLISHED",
          publishedAt: new Date(),
          seoTitle: pageDef.seoTitle,
          seoDescription: pageDef.seoDescription,
          createdByUserId: tenantAdminUserId,
          updatedByUserId: tenantAdminUserId,
          sections: {
            create: validatedSections.map((sec) => ({
              tenantId: tenant.id,
              type: sec.type,
              schemaVersion: sec.schemaVersion,
              position: sec.position,
              variant: sec.variant,
              isVisible: true,
              data: sec.data as Prisma.InputJsonValue,
            })),
          },
        },
      });
    } else {
      await prisma.page.update({
        where: { id: existing.id },
        data: {
          title: pageDef.title,
          summary: pageDef.summary,
          templateKey: pageDef.templateKey,
          seoTitle: pageDef.seoTitle,
          seoDescription: pageDef.seoDescription,
          status: "PUBLISHED",
          publishedRevisionId: null,
          hasUnpublishedChanges: false,
          updatedByUserId: tenantAdminUserId,
        },
      });
      await prisma.pageSection.deleteMany({
        where: { pageId: existing.id, tenantId: tenant.id },
      });
      await prisma.pageSection.createMany({
        data: validatedSections.map((sec) => ({
          tenantId: tenant.id,
          pageId: existing.id,
          type: sec.type,
          schemaVersion: sec.schemaVersion,
          position: sec.position,
          variant: sec.variant,
          isVisible: true,
          data: sec.data as Prisma.InputJsonValue,
        })),
      });
    }
  }

  // Helpful redirect from /sobre -> /sobre-contato
  await prisma.redirect.upsert({
    where: { tenantId_fromPath: { tenantId: tenant.id, fromPath: "/sobre" } },
    update: { toPath: "/sobre-contato", statusCode: 301, isActive: true },
    create: {
      tenantId: tenant.id,
      fromPath: "/sobre",
      toPath: "/sobre-contato",
      statusCode: 301,
      isActive: true,
    },
  });

  console.log(
    `Seed JC Bebedouros concluído: tenant=${tenant.slug} (acesso via /${tenant.slug} ou subdomínio), users=[admin@jcbebedouros.com.br, editor@jcbebedouros.com.br, comercial@jcbebedouros.com.br]`,
  );
  return tenant;
}
