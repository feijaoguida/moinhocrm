import type { CSSProperties } from "react";
import { SaasFaq } from "@/components/saas/saas-faq";
import { SaasFeatures } from "@/components/saas/saas-features";
import { SaasFooter } from "@/components/saas/saas-footer";
import { SaasHeader } from "@/components/saas/saas-header";
import { SaasHero } from "@/components/saas/saas-hero";
import { SaasHowItWorks } from "@/components/saas/saas-how-it-works";
import { SaasLeadForm } from "@/components/saas/saas-lead-form";
import { SaasPlansOverview } from "@/components/saas/saas-plans-overview";
import { SaasShowcase } from "@/components/saas/saas-showcase";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getDefaultPlatformPlans } from "@/modules/plans/service";
import { buildDefaultPlatformSettingsView } from "@/modules/platform/service";
import {
  buildSaasFaqJsonLd,
  buildSaasOrganizationJsonLd,
  buildSaasSoftwareJsonLd,
} from "@/modules/saas/landing-content";
import {
  getDefaultSaasLandingContent,
  type PublicSaasLandingData,
} from "@/modules/saas/landing-service";

export function SaasLandingPage({
  baseOrigin,
  initialPlan,
  landingData,
}: {
  baseOrigin: string;
  initialPlan?: string | null;
  landingData?: PublicSaasLandingData;
}) {
  const platform = landingData?.platform ?? buildDefaultPlatformSettingsView();
  const content = landingData?.content ?? getDefaultSaasLandingContent();
  const plans = landingData?.plans ?? getDefaultPlatformPlans();

  return (
    <div
      data-platform-landing="true"
      style={platform.themeCssVars as CSSProperties}
      className="flex min-h-screen flex-col bg-[var(--theme-surface,#FFFFFF)] text-[var(--theme-on-surface,#241F21)]"
    >
      <JsonLdScript
        data={buildSaasOrganizationJsonLd(baseOrigin, {
          brandName: platform.brandName,
          description: platform.tagline ?? undefined,
        })}
      />
      <JsonLdScript
        data={buildSaasSoftwareJsonLd(baseOrigin, {
          brandName: platform.brandName,
          description: platform.tagline ?? undefined,
          pillars: content.hero.pillars,
        })}
      />
      <JsonLdScript data={buildSaasFaqJsonLd(content.faqSection.items)} />

      <SaasHeader brandName={platform.brandName} />

      <main className="flex-1">
        <SaasHero hero={content.hero} />
        <SaasFeatures section={content.featuresSection} />
        <SaasShowcase section={content.showcaseSection} />
        <SaasHowItWorks section={content.howItWorksSection} />
        <SaasPlansOverview plans={plans} section={content.plansSection} />

        <section
          id="demonstracao"
          className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-primary,#241F21)] py-16 text-[var(--theme-on-primary,#FFFFFF)] lg:py-24"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 lg:grid-cols-12 lg:items-start lg:px-6">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#F58321)]">
                Demonstração Comercial
              </p>
              <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--theme-on-primary,#FFFFFF)] sm:text-4xl">
                Coloque o site e catálogo da sua empresa no {platform.brandName}
              </h2>
              <p className="text-sm leading-relaxed text-white/80">
                Informe os dados da sua empresa e o perfil de implantação desejado. Nossa equipe
                agendará uma apresentação prática do painel administrativo, do Page Builder e do
                processo de publicação em domínio próprio.
              </p>
              <div className="space-y-2 rounded-lg border border-white/15 bg-[var(--theme-primary-container,#2E282A)] p-4 text-xs text-white/80">
                <p className="font-semibold uppercase tracking-wide text-[var(--theme-action,#F58321)]">
                  O que você recebe na demonstração
                </p>
                <p>• Tour ao vivo pelo Page Builder, catálogo técnico e Copiloto IA</p>
                <p>• Avaliação do seu domínio atual e plano de migração com redirects 301</p>
                <p>• Proposta sob medida para o escopo da sua operação</p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <SaasLeadForm
                initialPlan={initialPlan}
                plans={plans}
                brandName={platform.brandName}
              />
            </div>
          </div>
        </section>

        <SaasFaq section={content.faqSection} />
      </main>

      <SaasFooter brandName={platform.brandName} description={content.footer.description} />
    </div>
  );
}
