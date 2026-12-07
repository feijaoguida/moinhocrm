import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getPublishedProjectCases } from "@/modules/campaigns/service";
import { loadPublicSiteContext, shellPropsFromContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

export async function generateMetadata(): Promise<Metadata> {
  const ctx = await loadPublicSiteContext();
  if (!ctx) return { title: "Projetos e Cases" };

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: withBasePath(ctx.basePath, "/projetos"),
    title: `Projetos e Cases | ${ctx.brandName}`,
    description: `Projetos e instalações industriais desenvolvidas pela ${ctx.brandName}.`,
    robotsIndex: ctx.settings.allowSearchIndexing,
    brandName: ctx.brandName,
  });
}

const PROJECT_IMAGE_FALLBACKS = [
  "/images/moinho/linha-integrada.jpg",
  "/images/moinho/silos-fabrica.jpg",
  "/images/moinho/hero-planta.jpg",
  "/images/moinho/equipe-engenharia.jpg",
];

async function ProjetosContent() {
  const ctx = await loadPublicSiteContext();
  if (!ctx) {
    notFound();
  }

  const projects = await getPublishedProjectCases(ctx.tenant.tenantId, 24);

  return (
    <PublicSiteShell {...shellPropsFromContext(ctx)}>
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.siteUrl}/` },
          { name: "Projetos", url: `${ctx.siteUrl}/projetos` },
        ])}
      />

      <section className="border-b border-[#3E3739] bg-[#241F21] px-4 py-14 text-white lg:px-6">
        <div className="mx-auto max-w-7xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#B8B5B7]">
            <Link href={withBasePath(ctx.basePath, "/")} className="hover:text-white">
              Início
            </Link>{" "}
            / <span className="text-[#F58321]">Projetos e Cases</span>
          </nav>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight md:text-5xl">
            Projetos e instalações em operação
          </h1>
          <p className="max-w-2xl text-base text-[#F2F3F4]">
            Aplicações industriais com integração de moagem, mistura, transporte e armazenagem.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 lg:px-6">
        {projects.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D4D6D9] p-10 text-center text-sm text-[#5C5C5C]">
            Nenhum projeto publicado no momento.
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {projects.map((project, index) => {
              const imageSrc = project.coverImageId
                ? withBasePath(ctx.basePath, `/api/media/${project.coverImageId}`)
                : PROJECT_IMAGE_FALLBACKS[index % PROJECT_IMAGE_FALLBACKS.length];
              return (
                <article
                  key={project.id}
                  className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-white transition-shadow hover:shadow-md"
                >
                  <div className="aspect-[16/9] overflow-hidden border-b border-[#D4D6D9] bg-[#F2F3F4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageSrc}
                      alt={project.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="space-y-2 p-6">
                    {project.clientSector ? (
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
                        {project.clientSector}
                      </p>
                    ) : null}
                    <h2 className="text-xl font-semibold text-[#241F21]">
                      <Link
                        href={withBasePath(ctx.basePath, `/projetos/${project.slug}`)}
                        className="hover:underline"
                      >
                        {project.title}
                      </Link>
                    </h2>
                    {project.summary ? (
                      <p className="text-sm leading-relaxed text-[#5C5C5C]">{project.summary}</p>
                    ) : null}
                    <div className="pt-2">
                      <Link
                        href={withBasePath(ctx.basePath, `/projetos/${project.slug}`)}
                        className="text-xs font-bold uppercase tracking-wide text-[#A34C00] hover:underline"
                      >
                        Ver detalhes do projeto →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="bg-[#F58321] px-4 py-12 text-[#241F21] lg:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-3xl font-bold uppercase">
              Quer desenvolver um projeto semelhante na sua indústria?
            </h2>
            <p className="mt-1 text-sm font-medium">
              Converse com nossa engenharia sobre capacidade, layout e integração de linha.
            </p>
          </div>
          <Link
            href={withBasePath(ctx.basePath, "/contato")}
            className="rounded bg-[#241F21] px-6 py-3 text-sm font-semibold text-white hover:bg-[#2E282A]"
          >
            Solicitar orçamento técnico
          </Link>
        </div>
      </section>
    </PublicSiteShell>
  );
}

export default function ProjetosPage() {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-[#5C5C5C]">Carregando...</div>}
    >
      <ProjetosContent />
    </Suspense>
  );
}
