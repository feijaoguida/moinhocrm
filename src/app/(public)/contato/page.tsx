import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { QuoteRequestForm } from "@/components/public/quote-request-form";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { loadPublicSiteContext, shellPropsFromContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await loadPublicSiteContext();
  if (!ctx) return { title: "Contato" };

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: withBasePath(ctx.basePath, "/contato"),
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

  const isAqua = ctx.themeKey === "aqua-clean";

  return (
    <PublicSiteShell {...shellPropsFromContext(ctx)}>
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.siteUrl}/` },
          { name: "Contato", url: `${ctx.siteUrl}/contato` },
        ])}
      />

      <section
        className={
          isAqua
            ? "border-b border-[#DCE2F3] bg-[#F8FAFC] px-4 py-14 text-[#0B2D6B] lg:px-6"
            : "border-b border-[#3E3739] bg-[#241F21] px-4 py-14 text-white lg:px-6"
        }
      >
        <div className="mx-auto max-w-7xl space-y-3">
          <nav
            aria-label="Breadcrumb"
            className={`text-xs font-semibold ${isAqua ? "text-[#585F6C]" : "text-[#B8B5B7]"}`}
          >
            <Link
              href={withBasePath(ctx.basePath, "/")}
              className={isAqua ? "hover:text-[#005BC0]" : "hover:text-white"}
            >
              Início
            </Link>{" "}
            /{" "}
            <span className={isAqua ? "text-[#0B2D6B]" : "text-[#F58321]"}>
              Contato e Orçamento
            </span>
          </nav>
          <h1 className="font-display text-4xl font-bold tracking-tight md:text-5xl">
            Vamos conversar sobre seu próximo projeto?
          </h1>
          <p className={`max-w-2xl text-base ${isAqua ? "text-[#404754]" : "text-[#F2F3F4]"}`}>
            Envie os requisitos do seu espaço para atendimento comercial e orientação adequada.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 lg:grid-cols-12 lg:px-6">
        <div className="space-y-6 lg:col-span-5">
          <div
            className={`space-y-4 rounded-lg border p-6 ${
              isAqua ? "border-[#DCE2F3] bg-[#F8FAFC]" : "border-[#D4D6D9] bg-[#F2F3F4]"
            }`}
          >
            <h2
              className={`font-display text-2xl font-bold ${
                isAqua ? "text-[#0B2D6B]" : "uppercase text-[#241F21]"
              }`}
            >
              Canais de Atendimento
            </h2>
            <div className={`space-y-3 text-sm ${isAqua ? "text-[#404754]" : "text-[#241F21]"}`}>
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
          <QuoteRequestForm
            source="contact-page"
            themeKey={ctx.themeKey}
            whatsappHref={ctx.whatsappHref ?? undefined}
            basePath={ctx.basePath}
          />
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
