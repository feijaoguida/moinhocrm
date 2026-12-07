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
  SAAS_BUSINESS_SEGMENTS,
  SAAS_TECH_ADVANTAGES,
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
      data-theme={platform.themeKey}
      style={platform.themeCssVars as CSSProperties}
      className="flex min-h-screen flex-col bg-[var(--theme-surface,#FFFFFF)] text-[var(--theme-on-surface,#11182E)]"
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

      <SaasHeader brandName={platform.brandName} logoUrl={platform.logoUrl} />

      <main className="flex-1">
        <SaasHero hero={content.hero} />

        {/* Posicionamento Institucional RKSpace */}
        <section
          id="plataforma"
          className="border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] py-16 lg:py-20"
        >
          <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-12 lg:items-center lg:px-6">
            <div className="space-y-4 lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#2563EB)]">
                Seu negócio. Seu espaço digital.
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--theme-on-surface,#11182E)] sm:text-4xl">
                Mais que um site. Uma plataforma para o seu negócio.
              </h2>
              <p className="text-base leading-relaxed text-[var(--theme-text-secondary,#475569)]">
                Sua presença digital precisa acompanhar o crescimento da sua empresa. Com a{" "}
                <strong className="text-[var(--theme-on-surface,#11182E)]">
                  {platform.brandName}
                </strong>
                , você centraliza a criação e a administração do seu website em um único ambiente.
                Organize páginas, apresente produtos, publique conteúdos e receba oportunidades
                comerciais com autonomia e organização.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface-alt,#F5F7FB)] p-6">
                <p className="font-display text-2xl font-bold text-[var(--theme-on-surface,#11182E)]">
                  Crie. Gerencie. Evolua.
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--theme-text-secondary,#475569)]">
                  Um ambiente digital completo, no qual cada empresa tem seu próprio espaço para
                  administrar seu site, conteúdos, produtos e contatos comerciais.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {["Identidade", "Tecnologia", "Autonomia"].map((pill) => (
                    <span
                      key={pill}
                      className="rounded-full border border-[var(--theme-outline,#DCE3F1)] bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--theme-action,#2563EB)]"
                    >
                      {pill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <SaasFeatures section={content.featuresSection} />

        {/* Para quem é & Tecnologia */}
        <section
          id="para-quem-e"
          className="border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] py-16 lg:py-24"
        >
          <div className="mx-auto grid max-w-7xl gap-8 px-4 lg:grid-cols-12 lg:px-6">
            <div className="space-y-5 rounded-2xl border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface-alt,#F5F7FB)]/70 p-7 lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#2563EB)]">
                Para diferentes tipos de negócio
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--theme-on-surface,#11182E)] sm:text-3xl">
                Seu espaço digital, sua identidade
              </h2>
              <p className="text-sm leading-relaxed text-[var(--theme-text-secondary,#475569)]">
                Cada empresa tem sua própria identidade. Personalize cores, tipografia, imagens,
                menus, páginas e estrutura visual, conecte seu domínio próprio e atenda diversas
                frentes digitais:
              </p>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {SAAS_BUSINESS_SEGMENTS.map((segment) => (
                  <li
                    key={segment}
                    className="flex items-center gap-2 rounded-lg border border-[var(--theme-outline,#DCE3F1)] bg-white px-3.5 py-2.5 text-xs font-semibold text-[var(--theme-on-surface,#11182E)]"
                  >
                    <span className="text-[var(--theme-action,#2563EB)]" aria-hidden="true">
                      ▸
                    </span>
                    <span>{segment}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-5 rounded-2xl border border-white/10 bg-[var(--theme-primary,#11182E)] p-7 text-[var(--theme-on-primary,#FFFFFF)] lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-cyan,#22C6D8)]">
                Tecnologia para trabalhar a favor da sua empresa
              </p>
              <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Sua empresa merece uma presença digital melhor
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Uma plataforma organizada para simplificar a administração, manter o controle dos
                conteúdos e oferecer uma experiência profissional aos seus visitantes.
              </p>
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {SAAS_TECH_ADVANTAGES.map((adv) => (
                  <li
                    key={adv}
                    className="flex items-center gap-2 rounded-lg border border-white/10 bg-[var(--theme-primary-container,#1B2547)] px-3.5 py-2.5 text-xs font-medium text-slate-100"
                  >
                    <span className="text-[var(--theme-cyan,#22C6D8)]" aria-hidden="true">
                      ✓
                    </span>
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <SaasShowcase section={content.showcaseSection} />
        <SaasHowItWorks section={content.howItWorksSection} />
        <SaasPlansOverview plans={plans} section={content.plansSection} />

        <section
          id="demonstracao"
          className="border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-primary,#11182E)] py-16 text-[var(--theme-on-primary,#FFFFFF)] lg:py-24"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 lg:grid-cols-12 lg:items-start lg:px-6">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-cyan,#22C6D8)]">
                Demonstração Comercial
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Sua presença digital começa aqui com a {platform.brandName}
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                Informe os dados da sua empresa e conheça como criar, publicar e evoluir seu site
                institucional, catálogo e canais de contato com total autonomia.
              </p>
              <div className="space-y-2 rounded-xl border border-white/10 bg-[var(--theme-primary-container,#1B2547)] p-5 text-xs text-slate-200">
                <p className="font-semibold uppercase tracking-wide text-[var(--theme-cyan,#22C6D8)]">
                  O que você recebe na demonstração
                </p>
                <p>• Tour guiado pelo editor visual, catálogo, conteúdos e SEO técnico</p>
                <p>• Demonstração de ambientes isolados com identidades diferentes</p>
                <p>• Plano de publicação no seu domínio próprio com SSL automático</p>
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

      <SaasFooter
        brandName={platform.brandName}
        description={content.footer.description}
        darkLogoUrl={platform.darkLogoUrl}
      />
    </div>
  );
}
