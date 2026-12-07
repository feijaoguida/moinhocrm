import { Prisma, PrismaClient } from "@prisma/client";
import { parseServerEnv, resolveDirectDatabaseUrl, type ServerEnv } from "../src/lib/env";
import { hashPassword } from "../src/lib/security/password";
import { PERMISSIONS, SYSTEM_ROLE_DEFINITIONS } from "../src/modules/auth/permissions";
import { normalizeHostname } from "../src/modules/domains/hostname";

const seedEnv = parseServerEnv(process.env);
const datasourceUrl = resolveDirectDatabaseUrl(seedEnv);

const prisma = new PrismaClient({
  ...(datasourceUrl ? { datasourceUrl } : {}),
});

function resolveSeedPrimaryHost(env: ServerEnv): string {
  const isProd = env.NODE_ENV === "production" || env.APP_ENV === "production";
  if (!isProd) {
    return normalizeHostname(env.DEFAULT_TENANT_HOST) ?? "localhost";
  }

  let appUrlHost: string | null = null;
  try {
    appUrlHost = normalizeHostname(new URL(env.APP_URL).host);
  } catch {
    appUrlHost = null;
  }

  const candidates = [
    normalizeHostname(env.APP_ROOT_DOMAIN),
    appUrlHost,
    normalizeHostname(env.DEFAULT_TENANT_HOST),
  ];

  return (
    candidates.find(
      (host): host is string => Boolean(host && host !== "localhost" && host !== "127.0.0.1"),
    ) ?? "moinhocrm.vercel.app"
  );
}

async function main() {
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
    where: { slug: "moinho" },
    update: {
      name: "Moinho Máquinas",
      status: "ACTIVE",
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
    },
    create: {
      name: "Moinho Máquinas",
      slug: "moinho",
      status: "ACTIVE",
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
    },
    select: { id: true, slug: true },
  });

  const primaryHost = resolveSeedPrimaryHost(seedEnv);
  await prisma.domain.upsert({
    where: { hostname: primaryHost },
    update: {
      tenantId: tenant.id,
      isPrimary: true,
      status: "ACTIVE",
      verifiedAt: new Date(),
    },
    create: {
      tenantId: tenant.id,
      hostname: primaryHost,
      isPrimary: true,
      status: "ACTIVE",
      verifiedAt: new Date(),
    },
  });

  if (primaryHost !== "localhost") {
    await prisma.domain.deleteMany({
      where: {
        tenantId: tenant.id,
        hostname: { in: ["localhost", "127.0.0.1"] },
      },
    });
  }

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

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@moinho.local").trim().toLowerCase();
  const defaultPassword = process.env.SEED_ADMIN_PASSWORD || "MC123456";
  const defaultPasswordHash = hashPassword(defaultPassword);
  const adminRoleId = roleRecords.get("TENANT_ADMIN");
  const editorRoleId = roleRecords.get("EDITOR");
  const commercialRoleId = roleRecords.get("COMMERCIAL");
  if (!adminRoleId || !editorRoleId || !commercialRoleId) {
    throw new Error("System roles were not seeded properly.");
  }

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "Super Admin Moinho",
      passwordHash: defaultPasswordHash,
      isActive: true,
      isPlatformAdmin: true,
    },
    create: {
      email: adminEmail,
      name: "Super Admin Moinho",
      passwordHash: defaultPasswordHash,
      isActive: true,
      isPlatformAdmin: true,
    },
    select: { id: true, email: true },
  });

  await prisma.membership.upsert({
    where: {
      userId_tenantId: {
        userId: adminUser.id,
        tenantId: tenant.id,
      },
    },
    update: {
      roleId: adminRoleId,
      status: "ACTIVE",
    },
    create: {
      userId: adminUser.id,
      tenantId: tenant.id,
      roleId: adminRoleId,
      status: "ACTIVE",
    },
  });

  const extraMoinhoUsers = [
    { email: "editor@moinho.local", name: "Editor Moinho", roleId: editorRoleId },
    { email: "comercial@moinho.local", name: "Comercial Moinho", roleId: commercialRoleId },
  ];

  for (const item of extraMoinhoUsers) {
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
      select: { id: true },
    });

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
      brandName: "Moinho Máquinas",
      tagline:
        "Não apenas vendemos equipamentos, fornecemos soluções em fábricas e máquinas para ração, sal mineral e proteinado.",
      contactEmail: "moinhomaquinas@gmail.com",
      contactPhone: "(62) 3517-9181",
      whatsappNumber: "556235179181",
      leadNotificationEmail: "moinhomaquinas@gmail.com",
      address:
        "Rua Clarice Silva Carrijo, Qd. C-04, Lt. 1, Residencial Maria Monteiro — Trindade - GO, CEP 75384-618",
      socialLinks: {
        facebook: "https://www.facebook.com/Moinho-M%C3%A1quinas-Ind%C3%BAstria-709886906033767/",
        youtube: "https://www.youtube.com/channel/UCoJiYznfBaYyC9V19Igfk8g",
        instagram: "https://www.instagram.com/moinhomaquinas_/",
      },
    },
    create: {
      tenantId: tenant.id,
      brandName: "Moinho Máquinas",
      tagline:
        "Não apenas vendemos equipamentos, fornecemos soluções em fábricas e máquinas para ração, sal mineral e proteinado.",
      contactEmail: "moinhomaquinas@gmail.com",
      contactPhone: "(62) 3517-9181",
      whatsappNumber: "556235179181",
      leadNotificationEmail: "moinhomaquinas@gmail.com",
      address:
        "Rua Clarice Silva Carrijo, Qd. C-04, Lt. 1, Residencial Maria Monteiro — Trindade - GO, CEP 75384-618",
      socialLinks: {
        facebook: "https://www.facebook.com/Moinho-M%C3%A1quinas-Ind%C3%BAstria-709886906033767/",
        youtube: "https://www.youtube.com/channel/UCoJiYznfBaYyC9V19Igfk8g",
        instagram: "https://www.instagram.com/moinhomaquinas_/",
      },
      allowSearchIndexing: true,
      allowOaiSearchBot: true,
      allowGptBot: false,
      themeKey: "industrial-default",
    },
  });

  const stitchNavItems = [
    { label: "Início", href: "/", position: 0 },
    { label: "Empresa", href: "/empresa", position: 1 },
    { label: "Soluções", href: "/solucoes", position: 2 },
    { label: "Fábricas", href: "/fabricas", position: 3 },
    { label: "Equipamentos", href: "/equipamentos", position: 4 },
    { label: "Projetos", href: "/projetos", position: 5 },
    { label: "Conteúdos", href: "/conteudos", position: 6 },
    { label: "Contato", href: "/contato", position: 7 },
  ];

  const existingHeaderMenu = await prisma.menu.findUnique({
    where: {
      tenantId_key: {
        tenantId: tenant.id,
        key: "header",
      },
    },
    select: { id: true, _count: { select: { items: true } } },
  });

  if (!existingHeaderMenu) {
    await prisma.menu.create({
      data: {
        tenantId: tenant.id,
        key: "header",
        name: "Navegação Principal",
        items: {
          create: stitchNavItems.map((item) => ({
            tenantId: tenant.id,
            ...item,
          })),
        },
      },
    });
  } else if (existingHeaderMenu._count.items <= 5) {
    await prisma.menuItem.deleteMany({
      where: { menuId: existingHeaderMenu.id, tenantId: tenant.id },
    });
    await prisma.menuItem.createMany({
      data: stitchNavItems.map((item) => ({
        tenantId: tenant.id,
        menuId: existingHeaderMenu.id,
        ...item,
      })),
    });
  }

  const stitchPages = [
    {
      title: "Moinho Máquinas — Máquinas de Ração e Sal Mineral",
      slug: "home",
      summary:
        "Não apenas vendemos equipamentos, fornecemos soluções completas para fábricas de ração, sal mineral e proteinado.",
      templateKey: "industrial-landing",
      seoTitle: "Moinho Máquinas — Fábricas e Equipamentos para Ração e Sal Mineral",
      seoDescription:
        "Moinho Máquinas: implantação, ampliação e reestruturação de fábricas de ração, sal mineral e proteinado. Misturadores, moinhos de martelos, elevadores, silos e roscas sem-fim.",
      sections: [
        {
          type: "hero",
          variant: "default",
          data: {
            eyebrow: "Moinho Máquinas · Indústria e Comércio",
            headline: "Não apenas vendemos equipamentos, fornecemos soluções.",
            subheadline:
              "Implantação, ampliação e reestruturação de linhas e fábricas completas para indústrias de Ração, Sal Mineral e Proteinado.",
            imageUrl: "/images/moinho/hero-planta.jpg",
            imageAlt: "Fábrica de ração e sal mineral fabricada pela Moinho Máquinas",
            primaryCta: { label: "Conhecer equipamentos", href: "/equipamentos" },
            secondaryCta: { label: "Solicitar orçamento", href: "/contato" },
          },
        },
        {
          type: "features_grid",
          variant: "default",
          data: {
            heading: "Soluções sob medida para sua indústria agroindustrial.",
            subheading:
              "Projetos personalizados visando resultado, economia e melhor relação custo-benefício do mercado.",
            items: [
              {
                title: "Misturadores Horizontais para Ração e Sal Mineral",
                description:
                  "Projetos personalizados em aço carbono ou aço inox para a necessidade de cada cliente, incluindo misturadores para micro-elementos.",
              },
              {
                title: "Fábricas de Ração, Sal Mineral e Proteinado",
                description:
                  "Fábricas e mini fábricas dimensionadas para atender às necessidades de cada produtor, visando resultado e economia.",
              },
              {
                title: "Equipamentos Individuais e Montagens Agroindustriais",
                description:
                  "Fornecemos também equipamentos individuais, reformas, manutenção e assistência técnica especializada.",
              },
            ],
          },
        },
        {
          type: "image_text",
          variant: "highlight",
          data: {
            heading: "Especializada em Montagens Agroindustriais desde 2009.",
            body: "A Moinho Máquinas é uma empresa sólida no segmento metalúrgico agroindustrial, focada em soluções seguras, práticas e criativas para implantação, ampliação e reestruturação de fábricas de ração, sal mineral e proteinado.",
            imageUrl: "/images/moinho/equipe-engenharia.jpg",
            imageAlt: "Estrutura fabril e fachada da Moinho Máquinas",
            imagePosition: "right",
            cta: { label: "Falar com nossa equipe", href: "/contato" },
          },
        },
        {
          type: "process_steps",
          variant: "timeline",
          data: {
            heading: "Como nossos equipamentos operam em conjunto na sua fábrica.",
            steps: [
              {
                title: "Pré-Limpeza e Moagem de Grãos",
                description:
                  "Pré-limpeza vibratória de grãos e moinhos de martelos para redução granulométrica uniforme.",
              },
              {
                title: "Transporte Helicoidal e Elevadores",
                description:
                  "Roscas sem-fim (chupim), elevadores de canecas e elevadores de sacarias integrando cada etapa.",
              },
              {
                title: "Silos Metálicos e Pesagem",
                description:
                  "Silos metálicos para armazenamento e pré-pesagem com sistemas de pesagem por célula de carga e válvulas dosadoras.",
              },
              {
                title: "Mistura e Ensaque",
                description:
                  "Misturadores verticais, horizontais e inox aliados a balanças ensacadeiras eletrônicas e esteiras transportadoras.",
              },
            ],
          },
        },
        {
          type: "cta",
          variant: "accent",
          data: {
            heading: "Precisa montar, ampliar ou reformar sua fábrica de ração ou sal mineral?",
            description:
              "Entre em contato pelo telefone/WhatsApp (62) 3517-9181 ou solicite um orçamento técnico com nossa equipe.",
            primaryCta: { label: "Solicitar Orçamento", href: "/contato" },
            secondaryCta: { label: "Ver Projetos", href: "/projetos" },
          },
        },
      ],
    },
    {
      title: "Empresa — Moinho Máquinas",
      slug: "empresa",
      summary:
        "Soluções seguras no setor agroindustrial para implantação, ampliação e reestruturação de fábricas de Ração e Sal Mineral.",
      templateKey: "institutional",
      seoTitle: "Quem Somos — Moinho Máquinas Indústria e Comércio",
      seoDescription:
        "Conheça a história, estrutura fabril, missão e valores da Moinho Máquinas, especializada em montagens agroindustriais para ração e sal mineral.",
      sections: [
        {
          type: "hero",
          variant: "default",
          data: {
            eyebrow: "Quem Somos",
            headline: "Moinho Máquinas — Tradição e Soluções Agroindustriais.",
            subheadline:
              "Empresa sólida no segmento metalúrgico que desenvolve soluções seguras na implantação, ampliação e reestruturação de linhas para indústrias de Ração, Sal Mineral e Proteinado.",
            imageUrl: "/images/moinho/equipe-engenharia.jpg",
            imageAlt: "Sede e parque fabril da Moinho Máquinas",
            primaryCta: { label: "Falar com a equipe", href: "/contato" },
          },
        },
        {
          type: "image_text",
          variant: "default",
          data: {
            heading: "Nossa Estrutura Fabril e Engenharia",
            body: "Especializada em Montagens Agroindustriais, contamos com equipe técnica para desenvolvimento e estudo técnico de viabilização e custo-benefício para cada projeto. Nossa fábrica possui estrutura completa com Corte e Dobra, Calandra, Máquinas de Solda, Máquinas de Dobra e Serviço de Usinagem, atuando em equipamentos de aço carbono, aço inox e construção de galpões de estrutura metálica para indústrias de Ração e Sal Mineral.",
            imageUrl: "/images/moinho/silos-fabrica.jpg",
            imageAlt: "Fábrica e silos metálicos instalados pela Moinho Máquinas",
            imagePosition: "right",
            cta: { label: "Conhecer soluções e serviços", href: "/solucoes" },
          },
        },
        {
          type: "features_grid",
          variant: "default",
          data: {
            heading: "Missão, Visão e Valores",
            items: [
              {
                title: "Nossa Missão",
                description:
                  "Desenvolver e produzir equipamentos industriais de forma prática e econômica, visando atender ao desempenho exigido conforme a necessidade de cada cliente.",
              },
              {
                title: "Nossa Visão",
                description:
                  "Ser referência nacional no fornecimento das melhores máquinas e fábricas de ração, sal mineral e proteinado, provendo soluções rápidas e gerando resultados.",
              },
              {
                title: "Nossos Valores",
                description:
                  "Eficiência na fabricação, franqueza contratual, transparência nos negócios, prazos na entrega, qualidade e acabamento, valorização de nossos clientes e pós-venda.",
              },
            ],
          },
        },
        {
          type: "cta",
          variant: "accent",
          data: {
            heading: "Quer conhecer nossa estrutura ou agendar uma visita técnica?",
            description:
              "Atendimento em Trindade e Goiânia - GO para todo o Brasil. Telefone e WhatsApp: (62) 3517-9181.",
            primaryCta: { label: "Entrar em contato", href: "/contato" },
          },
        },
      ],
    },
    {
      title: "Serviços e Soluções — Moinho Máquinas",
      slug: "solucoes",
      summary:
        "Montagem de fábricas de ração e sal mineral, manutenção e reformas de equipamentos, desenvolvimento de processos e assistência técnica.",
      templateKey: "catalog-showcase",
      seoTitle: "Serviços e Soluções — Moinho Máquinas",
      seoDescription:
        "Montagem de fábrica para ração e sal mineral, manutenção, reformas, desenvolvimento de processos industriais e assistência técnica.",
      sections: [
        {
          type: "hero",
          variant: "default",
          data: {
            eyebrow: "Nossos Serviços",
            headline: "Soluções práticas e criativas para sua fábrica.",
            subheadline:
              "Da seleção do equipamento individual à montagem completa de fábricas de ração, sal mineral e proteinado.",
            imageUrl: "/images/moinho/linha-integrada.jpg",
            imageAlt: "Montagem agroindustrial realizada pela Moinho Máquinas",
            primaryCta: { label: "Explorar equipamentos", href: "/equipamentos" },
          },
        },
        {
          type: "features_grid",
          variant: "default",
          data: {
            heading: "Serviços Especializados",
            items: [
              {
                title: "Montagem de Fábricas para Ração e Sal Mineral",
                description:
                  "Implantação, ampliação e reestruturação completa de linhas e galpões metálicos sob medida.",
              },
              {
                title: "Manutenção, Reformas e Assistência Técnica",
                description:
                  "Reformas estruturais de equipamentos, troca de componentes de desgaste e suporte técnico pós-venda.",
              },
              {
                title: "Desenvolvimento de Processos Industriais",
                description:
                  "Estudo técnico de viabilização, layout de produção e otimização de custo-benefício para cada planta.",
              },
            ],
          },
        },
        {
          type: "cta",
          variant: "accent",
          data: {
            heading: "Qual solução melhor atende sua planta hoje?",
            description:
              "Fale com a Moinho Máquinas pelo (62) 3517-9181 ou envie sua demanda pelo formulário.",
            primaryCta: { label: "Solicitar avaliação", href: "/contato" },
          },
        },
      ],
    },
    {
      title: "Fábricas de Ração e Sal Mineral",
      slug: "fabricas",
      summary:
        "As fábricas para ração, sal mineral e proteinado são dimensionadas para atender às necessidades de cada produtor, visando resultado e economia.",
      templateKey: "industrial-landing",
      seoTitle: "Fábricas de Ração e Sal Mineral — Moinho Máquinas",
      seoDescription:
        "Projetos completos de fábricas e mini fábricas de ração, sal mineral e proteinado sob medida com montagem agroindustrial.",
      sections: [
        {
          type: "hero",
          variant: "default",
          data: {
            eyebrow: "Fábricas e Mini Fábricas",
            headline: "Fábricas de Ração, Sal Mineral e Proteinado sob medida.",
            subheadline:
              "Dimensionadas para atender às necessidades de cada produtor, unindo resultado, economia e melhor relação custo-benefício do mercado.",
            imageUrl: "/images/moinho/silos-fabrica.jpg",
            imageAlt: "Fábrica completa de ração e sal mineral Moinho Máquinas",
            primaryCta: { label: "Solicitar projeto", href: "/contato" },
            secondaryCta: { label: "Ver projetos realizados", href: "/projetos" },
          },
        },
        {
          type: "process_steps",
          variant: "timeline",
          data: {
            heading: "Etapas da fábrica de ração e sal mineral",
            steps: [
              {
                title: "Pré-Limpeza e Moagem",
                description:
                  "Pré-limpeza vibratória de grãos e moinho de martelos dimensionado para a vazão da planta.",
              },
              {
                title: "Armazenagem, Pesagem e Transporte",
                description:
                  "Silos metálicos, elevadores de canecas, roscas sem-fim (chupim), válvulas dosadoras e célula de carga.",
              },
              {
                title: "Mistura e Ensaque",
                description:
                  "Misturadores horizontais/verticais (aço carbono ou inox), balanças ensacadeiras eletrônicas e esteiras para sacarias.",
              },
            ],
          },
        },
        {
          type: "features_grid",
          variant: "default",
          data: {
            heading: "Vantagens das fábricas Moinho Máquinas",
            items: [
              {
                title: "Estudo Técnico de Viabilização",
                description:
                  "Dimensionamento personalizado conforme capacidade produtiva, espaço físico e orçamento.",
              },
              {
                title: "Equipamentos em Aço Carbono e Inox",
                description:
                  "Linhas específicas em aço inox para sal mineral e micro-elementos, garantindo durabilidade contra corrosão.",
              },
              {
                title: "Estrutura Metálica e Montagem Completa",
                description:
                  "Fabricação própria de equipamentos e galpões metálicos com acompanhamento técnico e pós-venda.",
              },
            ],
          },
        },
        {
          type: "cta",
          variant: "accent",
          data: {
            heading: "Precisa de uma fábrica ou mini fábrica de ração e sal mineral?",
            description:
              "Converse com nossa equipe técnica pelo (62) 3517-9181 ou solicite orçamento.",
            primaryCta: { label: "Solicitar Orçamento", href: "/contato" },
          },
        },
      ],
    },
  ];

  for (const pageDef of stitchPages) {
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
          createdByUserId: adminUser.id,
          updatedByUserId: adminUser.id,
          sections: {
            create: pageDef.sections.map((sec, idx) => ({
              tenantId: tenant.id,
              type: sec.type,
              schemaVersion: 1,
              position: idx,
              variant: sec.variant,
              isVisible: true,
              data: sec.data,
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
          seoTitle: pageDef.seoTitle,
          seoDescription: pageDef.seoDescription,
          publishedRevisionId: null,
          hasUnpublishedChanges: false,
          updatedByUserId: adminUser.id,
        },
      });
      await prisma.pageSection.deleteMany({
        where: { pageId: existing.id, tenantId: tenant.id },
      });
      await prisma.pageSection.createMany({
        data: pageDef.sections.map((sec, idx) => ({
          tenantId: tenant.id,
          pageId: existing.id,
          type: sec.type,
          schemaVersion: 1,
          position: idx,
          variant: sec.variant,
          isVisible: true,
          data: sec.data,
        })),
      });
    }
  }

  // Seed categories & Stitch equipment catalog
  const categorySeeds = [
    { name: "Moinhos", slug: "moinhos", position: 0 },
    { name: "Misturadores", slug: "misturadores", position: 1 },
    { name: "Transporte e Silos", slug: "transporte-e-silos", position: 2 },
  ];

  const catIdBySlug = new Map<string, string>();
  for (const cat of categorySeeds) {
    const upsertedCat = await prisma.productCategory.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: cat.slug } },
      update: {},
      create: {
        tenantId: tenant.id,
        name: cat.name,
        slug: cat.slug,
        position: cat.position,
      },
      select: { id: true, slug: true },
    });
    catIdBySlug.set(upsertedCat.slug, upsertedCat.id);
  }

  const productSeeds = [
    {
      name: "Moinho de Martelos para Grãos",
      slug: "moinho-de-martelos-mm-500",
      categorySlug: "moinhos",
      summary:
        "Moinho de martelos robusto para moagem de grãos em fábricas de ração, sal mineral e proteinado.",
      descriptionSanitized:
        "<p>Os Moinhos de Martelos da Moinho Máquinas são fabricados sob medida para indústrias de ração e nutrição animal, oferecendo alta eficiência na moagem de grãos com fácil acesso para inspeção e troca de peneiras.</p>",
      application: "Moagem de milho, grãos, farelos e matérias-primas para fábricas de ração.",
      highlights: [
        "Câmara de moagem reforçada em aço carbono",
        "Acesso rápido para manutenção e troca de peneiras",
        "Compatível com pré-limpeza vibratória e exaustão",
      ],
      specifications: [
        { label: "Aplicação", value: "Fábricas de ração e grãos" },
        { label: "Acionamento", value: "Motorização trifásica dimensionada por projeto" },
        { label: "Construção", value: "Aço carbono reforçado" },
      ],
    },
    {
      name: "Misturador Horizontal para Ração e Sal Mineral",
      slug: "misturador-horizontal-mh-1000",
      categorySlug: "misturadores",
      summary:
        "Misturadores horizontais e verticais em aço carbono ou aço inox para ração, sal mineral e micro-elementos.",
      descriptionSanitized:
        "<p>Os Misturadores Horizontais da Moinho Máquinas são projetados de forma personalizada para a necessidade de cada cliente, disponíveis em aço carbono para rações e em aço inoxidável para sal mineral e micro-elementos.</p>",
      application: "Homogeneização de ração, sal mineral, proteinado e micro-elementos.",
      highlights: [
        "Disponível em aço carbono ou aço inoxidável (sal mineral e micro-elementos)",
        "Projetos personalizados conforme a batelada do cliente",
        "Opções vertical, horizontal, em Y e com depósito",
      ],
      specifications: [
        { label: "Versões", value: "Horizontal, Vertical, em Y e Inox para Micro-elementos" },
        { label: "Material construtivo", value: "Aço carbono ou Aço Inox" },
      ],
    },
    {
      name: "Transportador Helicoidal (Rosca Sem-Fim / Chupim)",
      slug: "rosca-transportadora-helicoidal",
      categorySlug: "transporte-e-silos",
      summary:
        "Transportadores helicoidais (chupim), roscas sem-fim, elevadores de canecas e esteiras para sacarias.",
      descriptionSanitized:
        "<p>Transportadores helicoidais (rosca sem-fim / chupim) dimensionados sob medida em comprimento, diâmetro e inclinação para integrar moinhos, silos metálicos, misturadores e ensacadeiras em linha fechada.</p>",
      application: "Transporte de grãos, ração farelada, sal mineral e insumos agroindustriais.",
      highlights: [
        "Configuração tubular (chupim) ou em calha transportadora",
        "Integração direta com elevadores de canecas e silos",
        "Construção em aço carbono ou inox conforme produto",
      ],
      specifications: [
        {
          label: "Linha de transporte",
          value: "Rosca sem-fim, calhas, elevadores de canecas e esteiras (Dallas)",
        },
      ],
    },
    {
      name: "Silo Metálico para Armazenamento e Pré-Pesagem",
      slug: "silo-pulmao-conico",
      categorySlug: "transporte-e-silos",
      summary:
        "Silos metálicos para armazenamento, ensaque, comedouros e pré-pesagem com célula de carga e válvulas dosadoras.",
      descriptionSanitized:
        "<p>Silos metálicos fabricados sob projeto pela Moinho Máquinas para armazenamento de ração, ensaque, pré-pesagem com sistemas de célula de carga e descarga controlada via válvulas dosadoras volumétricas helicoidais.</p>",
      application: "Armazenamento, ensaque e pré-pesagem em fábricas de ração e sal mineral.",
      highlights: [
        "Integração com sistemas de pesagem por célula de carga",
        "Compatível com válvulas dosadoras e balanças ensacadeiras eletrônicas",
        "Fabricação própria em estrutura metálica reforçada",
      ],
      specifications: [
        { label: "Aplicação", value: "Armazenamento, ensaque, pré-pesagem e suporte para Big Bag" },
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

  // Seed Project Cases
  const projectSeeds = [
    {
      title: "Fábrica Completa de Ração e Sal Mineral",
      slug: "unidade-integrada-moagem-silo-mistura",
      clientSector: "Fábrica de Ração e Sal Mineral",
      summary:
        "Implantação completa integrando pré-limpeza vibratória, moinho de martelos, elevador de canecas, roscas sem-fim, silos metálicos e misturador horizontal.",
    },
    {
      title: "Ampliação de Silos Metálicos e Transporte de Grãos",
      slug: "bateria-silos-transporte-graos",
      clientSector: "Agroindústria",
      summary:
        "Sistema de silos metálicos para armazenamento e pré-pesagem com célula de carga e transporte helicoidal integrado.",
    },
    {
      title: "Linha em Aço Inox para Sal Mineral e Proteinado",
      slug: "planta-sanitaria-dosagem-armazenagem",
      clientSector: "Sal Mineral e Micro-elementos",
      summary:
        "Misturadores horizontais em aço inox, dosadora volumétrica helicoidal e balanças ensacadeiras eletrônicas para sal mineral e proteinado.",
    },
    {
      title: "Mini Fábrica de Ração com Galpão Metálico",
      slug: "estacao-moagem-fina-ciclone",
      clientSector: "Nutrição Animal",
      summary:
        "Projeto compacto sob medida incluindo fabricação de equipamentos e estrutura metálica para atendimento direto ao produtor.",
    },
  ];

  for (const proj of projectSeeds) {
    await prisma.projectCase.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: proj.slug } },
      update: {
        title: proj.title,
        clientSector: proj.clientSector,
        summary: proj.summary,
      },
      create: {
        tenantId: tenant.id,
        title: proj.title,
        slug: proj.slug,
        clientSector: proj.clientSector,
        summary: proj.summary,
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
  }

  // Seed Stitch Technical Articles
  const articleSeeds = [
    {
      title:
        "Como escolher a peneira ideal para moinhos de martelos e reduzir o consumo de energia",
      slug: "como-escolher-a-peneira-ideal-para-moinhos-de-martelos",
      excerpt:
        "Entenda a relação entre área aberta da peneira, exaustão por ciclone e estabilidade granulométrica na operação industrial.",
      bodySanitized:
        "<h2>1. Relação entre área aberta e vazão</h2><p>O dimensionamento correto da furação e da área útil da peneira evita recirculação excessiva dentro da câmara de moagem, preservando a capacidade nominal e reduzindo aquecimento.</p><h2>2. Papel da exaustão por ciclone</h2><p>Uma exaustão balanceada auxilia na passagem rápida das partículas já reduzidas, contribuindo para menor consumo específico de energia.</p><h2>3. Acesso rápido para troca de peneiras</h2><p>Inspeções periódicas de desgaste nos furos mantêm a padronização do produto final e reduzem paradas não programadas.</p>",
    },
    {
      title: "Tempo de batelada e coeficiente de variação em misturadores horizontais",
      slug: "tempo-batelada-coeficiente-variacao-misturadores-horizontais",
      excerpt:
        "Boas práticas para validar homogeneidade, ordem de adição de ingredientes e controle do tempo de ciclo.",
      bodySanitized:
        "<p>O ajuste correto do tempo de mistura garante homogeneidade consistente entre lotes sem provocar segregação de partículas ou consumo desnecessário de energia.</p>",
    },
    {
      title: "Checklist de manutenção preventiva para roscas transportadoras e mancais",
      slug: "checklist-manutencao-preventiva-roscas-transportadoras-mancais",
      excerpt:
        "Pontos críticos de inspeção para ampliar a vida útil de conjuntos helicoidais, vedações e rolamentos.",
      bodySanitized:
        "<p>Verificações periódicas de alinhamento, folga de helicoide, lubrificação de mancais e vedação de bocas de inspeção evitam paradas inesperadas na linha produtiva.</p>",
    },
  ];

  for (const art of articleSeeds) {
    const existingArt = await prisma.article.findUnique({
      where: { tenantId_slug: { tenantId: tenant.id, slug: art.slug } },
      select: { id: true },
    });
    if (!existingArt) {
      await prisma.article.create({
        data: {
          tenantId: tenant.id,
          title: art.title,
          slug: art.slug,
          excerpt: art.excerpt,
          bodySanitized: art.bodySanitized,
          status: "PUBLISHED",
          publishedAt: new Date(),
          authorUserId: adminUser.id,
        },
      });
    }
  }

  // Seed company tenant: moinhomaquinas (accessible via /moinhomaquinas or subdomain)
  const companyTenant = await prisma.tenant.upsert({
    where: { slug: "moinhomaquinas" },
    update: {
      name: "Moinho Máquinas",
      status: "ACTIVE",
      planKey: "starter",
      allowCustomDomains: true,
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
    },
    create: {
      name: "Moinho Máquinas",
      slug: "moinhomaquinas",
      status: "ACTIVE",
      planKey: "starter",
      allowCustomDomains: true,
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
    },
    select: { id: true, slug: true, name: true },
  });

  await prisma.siteSetting.upsert({
    where: { tenantId: companyTenant.id },
    update: {
      brandName: "Moinho Máquinas",
      tagline:
        "Soluções em fábricas e máquinas para ração, sal mineral e proteinado.",
      contactEmail: "moinhomaquinas@gmail.com",
    },
    create: {
      tenantId: companyTenant.id,
      brandName: "Moinho Máquinas",
      tagline:
        "Soluções em fábricas e máquinas para ração, sal mineral e proteinado.",
      contactEmail: "moinhomaquinas@gmail.com",
    },
  });

  const companyRoles = new Map<string, string>();
  for (const roleDef of SYSTEM_ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: {
        tenantId_key: {
          tenantId: companyTenant.id,
          key: roleDef.key,
        },
      },
      update: {
        name: roleDef.name,
        description: roleDef.description,
        isSystem: true,
      },
      create: {
        tenantId: companyTenant.id,
        key: roleDef.key,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: true,
      },
      select: { id: true, key: true },
    });
    companyRoles.set(role.key, role.id);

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

  const companyAdminRoleId = companyRoles.get("TENANT_ADMIN");
  if (!companyAdminRoleId) {
    throw new Error("TENANT_ADMIN role for moinhomaquinas was not seeded.");
  }

  const companyAdminUser = await prisma.user.upsert({
    where: { email: "admin@moinhomaquinas.com.br" },
    update: {
      name: "Admin Moinho Máquinas",
      passwordHash: defaultPasswordHash,
      isActive: true,
      isPlatformAdmin: false,
    },
    create: {
      email: "admin@moinhomaquinas.com.br",
      name: "Admin Moinho Máquinas",
      passwordHash: defaultPasswordHash,
      isActive: true,
      isPlatformAdmin: false,
    },
    select: { id: true, email: true },
  });

  await prisma.membership.upsert({
    where: {
      userId_tenantId: {
        userId: companyAdminUser.id,
        tenantId: companyTenant.id,
      },
    },
    update: {
      roleId: companyAdminRoleId,
      status: "ACTIVE",
    },
    create: {
      userId: companyAdminUser.id,
      tenantId: companyTenant.id,
      roleId: companyAdminRoleId,
      status: "ACTIVE",
    },
  });

  await prisma.membership.upsert({
    where: {
      userId_tenantId: {
        userId: adminUser.id,
        tenantId: companyTenant.id,
      },
    },
    update: {
      roleId: companyAdminRoleId,
      status: "ACTIVE",
    },
    create: {
      userId: adminUser.id,
      tenantId: companyTenant.id,
      roleId: companyAdminRoleId,
      status: "ACTIVE",
    },
  });

  const existingCompanyHome = await prisma.page.findUnique({
    where: { tenantId_slug: { tenantId: companyTenant.id, slug: "home" } },
    select: { id: true },
  });

  if (!existingCompanyHome) {
    const now = new Date();
    const companyHome = await prisma.page.create({
      data: {
        tenantId: companyTenant.id,
        title: "Início",
        slug: "home",
        summary: "Página inicial oficial de Moinho Máquinas.",
        templateKey: "default",
        status: "PUBLISHED",
        publishedAt: now,
        createdByUserId: companyAdminUser.id,
        updatedByUserId: companyAdminUser.id,
      },
      select: { id: true, title: true, slug: true, summary: true, templateKey: true },
    });

    const heroSec = await prisma.pageSection.create({
      data: {
        tenantId: companyTenant.id,
        pageId: companyHome.id,
        type: "hero",
        position: 0,
        variant: "default",
        isVisible: true,
        data: {
          eyebrow: "Site Oficial",
          headline: "Moinho Máquinas",
          subheadline:
            "Soluções em fábricas e máquinas para ração, sal mineral e proteinado. Configure este site pelo painel administrativo.",
          primaryCta: { label: "Equipamentos", href: "/equipamentos" },
          secondaryCta: { label: "Contato", href: "/contato" },
        },
      },
      select: { id: true, type: true, variant: true, isVisible: true, data: true },
    });

    const rev = await prisma.pageRevision.create({
      data: {
        tenantId: companyTenant.id,
        pageId: companyHome.id,
        version: 1,
        title: companyHome.title,
        slug: companyHome.slug,
        summary: companyHome.summary,
        templateKey: companyHome.templateKey,
        status: "PUBLISHED",
        snapshot: {
          meta: {
            title: companyHome.title,
            slug: companyHome.slug,
            summary: companyHome.summary,
            templateKey: companyHome.templateKey,
          },
          sections: [heroSec],
        } as unknown as Prisma.InputJsonValue,
        createdByUserId: companyAdminUser.id,
      },
      select: { id: true },
    });

    await prisma.page.update({
      where: { id: companyHome.id },
      data: { publishedRevisionId: rev.id, hasUnpublishedChanges: false },
    });
  }

  console.log(
    `Seed concluído: host=${primaryHost}, tenants=[${tenant.slug}, ${companyTenant.slug}], users=[${adminUser.email}, editor@moinho.local, comercial@moinho.local, ${companyAdminUser.email}]`,
  );
}

main()
  .catch((error) => {
    console.error("Erro ao executar seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
