import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { SettingsManager } from "@/components/admin/settings-manager";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { normalizeThemeKey } from "@/modules/themes/registry";
import { parseThemeTokens } from "@/modules/themes/tokens";

async function AdminSettingsContent() {
  const gate = await requireAdminPageContext(["settings.manage", "seo.manage"]);
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell auth={gate.auth} basePath={gate.tenant.basePath} title="Configurações Gerais">
        <p className="text-sm text-red-600">
          Sem permissão para gerenciar configurações institucionais.
        </p>
      </AdminShell>
    );
  }
  const { auth, tenant } = gate;

  const settings = await getTenantSiteSettings(auth.tenantId);
  const social =
    settings?.socialLinks && typeof settings.socialLinks === "object"
      ? (settings.socialLinks as Record<string, string>)
      : {};

  return (
    <AdminShell
      auth={auth}
      basePath={tenant.basePath}
      title="Configurações Gerais"
      description="Identidade da marca, logotipo, canais de contato, WhatsApp e alertas comerciais."
    >
      <SettingsManager
        initialValues={{
          brandName: settings?.brandName ?? auth.tenantName,
          tagline: settings?.tagline ?? "",
          themeKey: normalizeThemeKey(settings?.themeKey),
          themeTokens: parseThemeTokens(settings?.themeTokens) ?? {},
          contactEmail: settings?.contactEmail ?? "",
          contactPhone: settings?.contactPhone ?? "",
          whatsappNumber: settings?.whatsappNumber ?? "",
          address: settings?.address ?? "",
          logoMediaId: settings?.logoMediaId ?? "",
          leadNotificationEmail: settings?.leadNotificationEmail ?? "",
          instagramUrl: social.instagram ?? "",
          linkedinUrl: social.linkedin ?? "",
          youtubeUrl: social.youtube ?? "",
          facebookUrl: social.facebook ?? "",
        }}
      />
    </AdminShell>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminSettingsContent />
    </Suspense>
  );
}
