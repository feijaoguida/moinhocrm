import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSectionsRenderer } from "@/components/page-builder/section-renderer";
import { verifyPreviewToken } from "@/modules/page-builder/preview-token";
import { listPageSections } from "@/modules/page-builder/service";
import { getPageById } from "@/modules/pages/service";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { normalizeThemeKey } from "@/modules/themes/registry";

export const metadata: Metadata = {
  title: "Pré-visualização · Moinho CMS",
  robots: {
    index: false,
    follow: false,
  },
};

async function PreviewContent({
  params,
  searchParams,
}: {
  params: Promise<{ pageId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ pageId }, { token }] = await Promise.all([params, searchParams]);

  if (!token) {
    notFound();
  }

  const payload = await verifyPreviewToken(token);
  if (!payload || payload.pageId !== pageId) {
    notFound();
  }

  const page = await getPageById(payload.tenantId, pageId);
  if (!page) {
    notFound();
  }

  const [sections, settings] = await Promise.all([
    listPageSections(payload.tenantId, page.id, { onlyVisible: true }),
    getTenantSiteSettings(payload.tenantId),
  ]);
  const themeKey = normalizeThemeKey(settings.themeKey);

  return (
    <div data-theme={themeKey}>
      <div className="bg-amber-100 px-6 py-2 text-center text-xs font-medium text-amber-950">
        Modo de pré-visualização seguro (não indexável) · Página: {page.title} ({page.status})
      </div>
      {sections.length === 0 ? (
        <main className="mx-auto max-w-4xl px-6 py-16 text-center text-sm text-zinc-500">
          Esta página ainda não possui seções visíveis.
        </main>
      ) : (
        <main>
          <PageSectionsRenderer
            sections={sections}
            dynamicData={{
              themeKey,
              siteSettings: {
                brandName: settings.brandName ?? undefined,
                contactEmail: settings.contactEmail,
                contactPhone: settings.contactPhone,
                address: settings.address,
              },
            }}
          />
        </main>
      )}
    </div>
  );
}

export default function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ pageId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="px-6 py-10 text-sm text-zinc-500">Validando pré-visualização...</div>
      }
    >
      <PreviewContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
