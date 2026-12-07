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
      eyebrow: "Criação e gestão de websites",
      title: "Seu site profissional. Com autonomia para evoluir.",
      subtitle:
        "Crie, publique e gerencie o site da sua empresa em uma plataforma completa, com ferramentas visuais, gestão de conteúdos, catálogo de produtos, SEO técnico e inteligência artificial.",
      primaryCtaLabel: "Solicitar demonstração",
      secondaryCtaLabel: "Ver demo ao vivo",
      secondaryCtaHref: "/moinhomaquinas",
      pillars: [...SAAS_HERO_PILLARS],
    },
    featuresSection: {
      eyebrow: "Sua empresa no controle",
      title: "Sete pilares para construir e administrar sua presença digital",
      subtitle:
        "Com a RKSpace, você centraliza a criação e a administração do seu website em um único ambiente. Organize páginas, apresente produtos, publique conteúdos e receba oportunidades comerciais com autonomia.",
      items: SAAS_FEATURES.map((f) => ({ ...f, highlights: [...f.highlights] })),
    },
    showcaseSection: {
      eyebrow: "Vitrine Real em Produção",
      title: "Explore sites reais operando com identidades próprias dentro da RKSpace",
      subtitle:
        "Cada empresa possui seu próprio espaço digital, com cores, tipografia, páginas, catálogo e domínio independentes rodando na mesma infraestrutura gerenciada.",
      ctaLabel: "Abrir demo ao vivo →",
      ctaHref: "/moinhomaquinas",
      links: SAAS_SHOWCASE_LINKS.map((l) => ({ ...l })),
      routingEyebrow: "Seu espaço digital, sua identidade",
      routingTitle: "Do espaço imediato na plataforma ao domínio próprio da sua marca",
      routingModes: SAAS_ROUTING_MODES.map((m) => ({ ...m })),
    },
    howItWorksSection: {
      eyebrow: "Da criação à publicação",
      title: "Como funciona a RKSpace em 4 passos diretos",
      steps: SAAS_ONBOARDING_STEPS.map((s) => ({ ...s })),
    },
    plansSection: {
      eyebrow: "Planos e implantação",
      title: "Formatos preparados para acompanhar o crescimento do seu negócio",
      subtitle:
        "Cada empresa recebe um espaço próprio configurado conforme o estágio da operação, com demonstração guiada e implantação assistida.",
    },
    faqSection: {
      eyebrow: "Perguntas frequentes",
      title: "Dúvidas técnicas e comerciais sobre a RKSpace",
      items: SAAS_FAQ_ITEMS.map((item) => ({ ...item })),
    },
    footer: {
      description:
        "Seu negócio. Seu espaço digital. Plataforma SaaS completa para construir, administrar e evoluir a presença digital da sua empresa com autonomia.",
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
