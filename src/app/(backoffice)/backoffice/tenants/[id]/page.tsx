import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import type { DomainVerificationPayload } from "@/components/admin/domains-manager";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { BackofficeTenantDetail } from "@/components/backoffice/backoffice-tenant-detail";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { getBackofficeTenantDetail } from "@/modules/backoffice/service";

async function BackofficeTenantDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const [auth, { id }] = await Promise.all([getCurrentAuthContext(), params]);
  if (!auth) {
    redirect("/backoffice/login");
  }

  if (!auth.isPlatformAdmin) {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[#5C5C5C]">
            Somente administradores da plataforma podem acessar detalhes de tenants.
          </p>
          <Link
            href="/admin"
            className="inline-block rounded-md bg-[#241F21] px-4 py-2 text-xs font-bold uppercase text-white"
          >
            Voltar ao Painel CMS
          </Link>
        </div>
      </main>
    );
  }

  const detail = await getBackofficeTenantDetail(id);
  if (!detail) {
    notFound();
  }

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title={detail.name}
      description={`Tenant /${detail.slug} · Status: ${detail.status}`}
    >
      <BackofficeTenantDetail
        activeTenantId={auth.tenantId}
        initialTenant={{
          ...detail,
          domains: detail.domains.map((d) => ({
            id: d.id,
            hostname: d.hostname,
            isPrimary: d.isPrimary,
            status: d.status,
            verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
            lastCheckedAt: d.lastCheckedAt ? d.lastCheckedAt.toISOString() : null,
            redirectToHostname: d.redirectToHostname,
            verificationJson: (d.verificationJson as DomainVerificationPayload | null) ?? null,
            createdAt: d.createdAt.toISOString(),
          })),
        }}
      />
    </BackofficeShell>
  );
}

export default function BackofficeTenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[#5C5C5C]">Carregando...</div>
      }
    >
      <BackofficeTenantDetailContent params={params} />
    </Suspense>
  );
}
