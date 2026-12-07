import Link from "next/link";
import { SAAS_NAV_ITEMS } from "@/modules/saas/landing-content";
import { SAAS_BRAND_NAME } from "@/modules/saas/seo";

export function SaasFooter({
  brandName,
  description,
}: {
  brandName?: string;
  description?: string;
}) {
  const effectiveBrand = brandName?.trim() || SAAS_BRAND_NAME;
  const effectiveDescription =
    description?.trim() ||
    "Plataforma SaaS CMS multi-tenant desenvolvida para sites institucionais e catálogos técnicos B2B com domínio próprio, SEO técnico e governança editorial.";

  return (
    <footer className="bg-[var(--theme-primary,#241F21)] text-[var(--theme-outline,#D4D6D9)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-12 lg:px-6">
        <div className="space-y-3 md:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-[var(--theme-action,#F58321)] font-display text-lg font-extrabold text-[var(--theme-on-action,#241F21)]">
              {effectiveBrand.slice(0, 1).toUpperCase()}
            </span>
            <span className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--theme-on-primary,#FFFFFF)]">
              {effectiveBrand}
            </span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-white/75">{effectiveDescription}</p>
        </div>

        <div className="space-y-3 md:col-span-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-[var(--theme-on-primary,#FFFFFF)]">
            Navegação
          </h3>
          <ul className="space-y-2 text-sm">
            {SAAS_NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="hover:text-[var(--theme-action,#F58321)]">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 md:col-span-4">
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-[var(--theme-on-primary,#FFFFFF)]">
            Acessos Rápidos
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link
                href="/moinhomaquinas"
                className="text-[var(--theme-action,#F58321)] hover:underline"
              >
                Site Demonstrativo: /moinhomaquinas
              </Link>
            </li>
            <li>
              <Link href="/moinhomaquinas/admin/login" className="hover:text-white">
                Painel Editorial (/moinhomaquinas/admin)
              </Link>
            </li>
            <li>
              <Link href="/backoffice/login" className="hover:text-white">
                Backoffice da Plataforma (/backoffice)
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15 px-4 py-4 text-center text-xs text-white/70">
        © {effectiveBrand} · Plataforma SaaS CMS Multi-Tenant. Todos os direitos reservados.
      </div>
    </footer>
  );
}
