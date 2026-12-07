import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { DomainVerificationPayload } from "@/components/admin/domains-manager";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { BackofficeTenantDetail } from "@/components/backoffice/backoffice-tenant-detail";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";
import { getBackofficeTenantDetail } from "@/modules/backoffice/service";
import { listPlatformPlans } from "@/modules/plans/service";

async function BackofficeTenantDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const [gate, { id }] = await Promise.all([requireBackofficePageAuth(), params]);
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Somente administradores da plataforma podem acessar detalhes de tenants.
          </p>
          <Link
            href="/"
            className="inline-block rounded-md bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-white"
          >
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }
  const { auth } = gate;

  const [detail, plans] = await Promise.all([getBackofficeTenantDetail(id), listPlatformPlans()]);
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
        activeTenantId={auth.impersonatedTenantId}
        plans={plans}
        initialTenant={{
          ...detail,
          memberships: detail.memberships.map((m) => ({
            id: m.id,
            status: m.status,
            role: m.role,
            user: {
              ...m.user,
              lastLoginAt: m.user.lastLoginAt ? m.user.lastLoginAt.toISOString() : null,
            },
          })),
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
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeTenantDetailContent params={params} />
    </Suspense>
  );
}
