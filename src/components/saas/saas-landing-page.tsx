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
import {
  buildSaasFaqJsonLd,
  buildSaasOrganizationJsonLd,
  buildSaasSoftwareJsonLd,
} from "@/modules/saas/landing-content";

export function SaasLandingPage({
  baseOrigin,
  initialPlan,
}: {
  baseOrigin: string;
  initialPlan?: string | null;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#241F21]">
      <JsonLdScript data={buildSaasOrganizationJsonLd(baseOrigin)} />
      <JsonLdScript data={buildSaasSoftwareJsonLd(baseOrigin)} />
      <JsonLdScript data={buildSaasFaqJsonLd()} />

      <SaasHeader />

      <main className="flex-1">
        <SaasHero />
        <SaasFeatures />
        <SaasShowcase />
        <SaasHowItWorks />
        <SaasPlansOverview />

        <section
          id="demonstracao"
          className="border-b border-[#D4D6D9] bg-[#241F21] py-16 text-white lg:py-24"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 lg:grid-cols-12 lg:items-start lg:px-6">
            <div className="space-y-4 lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-widest text-[#F58321]">
                Demonstração Comercial
              </p>
              <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-white sm:text-4xl">
                Coloque o site e catálogo da sua empresa no MoinhoCMS
              </h2>
              <p className="text-sm leading-relaxed text-[#D4D6D9]">
                Informe os dados da sua empresa e o perfil de implantação desejado. Nossa equipe
                agendará uma apresentação prática do painel administrativo, do Page Builder e do
                processo de publicação em domínio próprio.
              </p>
              <div className="rounded-lg border border-[#3E3739] bg-[#2E282A] p-4 text-xs text-[#D4D6D9] space-y-2">
                <p className="font-semibold uppercase tracking-wide text-[#F58321]">
                  O que você recebe na demonstração
                </p>
                <p>• Tour ao vivo pelo Page Builder, catálogo técnico e Copiloto IA</p>
                <p>• Avaliação do seu domínio atual e plano de migração com redirects 301</p>
                <p>• Proposta sob medida para o escopo da sua operação</p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <SaasLeadForm initialPlan={initialPlan} />
            </div>
          </div>
        </section>

        <SaasFaq />
      </main>

      <SaasFooter />
    </div>
  );
}
