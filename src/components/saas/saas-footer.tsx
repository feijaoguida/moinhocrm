import Link from "next/link";
import { RkSpaceLogo } from "@/components/shared/rkspace-logo";
import { SAAS_NAV_ITEMS } from "@/modules/saas/landing-content";
import { SAAS_BRAND_NAME } from "@/modules/saas/seo";

export function SaasFooter({
  brandName,
  description,
  darkLogoUrl,
}: {
  brandName?: string;
  description?: string;
  darkLogoUrl?: string | null;
}) {
  const effectiveBrand = brandName?.trim() || SAAS_BRAND_NAME;
  const effectiveDescription =
    description?.trim() ||
    "Seu negócio. Seu espaço digital. Plataforma SaaS completa para construir, administrar e evoluir a presença digital da sua empresa com autonomia.";

  return (
    <footer className="bg-[var(--theme-primary,#11182E)] text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-12 lg:px-6">
        <div className="space-y-4 md:col-span-5">
          <RkSpaceLogo
            variant="dark"
            brandName={effectiveBrand}
            logoUrl={darkLogoUrl}
            size="md"
            subtitle="Crie. Gerencie. Evolua."
          />
          <p className="max-w-sm text-sm leading-relaxed text-slate-300">{effectiveDescription}</p>
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--theme-cyan,#22C6D8)]">
            Identidade · Tecnologia · Autonomia
          </p>
        </div>

        <div className="space-y-3 md:col-span-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
            Navegação
          </h3>
          <ul className="space-y-2 text-sm">
            {SAAS_NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="transition-colors hover:text-[var(--theme-cyan,#22C6D8)]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 md:col-span-4">
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
            Ambientes em Produção
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/moinhomaquinas"
                className="font-medium text-[var(--theme-cyan,#22C6D8)] hover:underline"
              >
                Demo Industrial: /moinhomaquinas
              </a>
            </li>
            <li>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/jcbebedouros"
                className="font-medium text-[var(--theme-cyan,#22C6D8)] hover:underline"
              >
                Demo Corporativa: /jcbebedouros
              </a>
            </li>
            <li>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/moinhomaquinas/admin/login" className="hover:text-white">
                Painel da Empresa (/moinhomaquinas/admin)
              </a>
            </li>
            <li>
              <Link href="/backoffice/login" className="hover:text-white">
                Backoffice da Plataforma (/backoffice)
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-slate-400">
        © {effectiveBrand} · Seu negócio. Seu espaço digital. Todos os direitos reservados.
      </div>
    </footer>
  );
}
