import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { getPlatformSettings } from "@/modules/platform/service";

export const metadata: Metadata = {
  title: "Backoffice SaaS · RKSpace",
  robots: {
    index: false,
    follow: false,
  },
};

async function BackofficeThemeStyleInjector() {
  const settings = await getPlatformSettings();
  const t = settings.resolvedTokens;
  const vars = settings.themeCssVars;
  // Tokens are strictly validated #RRGGBB hex colors via themeTokensSchema
  const css = `[data-backoffice-root="true"]{--platform-primary:${t.primary};--platform-on-primary:${t.onPrimary};--platform-primary-container:${t.primaryContainer};--platform-action:${t.action};--platform-on-action:${t.onAction};--platform-accent:${t.accent};--platform-cyan:${vars["--theme-cyan"] ?? "#22C6D8"};--platform-gradient:${vars["--theme-gradient"] ?? `linear-gradient(135deg, ${t.action} 0%, ${t.accent} 100%)`};--platform-surface:${t.surface};--platform-on-surface:${t.onSurface};--platform-surface-alt:${t.surfaceAlt};--platform-outline:${t.outline};--platform-text-secondary:${t.textSecondary};--font-display:${vars["--font-display"] ?? "var(--font-sora), sans-serif"};--font-sans:${vars["--font-sans"] ?? "var(--font-inter), sans-serif"};}`;
  return <style>{css}</style>;
}

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-backoffice-root="true"
      className="min-h-screen bg-[var(--platform-surface-alt,#F5F7FB)] text-[var(--platform-on-surface,#11182E)]"
    >
      <Suspense fallback={null}>
        <BackofficeThemeStyleInjector />
      </Suspense>
      {children}
    </div>
  );
}
