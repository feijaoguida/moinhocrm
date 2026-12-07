import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import { PublicSiteShell } from "@/components/public/site-shell";
import { JsonLdScript } from "@/components/seo/json-ld-script";
import { getPublishedProjectCaseBySlug } from "@/modules/campaigns/service";
import { loadPublicSiteContext, shellPropsFromContext } from "@/modules/public/site-context";
import { buildBreadcrumbJsonLd, buildWebPageJsonLd } from "@/modules/seo/json-ld";
import { buildPageMetadata } from "@/modules/seo/metadata";
import { resolveActiveRedirect } from "@/modules/seo/service";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) return { title: "Projeto" };

  const project = await getPublishedProjectCaseBySlug(ctx.tenant.tenantId, slug);
  if (!project) {
    return { title: "Projeto não encontrado" };
  }

  return buildPageMetadata({
    baseOrigin: ctx.baseOrigin,
    path: withBasePath(ctx.basePath, `/projetos/${project.slug}`),
    title: `${project.title} | Projetos | ${ctx.brandName}`,
    description: project.summary || `Case industrial desenvolvido pela ${ctx.brandName}.`,
    ogImageUrl: project.coverImageId
      ? withBasePath(ctx.basePath, `/api/media/${project.coverImageId}`)
      : null,
    robotsIndex: ctx.settings.allowSearchIndexing,
    brandName: ctx.brandName,
  });
}

async function ProjectDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const [ctx, { slug }] = await Promise.all([loadPublicSiteContext(), params]);
  if (!ctx) {
    notFound();
  }

  const project = await getPublishedProjectCaseBySlug(ctx.tenant.tenantId, slug);
  if (!project) {
    const redirectRule = await resolveActiveRedirect(ctx.tenant.tenantId, `/projetos/${slug}`);
    if (redirectRule) {
      permanentRedirect(withBasePath(ctx.basePath, redirectRule.toPath));
    }
    notFound();
  }

  const imageSrc = project.coverImageId
    ? withBasePath(ctx.basePath, `/api/media/${project.coverImageId}`)
    : "/images/moinho/linha-integrada.jpg";

  return (
    <PublicSiteShell {...shellPropsFromContext(ctx)}>
      <JsonLdScript
        data={buildBreadcrumbJsonLd([
          { name: "Início", url: `${ctx.siteUrl}/` },
          { name: "Projetos", url: `${ctx.siteUrl}/projetos` },
          { name: project.title, url: `${ctx.siteUrl}/projetos/${project.slug}` },
        ])}
      />
      <JsonLdScript
        data={buildWebPageJsonLd({
          name: project.title,
          url: `${ctx.siteUrl}/projetos/${project.slug}`,
          description: project.summary,
        })}
      />

      <section className="border-b border-[#3E3739] bg-[#241F21] px-4 py-12 text-white lg:px-6">
        <div className="mx-auto max-w-4xl space-y-3">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#B8B5B7]">
            <Link href={withBasePath(ctx.basePath, "/")} className="hover:text-white">
              Início
            </Link>{" "}
            /{" "}
            <Link href={withBasePath(ctx.basePath, "/projetos")} className="hover:text-white">
              Projetos
            </Link>{" "}
            / <span className="text-[#F58321]">{project.title}</span>
          </nav>
          {project.clientSector ? (
            <span className="inline-block rounded bg-[#F58321]/20 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#F58321]">
              {project.clientSector}
            </span>
          ) : null}
          <h1 className="font-display text-3xl font-bold uppercase tracking-tight md:text-5xl">
            {project.title}
          </h1>
          {project.summary ? <p className="text-base text-[#F2F3F4]">{project.summary}</p> : null}
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 px-4 py-12 lg:px-6">
        <div className="overflow-hidden rounded-lg border border-[#D4D6D9] bg-[#F2F3F4]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imageSrc} alt={project.title} className="max-h-[460px] w-full object-cover" />
        </div>

        {project.bodySanitized ? (
          <div
            className="prose max-w-none text-[#241F21]"
            dangerouslySetInnerHTML={{ __html: project.bodySanitized }}
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D4D6D9] bg-[#F2F3F4] p-6">
          <div>
            <p className="font-display text-xl font-bold uppercase text-[#241F21]">
              Precisa de uma planta semelhante?
            </p>
            <p className="text-sm text-[#5C5C5C]">
              Nossa equipe de engenharia dimensiona equipamentos sob medida para o seu processo.
            </p>
          </div>
          <Link
            href={withBasePath(ctx.basePath, "/contato")}
            className="rounded-md bg-[#F58321] px-5 py-2.5 text-sm font-bold uppercase text-[#241F21] hover:opacity-90"
          >
            Solicitar orçamento →
          </Link>
        </div>
      </article>
    </PublicSiteShell>
  );
}

export default function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={<div className="px-6 py-16 text-center text-sm text-zinc-500">Carregando...</div>}
    >
      <ProjectDetailContent params={params} />
    </Suspense>
  );
}
