import Link from "next/link";
import { SAAS_NAV_ITEMS } from "@/modules/saas/landing-content";
import { SAAS_BRAND_NAME } from "@/modules/saas/seo";

export function SaasHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#3E3739] bg-[#241F21]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 lg:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F58321]"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded bg-[#F58321] font-display text-xl font-extrabold tracking-tight text-[#241F21]">
            M
          </span>
          <div className="leading-none">
            <span className="block font-display text-2xl font-bold uppercase tracking-wide text-white">
              {SAAS_BRAND_NAME}
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-[#B8B5B7]">
              Plataforma CMS B2B
            </span>
          </div>
        </Link>

        <nav aria-label="Navegação principal" className="hidden items-center gap-6 md:flex">
          {SAAS_NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#F2F3F4] transition-colors hover:text-[#F58321] focus:outline-none focus-visible:underline"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/moinhomaquinas/admin/login"
            className="hidden rounded border border-[#5A5255] px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-[#F2F3F4] transition-colors hover:border-[#F58321] hover:text-white sm:inline-flex"
          >
            Acessar Painel
          </Link>
          <a
            href="#demonstracao"
            className="inline-flex items-center rounded bg-[#F58321] px-4 py-2 text-xs font-bold uppercase tracking-wide text-[#241F21] transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Solicitar Demo
          </a>
        </div>
      </div>

      {/* Mobile anchor bar */}
      <nav
        aria-label="Atalhos da página"
        className="flex items-center gap-4 overflow-x-auto border-t border-[#3E3739] px-4 py-2 text-xs font-medium text-[#D4D6D9] md:hidden"
      >
        {SAAS_NAV_ITEMS.map((item) => (
          <a key={item.href} href={item.href} className="whitespace-nowrap hover:text-[#F58321]">
            {item.label}
          </a>
        ))}
        <Link href="/moinhomaquinas/admin/login" className="whitespace-nowrap text-[#F58321]">
          Painel
        </Link>
      </nav>
    </header>
  );
}
