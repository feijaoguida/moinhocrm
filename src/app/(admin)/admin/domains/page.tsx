import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { DomainsManager, type DomainVerificationPayload } from "@/components/admin/domains-manager";
import { getServerEnv, resolveEffectiveAppUrl } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { listTenantDomains } from "@/modules/domains/service";
import { buildTenantAccessUrls } from "@/modules/tenants/reserved-slugs";
import { hasPermission } from "@/server/policies/rbac";

async function AdminDomainsContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "domains.manage")) {
    return (
      <AdminShell auth={auth} title="Domínios">
        <p className="text-sm text-red-600">Sem permissão para gerenciar domínios do tenant.</p>
      </AdminShell>
    );
  }

  const env = getServerEnv();
  const [domains, tenant] = await Promise.all([
    listTenantDomains(auth.tenantId),
    prisma.tenant.findUnique({
      where: { id: auth.tenantId },
      select: { allowCustomDomains: true },
    }),
  ]);

  const primaryDomain = domains.find((d) => d.isPrimary && d.status === "ACTIVE")?.hostname ?? null;
  const accessUrls = buildTenantAccessUrls({
    slug: auth.tenantSlug,
    appUrl: resolveEffectiveAppUrl(env),
    rootDomain: env.APP_ROOT_DOMAIN,
    primaryCustomDomain: primaryDomain,
  });

  return (
    <AdminShell
      auth={auth}
      title="Domínios"
      description="Gerencie os domínios próprios (Registro.br) e endereços de acesso deste site."
    >
      <DomainsManager
        tenantSlug={auth.tenantSlug}
        accessUrls={accessUrls}
        vercelMode={env.VERCEL_DOMAINS_MODE}
        allowCustomDomains={tenant?.allowCustomDomains ?? true}
        initialDomains={domains.map((d) => ({
          id: d.id,
          hostname: d.hostname,
          isPrimary: d.isPrimary,
          status: d.status,
          verifiedAt: d.verifiedAt ? d.verifiedAt.toISOString() : null,
          lastCheckedAt: d.lastCheckedAt ? d.lastCheckedAt.toISOString() : null,
          redirectToHostname: d.redirectToHostname,
          verificationJson: (d.verificationJson as DomainVerificationPayload | null) ?? null,
          createdAt: d.createdAt.toISOString(),
        }))}
      />
    </AdminShell>
  );
}

export default function AdminDomainsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminDomainsContent />
    </Suspense>
  );
}
