import Link from "next/link";
import { SAAS_NAV_ITEMS } from "@/modules/saas/landing-content";
import { SAAS_BRAND_NAME } from "@/modules/saas/seo";

export function SaasHeader({ brandName }: { brandName?: string }) {
  const effectiveBrand = brandName?.trim() || SAAS_BRAND_NAME;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 lg:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded bg-[var(--theme-primary,#241F21)] font-display text-xl font-extrabold text-[var(--theme-action,#F58321)]">
            {effectiveBrand.slice(0, 1).toUpperCase()}
          </span>
          <div className="leading-none">
            <span className="block font-display text-xl font-bold uppercase tracking-wide text-[var(--theme-on-surface,#241F21)]">
              {effectiveBrand}
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-widest text-[var(--theme-text-secondary,#5C5C5C)]">
              SaaS Multi-Tenant B2B
            </span>
          </div>
        </Link>

        <nav aria-label="Navegação da Plataforma" className="hidden items-center gap-6 lg:flex">
          {SAAS_NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[var(--theme-on-surface,#241F21)] transition-colors hover:text-[var(--theme-accent,#A34C00)]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/moinhomaquinas"
            className="hidden rounded border border-[var(--theme-outline,#D4D6D9)] px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--theme-on-surface,#241F21)] transition-colors hover:border-[var(--theme-primary,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)] sm:inline-flex"
          >
            Demo ao Vivo
          </Link>
          <Link
            href="/backoffice/login"
            className="hidden rounded px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--theme-text-secondary,#5C5C5C)] transition-colors hover:text-[var(--theme-on-surface,#241F21)] md:inline-flex"
          >
            Backoffice
          </Link>
          <a
            href="#demonstracao"
            className="rounded bg-[var(--theme-action,#F58321)] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] shadow-sm transition-opacity hover:opacity-90"
          >
            Agendar Demo
          </a>
        </div>
      </div>

      <nav
        aria-label="Navegação móvel"
        className="flex items-center gap-4 overflow-x-auto border-t border-[var(--theme-outline,#D4D6D9)] px-4 py-2 text-xs font-medium text-[var(--theme-text-secondary,#5C5C5C)] lg:hidden"
      >
        {SAAS_NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="whitespace-nowrap hover:text-[var(--theme-accent,#A34C00)]"
          >
            {item.label}
          </a>
        ))}
        <Link
          href="/moinhomaquinas"
          className="whitespace-nowrap font-semibold text-[var(--theme-on-surface,#241F21)]"
        >
          Demo ao Vivo
        </Link>
      </nav>
    </header>
  );
}
