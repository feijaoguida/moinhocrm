import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { CampaignsManager } from "@/components/admin/campaigns-manager";
import { prisma } from "@/lib/prisma";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listBanners, listProjectCases, listPromotions } from "@/modules/campaigns/service";
import { listMediaAssets } from "@/modules/media/service";

async function AdminCampaignsContent() {
  const gate = await requireAdminPageContext(["campaigns.manage", "articles.manage"]);
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Campanhas">
        <p className="text-sm text-red-600">Sem permissão para gerenciar campanhas.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const [banners, promotions, projects, assets, pages] = await Promise.all([
    listBanners(auth.tenantId),
    listPromotions(auth.tenantId),
    listProjectCases(auth.tenantId),
    listMediaAssets(auth.tenantId),
    prisma.page.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { title: "asc" },
      select: { slug: true, title: true },
    }),
  ]);

  const imageAssets = assets
    .filter((asset) => asset.mimeType.startsWith("image/"))
    .map((asset) => ({
      id: asset.id,
      originalFilename: asset.originalFilename,
      altText: asset.altText,
    }));

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Campanhas & Cases"
      description="Gerencie banners, promoções comerciais reais e projetos/cases com textos e imagens."
    >
      <CampaignsManager
        initialBanners={banners}
        initialPromotions={promotions}
        initialProjects={projects}
        initialMedia={imageAssets}
        availablePages={pages}
      />
    </AdminShell>
  );
}

export default function AdminCampaignsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--theme-text-secondary,#5C5C5C)]">
          Carregando...
        </div>
      }
    >
      <AdminCampaignsContent />
    </Suspense>
  );
}
