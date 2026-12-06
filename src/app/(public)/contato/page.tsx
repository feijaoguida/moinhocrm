import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuoteRequestForm } from "@/components/public/quote-request-form";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { loadPublicSiteContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await loadPublicSiteContext();
  if (!ctx) return { title: "Contato" };

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: "/contato",
    title: `Contato e Orçamento | ${ctx.brandName}`,
    description: `Canais de atendimento e solicitação de orçamento técnico com ${ctx.brandName}.`,
    robotsIndex: ctx.settings.allowSearchIndexing,
    brandName: ctx.brandName,
  });
}

async function ContatoContent() {
  const ctx = await loadPublicSiteContext();
  if (!ctx) {
    notFound();
  }

  return (
    <PublicSiteShell
      brandName={ctx.brandName}
      baseOrigin={ctx.baseOrigin}
      contactEmail={ctx.settings.contactEmail}
      contactPhone={ctx.settings.contactPhone}
      whatsappHref={ctx.whatsappHref}
      logoUrl={ctx.logoUrl}
      address={ctx.settings.address}
      tagline={ctx.settings.tagline}
      socialLinks={ctx.socialLinks}
      menuItems={ctx.menuItems}
      footerMenuItems={ctx.footerMenuItems}
    >
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.baseOrigin}/` },
          { name: "Contato", url: `${ctx.baseOrigin}/contato` },
        ])}
      />

      <section className="border-b border-[#3E3739] bg-[#241F21] px-4 py-14 text-white lg:px-6">
        <div className="mx-auto max-w-7xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#B8B5B7]">
            <Link href="/" className="hover:text-white">
              Início
            </Link>{" "}
            / <span className="text-[#F58321]">Contato e Orçamento</span>
          </nav>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight md:text-5xl">
            Vamos conversar sobre seu próximo projeto?
          </h1>
          <p className="max-w-2xl text-base text-[#F2F3F4]">
            Envie os requisitos de capacidade, produto e processo para atendimento técnico.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 lg:grid-cols-12 lg:px-6">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-4 rounded-lg border border-[#D4D6D9] bg-[#F2F3F4] p-6">
            <h2 className="font-display text-2xl font-bold uppercase text-[#241F21]">
              Canais de Atendimento
            </h2>
            <div className="space-y-3 text-sm text-[#241F21]">
              <p>
                <strong>Empresa:</strong> {ctx.brandName}
              </p>
              <p>
                <strong>E-mail:</strong>{" "}
                {ctx.settings.contactEmail || "Pendente de definição no painel"}
              </p>
              <p>
                <strong>Telefone / WhatsApp:</strong>{" "}
                {ctx.settings.contactPhone || "Pendente de definição no painel"}
              </p>
              <p>
                <strong>Endereço:</strong>{" "}
                {ctx.settings.address || "Pendente de definição no painel"}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <QuoteRequestForm source="contact-page" whatsappHref={ctx.whatsappHref ?? undefined} />
        </div>
      </section>
    </PublicSiteShell>
  );
}

export default function ContatoPage() {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-[#5C5C5C]">Carregando...</div>}
    >
      <ContatoContent />
    </Suspense>
  );
}
