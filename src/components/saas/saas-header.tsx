import Link from "next/link";
import { RkSpaceLogo } from "@/components/shared/rkspace-logo";
import { SAAS_NAV_ITEMS } from "@/modules/saas/landing-content";
import { SAAS_BRAND_NAME } from "@/modules/saas/seo";

export function SaasHeader({
  brandName,
  logoUrl,
}: {
  brandName?: string;
  logoUrl?: string | null;
}) {
  const effectiveBrand = brandName?.trim() || SAAS_BRAND_NAME;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 lg:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label={effectiveBrand}>
          <RkSpaceLogo
            variant="light"
            brandName={effectiveBrand}
            logoUrl={logoUrl}
            size="md"
            subtitle="Plataforma SaaS"
          />
        </Link>

        <nav aria-label="Navegação da Plataforma" className="hidden items-center gap-5 lg:flex">
          {SAAS_NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[var(--theme-text-secondary,#475569)] transition-colors hover:text-[var(--theme-action,#2563EB)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          {/* Full navigation required when crossing from SaaS root / into a rewritten tenant slug */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a
            href="/moinhomaquinas"
            className="hidden rounded-lg border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] px-3.5 py-2 text-xs font-semibold text-[var(--theme-on-surface,#11182E)] transition-colors hover:border-[var(--theme-action,#2563EB)] hover:bg-[var(--theme-surface-alt,#F5F7FB)] sm:inline-flex"
          >
            Demo ao Vivo
          </a>
          <Link
            href="/backoffice/login"
            className="hidden rounded-lg px-3 py-2 text-xs font-semibold text-[var(--theme-text-secondary,#475569)] transition-colors hover:text-[var(--theme-on-surface,#11182E)] md:inline-flex"
          >
            Backoffice
          </Link>
          <a
            href="#demonstracao"
            style={{
              backgroundImage:
                "var(--theme-gradient, linear-gradient(135deg, #2563EB 0%, #6657E8 100%))",
            }}
            className="rounded-lg bg-[var(--theme-action,#2563EB)] px-4 py-2 text-xs font-semibold text-[var(--theme-on-action,#FFFFFF)] shadow-sm transition-opacity hover:opacity-95"
          >
            Solicitar demonstração
          </a>
        </div>
      </div>

      <nav
        aria-label="Navegação móvel"
        className="flex items-center gap-4 overflow-x-auto border-t border-[var(--theme-outline,#DCE3F1)] px-4 py-2 text-xs font-medium text-[var(--theme-text-secondary,#475569)] lg:hidden"
      >
        {SAAS_NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="whitespace-nowrap hover:text-[var(--theme-action,#2563EB)]"
          >
            {item.label}
          </a>
        ))}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/moinhomaquinas"
          className="whitespace-nowrap font-semibold text-[var(--theme-on-surface,#11182E)]"
        >
          Demo ao Vivo
        </a>
      </nav>
    </header>
  );
}
