import Link from "next/link";
import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasHero({ hero }: { hero?: SaasLandingContent["hero"] }) {
  const data = hero ?? getDefaultSaasLandingContent().hero;

  return (
    <section className="border-b border-white/15 bg-[var(--theme-primary,#241F21)] text-[var(--theme-on-primary,#FFFFFF)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-12 lg:items-center lg:px-6 lg:py-20">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[var(--theme-primary-container,#2E282A)] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[var(--theme-action,#F58321)]">
            <span
              className="h-2 w-2 rounded-full bg-[var(--theme-action,#F58321)]"
              aria-hidden="true"
            />
            <span>{data.eyebrow}</span>
          </div>

          <h1 className="font-display text-4xl font-bold uppercase leading-[1.03] tracking-tight sm:text-5xl lg:text-6xl">
            {data.title}
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            {data.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#demonstracao"
              className="rounded bg-[var(--theme-action,#F58321)] px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-[var(--theme-on-action,#241F21)] shadow-md transition-opacity hover:opacity-90"
            >
              {data.primaryCtaLabel}
            </a>
            <Link
              href={data.secondaryCtaHref}
              className="rounded border border-white/30 bg-[var(--theme-primary-container,#2E282A)] px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-[var(--theme-on-primary,#FFFFFF)] transition-colors hover:border-[var(--theme-action,#F58321)] hover:text-[var(--theme-action,#F58321)]"
            >
              {data.secondaryCtaLabel}
            </Link>
          </div>

          <ul className="grid gap-2.5 pt-2 sm:grid-cols-2">
            {data.pillars.map((pillar) => (
              <li
                key={pillar}
                className="flex items-start gap-2 rounded border border-white/15 bg-[var(--theme-primary-container,#2E282A)]/60 px-3 py-2.5 text-xs leading-snug text-white/90"
              >
                <span
                  className="mt-0.5 font-bold text-[var(--theme-action,#F58321)]"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span>{pillar}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl border border-white/15 bg-[var(--theme-primary-container,#2E282A)] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="font-mono text-xs text-white/75">painel.empresa.com.br / admin</span>
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                Multi-Tenant Ativo
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div className="rounded-lg border border-white/15 bg-[var(--theme-primary,#241F21)] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  Fluxo Editorial Seguro
                </p>
                <p className="mt-1 text-sm font-semibold text-white">
                  Rascunho → Preview Responsivo → Aprovação → Publicação
                </p>
                <p className="mt-1 text-xs text-white/75">
                  Edite seções sem alterar o site no ar até aprovar a revisão.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-white/15 bg-[var(--theme-primary,#241F21)] p-3.5">
                  <p className="font-display text-2xl font-bold text-[var(--theme-action,#F58321)]">
                    17
                  </p>
                  <p className="text-xs text-white/80">Blocos tipados no Page Builder</p>
                </div>
                <div className="rounded-lg border border-white/15 bg-[var(--theme-primary,#241F21)] p-3.5">
                  <p className="font-display text-2xl font-bold text-[var(--theme-action,#F58321)]">
                    100%
                  </p>
                  <p className="text-xs text-white/80">Isolamento lógico por tenant</p>
                </div>
              </div>

              <div className="rounded-lg border border-white/15 bg-[var(--theme-primary,#241F21)] p-4">
                <p className="text-xs font-semibold text-white">Demonstração em produção agora:</p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <Link
                    href="/moinhomaquinas"
                    className="rounded bg-[var(--theme-action,#F58321)] px-2.5 py-1 font-bold text-[var(--theme-on-action,#241F21)] hover:opacity-90"
                  >
                    /moinhomaquinas
                  </Link>
                  <Link
                    href="/moinhomaquinas/equipamentos"
                    className="rounded border border-white/20 px-2.5 py-1 text-white/90 hover:border-[var(--theme-action,#F58321)]"
                  >
                    /equipamentos
                  </Link>
                  <Link
                    href="/moinhomaquinas/projetos"
                    className="rounded border border-white/20 px-2.5 py-1 text-white/90 hover:border-[var(--theme-action,#F58321)]"
                  >
                    /projetos
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
