import { Prisma } from "@prisma/client";
import { z } from "zod";
import { AppDomainError } from "@/lib/http/route-errors";
import { prisma } from "@/lib/prisma";
import { isSafeHref } from "@/lib/security/sanitize";
import { recordAuditLog } from "@/modules/audit/service";
import type { PlatformAuthContext } from "@/modules/auth/types";
import { listActivePublicPlans, type PlatformPlanView } from "@/modules/plans/service";
import {
  getPlatformSettings,
  PLATFORM_SETTING_ID,
  type PlatformSettingsView,
} from "@/modules/platform/service";
import {
  SAAS_FAQ_ITEMS,
  SAAS_FEATURES,
  SAAS_HERO_PILLARS,
  SAAS_ONBOARDING_STEPS,
  SAAS_ROUTING_MODES,
  SAAS_SHOWCASE_LINKS,
} from "@/modules/saas/landing-content";

const safeLinkSchema = z
  .string()
  .trim()
  .min(1, "Link obrigatório.")
  .max(300)
  .refine((val) => val.startsWith("#") || isSafeHref(val), "Link inválido.");

export const landingContentSchema = z.object({
  hero: z.object({
    eyebrow: z.string().trim().min(2).max(120),
    title: z.string().trim().min(4).max(200),
    subtitle: z.string().trim().min(10).max(600),
    primaryCtaLabel: z.string().trim().min(2).max(80),
    secondaryCtaLabel: z.string().trim().min(2).max(80),
    secondaryCtaHref: safeLinkSchema,
    pillars: z.array(z.string().trim().min(2).max(200)).min(1).max(8),
  }),
  featuresSection: z.object({
    eyebrow: z.string().trim().min(2).max(100),
    title: z.string().trim().min(4).max(200),
    subtitle: z.string().trim().min(10).max(500),
    items: z
      .array(
        z.object({
          code: z.string().trim().min(1).max(12),
          title: z.string().trim().min(2).max(120),
          summary: z.string().trim().min(4).max(400),
          highlights: z.array(z.string().trim().min(2).max(200)).min(1).max(8),
        }),
      )
      .min(1)
      .max(12),
  }),
  showcaseSection: z.object({
    eyebrow: z.string().trim().min(2).max(100),
    title: z.string().trim().min(4).max(200),
    subtitle: z.string().trim().min(10).max(500),
    ctaLabel: z.string().trim().min(2).max(80),
    ctaHref: safeLinkSchema,
    links: z
      .array(
        z.object({
          tag: z.string().trim().min(1).max(60),
          label: z.string().trim().min(2).max(120),
          description: z.string().trim().min(4).max(300),
          href: safeLinkSchema,
        }),
      )
      .min(1)
      .max(8),
    routingEyebrow: z.string().trim().min(2).max(100),
    routingTitle: z.string().trim().min(4).max(200),
    routingModes: z
      .array(
        z.object({
          badge: z.string().trim().min(2).max(80),
          title: z.string().trim().min(2).max(100),
          example: z.string().trim().min(2).max(140),
          description: z.string().trim().min(4).max(320),
        }),
      )
      .min(1)
      .max(6),
  }),
  howItWorksSection: z.object({
    eyebrow: z.string().trim().min(2).max(100),
    title: z.string().trim().min(4).max(200),
    steps: z
      .array(
        z.object({
          step: z.string().trim().min(1).max(12),
          title: z.string().trim().min(2).max(120),
          description: z.string().trim().min(4).max(360),
        }),
      )
      .min(1)
      .max(6),
  }),
  plansSection: z.object({
    eyebrow: z.string().trim().min(2).max(100),
    title: z.string().trim().min(4).max(200),
    subtitle: z.string().trim().min(10).max(500),
  }),
  faqSection: z.object({
    eyebrow: z.string().trim().min(2).max(100),
    title: z.string().trim().min(4).max(200),
    items: z
      .array(
        z.object({
          question: z.string().trim().min(4).max(240),
          answer: z.string().trim().min(6).max(800),
        }),
      )
      .min(1)
      .max(20),
  }),
  footer: z.object({
    description: z.string().trim().min(6).max(400),
  }),
});

export type SaasLandingContent = z.infer<typeof landingContentSchema>;

export function getDefaultSaasLandingContent(): SaasLandingContent {
  return {
    hero: {
      eyebrow: "Plataforma SaaS Multi-Tenant B2B",
      title: "Seu site industrial e catálogo técnico B2B no ar com domínio próprio e SEO nativo",
      subtitle:
        "Gerencie páginas com Page Builder visual, catálogo técnico sob consulta, cases, artigos, leads com LGPD e aceleração com IA — tudo em um painel multi-tenant seguro e rápido.",
      primaryCtaLabel: "Agendar Demonstração",
      secondaryCtaLabel: "Ver Demo ao Vivo",
      secondaryCtaHref: "/moinhomaquinas",
      pillars: [...SAAS_HERO_PILLARS],
    },
    featuresSection: {
      eyebrow: "Recursos da Plataforma",
      title: "Tudo o que sua operação B2B precisa para publicar, ranquear e gerar orçamentos",
      subtitle:
        "Cada módulo do MoinhoCMS foi construído especificamente para empresas e indústrias que vendem soluções técnicas sob consulta — sem remendos de plugins nem dependência de terceiros para edições do dia a dia.",
      items: SAAS_FEATURES.map((f) => ({ ...f, highlights: [...f.highlights] })),
    },
    showcaseSection: {
      eyebrow: "Vitrine Real em Produção",
      title: "Navegue agora pelo site da Moinho Máquinas rodando dentro do MoinhoCMS",
      subtitle:
        "Em vez de telas estáticas, teste uma operação industrial completa rodando na própria arquitetura multi-tenant da plataforma, com páginas do Page Builder, catálogo técnico, cases e formulário de orçamento.",
      ctaLabel: "Abrir Site Demonstrativo →",
      ctaHref: "/moinhomaquinas",
      links: SAAS_SHOWCASE_LINKS.map((l) => ({ ...l })),
      routingEyebrow: "Roteamento Multi-Tenant Híbrido",
      routingTitle: "Evolua do endereço imediato para o domínio próprio sem refazer o site",
      routingModes: SAAS_ROUTING_MODES.map((m) => ({ ...m })),
    },
    howItWorksSection: {
      eyebrow: "Como Funciona",
      title: "Do provisionamento ao domínio próprio em 3 passos diretos",
      steps: SAAS_ONBOARDING_STEPS.map((s) => ({ ...s })),
    },
    plansSection: {
      eyebrow: "Formatos de Implantação",
      title: "Planos estruturados sob consulta para cada estágio da operação",
      subtitle:
        "Sem checkout genérico ou surpresa de plugins. Cada formato é apresentado em demonstração técnica e provisionado no Backoffice sob medida para sua equipe.",
    },
    faqSection: {
      eyebrow: "Perguntas Frequentes",
      title: "Dúvidas técnicas e comerciais sobre o MoinhoCMS",
      items: SAAS_FAQ_ITEMS.map((item) => ({ ...item })),
    },
    footer: {
      description:
        "Plataforma SaaS CMS multi-tenant desenvolvida para sites institucionais e catálogos técnicos B2B com domínio próprio, SEO técnico e governança editorial.",
    },
  };
}

/**
 * Safely parses stored landing JSON with full fallback to factory defaults.
 */
export function resolveSaasLandingContent(raw: unknown): SaasLandingContent {
  const defaults = getDefaultSaasLandingContent();
  if (!raw || typeof raw !== "object") {
    return defaults;
  }

  const parsed = landingContentSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }

  return defaults;
}

export interface PublicSaasLandingData {
  platform: PlatformSettingsView;
  content: SaasLandingContent;
  plans: PlatformPlanView[];
}

/**
 * Loads platform theme, landing copy, and active plans for the SaaS root page.
 */
export async function getPublicSaasLandingData(): Promise<PublicSaasLandingData> {
  const [platform, plans] = await Promise.all([getPlatformSettings(), listActivePublicPlans()]);
  const content = resolveSaasLandingContent(platform.landingContentJson);
  return {
    platform,
    content,
    plans,
  };
}

export async function getBackofficeLandingConfig() {
  const platform = await getPlatformSettings();
  const isCustomized =
    platform.landingContentJson !== null && platform.landingContentJson !== undefined;
  return {
    content: resolveSaasLandingContent(platform.landingContentJson),
    isCustomized,
  };
}

/**
 * Persists edited SaaS landing page copy into PlatformSetting (Super Admin only).
 */
export async function updateSaasLandingContent(
  ctx: PlatformAuthContext,
  rawInput: unknown,
  ipAddress?: string | null,
) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  const parsed = landingContentSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppDomainError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Conteúdo inválido para a landing page.",
      400,
    );
  }

  await prisma.platformSetting.upsert({
    where: { id: PLATFORM_SETTING_ID },
    update: {
      landingContentJson: parsed.data as unknown as Prisma.InputJsonValue,
    },
    create: {
      id: PLATFORM_SETTING_ID,
      landingContentJson: parsed.data as unknown as Prisma.InputJsonValue,
    },
    select: { id: true },
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.landing.update",
    resource: "platform_setting",
    resourceId: PLATFORM_SETTING_ID,
    ipAddress: ipAddress ?? null,
    metadata: {
      heroTitle: parsed.data.hero.title,
      faqCount: parsed.data.faqSection.items.length,
    },
  });

  return {
    content: parsed.data,
    isCustomized: true,
  };
}

/**
 * Restores factory default SaaS landing copy by clearing landingContentJson.
 */
export async function resetSaasLandingContent(ctx: PlatformAuthContext, ipAddress?: string | null) {
  if (!ctx.isPlatformAdmin) {
    throw new AppDomainError("FORBIDDEN", "Acesso restrito ao Super Admin da plataforma.", 403);
  }

  await prisma.platformSetting.upsert({
    where: { id: PLATFORM_SETTING_ID },
    update: {
      landingContentJson: Prisma.DbNull,
    },
    create: {
      id: PLATFORM_SETTING_ID,
    },
    select: { id: true },
  });

  await recordAuditLog({
    tenantId: null,
    actorUserId: ctx.userId,
    action: "backoffice.landing.reset",
    resource: "platform_setting",
    resourceId: PLATFORM_SETTING_ID,
    ipAddress: ipAddress ?? null,
  });

  return {
    content: getDefaultSaasLandingContent(),
    isCustomized: false,
  };
}
