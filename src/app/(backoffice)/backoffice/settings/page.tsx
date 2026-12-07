import Link from "next/link";
import { Suspense } from "react";
import { BackofficeShell } from "@/components/backoffice/backoffice-shell";
import { PlatformSettingsManager } from "@/components/backoffice/platform-settings-manager";
import { requireBackofficePageAuth } from "@/modules/backoffice/page-guard";
import { getPlatformSettings } from "@/modules/platform/service";

async function BackofficeSettingsContent() {
  const gate = await requireBackofficePageAuth();
  if (gate.status === "forbidden") {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="space-y-4 rounded-xl border border-red-200 bg-white p-8">
          <h1 className="font-display text-2xl font-bold uppercase text-red-700">
            Acesso Restrito
          </h1>
          <p className="text-sm text-[var(--platform-text-secondary,#475569)]">
            Somente administradores da plataforma podem alterar o tema global.
          </p>
          <Link
            href="/"
            className="inline-block rounded-md bg-[var(--platform-primary,#11182E)] px-4 py-2 text-xs font-bold uppercase text-[var(--platform-on-primary,#FFFFFF)]"
          >
            Voltar ao início
          </Link>
        </div>
      </main>
    );
  }

  const { auth } = gate;
  const settings = await getPlatformSettings();

  return (
    <BackofficeShell
      userName={auth.name}
      userEmail={auth.email}
      title="Tema & Plataforma"
      description="Defina a identidade visual aplicada ao Backoffice e à Landing Page SaaS, além da política de logs."
    >
      <PlatformSettingsManager
        initialValues={{
          brandName: settings.brandName,
          tagline: settings.tagline ?? "",
          themeKey: settings.themeKey,
          themeTokens: settings.themeTokens ?? {},
          logoUrl: settings.logoUrl ?? "",
          darkLogoUrl: settings.darkLogoUrl ?? "",
          faviconUrl: settings.faviconUrl ?? "",
          errorLogRetentionDays: settings.errorLogRetentionDays,
          errorLogAutoRecycleEnabled: settings.errorLogAutoRecycleEnabled,
          errorLogMaxRows: settings.errorLogMaxRows,
        }}
      />
    </BackofficeShell>
  );
}

export default function BackofficeSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-[var(--platform-text-secondary,#475569)]">
          Carregando...
        </div>
      }
    >
      <BackofficeSettingsContent />
    </Suspense>
  );
}
