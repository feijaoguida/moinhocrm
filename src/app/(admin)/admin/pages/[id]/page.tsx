import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { PageBuilderEditor } from "@/components/admin/page-builder-editor";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { listPageSections } from "@/modules/page-builder/service";
import { getPageById } from "@/modules/pages/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminPageBuilderContent({ params }: { params: Promise<{ id: string }> }) {
  const [{ id: pageId }, gate] = await Promise.all([params, requireAdminPageContext("pages.read")]);
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Page Builder">
        <p className="text-sm text-red-600">Sem permissão para editar páginas.</p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const page = await getPageById(auth.tenantId, pageId);
  if (!page) {
    notFound();
  }

  const sections = await listPageSections(auth.tenantId, page.id);

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title={`Page Builder · ${page.title}`}
      description={`Slug: /${page.slug} · Status: ${page.status}`}
    >
      <PageBuilderEditor
        pageId={page.id}
        pageTitle={page.title}
        pageStatus={page.status}
        initialHasUnpublishedChanges={page.hasUnpublishedChanges}
        canPublish={hasPermission(auth, "pages.publish")}
        canEditRawJson={hasPermission(auth, "settings.manage")}
        pageMeta={{
          title: page.title,
          slug: page.slug,
          summary: page.summary,
          seoTitle: page.seoTitle,
          seoDescription: page.seoDescription,
          canonicalUrl: page.canonicalUrl,
          ogImageUrl: page.ogImageUrl,
          robotsIndex: page.robotsIndex,
          robotsFollow: page.robotsFollow,
        }}
        initialTemplateKey={page.templateKey}
        initialSections={sections.map((s) => ({
          id: s.id,
          type: s.type,
          schemaVersion: s.schemaVersion,
          position: s.position,
          variant: s.variant,
          isVisible: s.isVisible,
          data: s.data,
        }))}
      />
    </AdminShell>
  );
}

export default function AdminPageBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminPageBuilderContent params={params} />
    </Suspense>
  );
}
