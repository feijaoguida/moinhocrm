import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { getPlatformSettings } from "@/modules/platform/service";

export const metadata: Metadata = {
  title: "Backoffice SaaS · Moinho CMS",
  robots: {
    index: false,
    follow: false,
  },
};

async function BackofficeThemeStyleInjector() {
  const settings = await getPlatformSettings();
  const t = settings.resolvedTokens;
  // Tokens are strictly validated #RRGGBB hex colors via themeTokensSchema
  const css = `[data-backoffice-root="true"]{--platform-primary:${t.primary};--platform-on-primary:${t.onPrimary};--platform-action:${t.action};--platform-on-action:${t.onAction};--platform-accent:${t.accent};--platform-surface-alt:${t.surfaceAlt};}`;
  return <style>{css}</style>;
}

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-backoffice-root="true"
      className="min-h-screen bg-[var(--platform-surface-alt,#F2F3F4)] text-[#241F21]"
    >
      <Suspense fallback={null}>
        <BackofficeThemeStyleInjector />
      </Suspense>
      {children}
    </div>
  );
}
