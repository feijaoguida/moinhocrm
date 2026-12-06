import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { SettingsManager } from "@/components/admin/settings-manager";
import { getCurrentAuthContext } from "@/modules/auth/service";
import { getTenantSiteSettings } from "@/modules/seo/service";
import { hasPermission } from "@/server/policies/rbac";

async function AdminSettingsContent() {
  const auth = await getCurrentAuthContext();
  if (!auth) {
    redirect("/admin/login");
  }

  if (!hasPermission(auth, "settings.manage") && !hasPermission(auth, "seo.manage")) {
    return (
      <AdminShell auth={auth} title="Configurações Gerais">
        <p className="text-sm text-red-600">
          Sem permissão para gerenciar configurações institucionais.
        </p>
      </AdminShell>
    );
  }

  const settings = await getTenantSiteSettings(auth.tenantId);
  const social =
    settings?.socialLinks && typeof settings.socialLinks === "object"
      ? (settings.socialLinks as Record<string, string>)
      : {};

  return (
    <AdminShell
      auth={auth}
      title="Configurações Gerais"
      description="Identidade da marca, logotipo, canais de contato, WhatsApp e alertas comerciais."
    >
      <SettingsManager
        initialValues={{
          brandName: settings?.brandName ?? auth.tenantName,
          tagline: settings?.tagline ?? "",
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
