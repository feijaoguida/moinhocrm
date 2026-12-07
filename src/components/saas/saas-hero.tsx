import Link from "next/link";
import { SAAS_HERO_PILLARS } from "@/modules/saas/landing-content";

export function SaasHero() {
  return (
    <section className="relative overflow-hidden border-b border-[#3E3739] bg-[#241F21] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,131,33,0.18),transparent_48%)]"
      />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 lg:grid-cols-12 lg:items-center lg:px-6 lg:py-24">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F58321]/40 bg-[#2E282A] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#F58321]">
            <span className="h-2 w-2 rounded-full bg-[#F58321]" />
            CMS Multi-Tenant para Indústrias e Empresas B2B
          </div>

          <h1 className="font-display text-4xl font-extrabold uppercase leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Seu site industrial e catálogo técnico no ar com{" "}
            <span className="text-[#F58321]">autonomia total</span> e domínio próprio
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-[#D4D6D9] sm:text-lg">
            O <strong className="text-white">MoinhoCMS</strong> reúne Page Builder visual, catálogo
            de equipamentos sob consulta, SEO técnico, Copiloto de IA com revisão humana e captação
            de leads LGPD em uma plataforma SaaS pronta para operar no seu domínio{" "}
            <span className="font-mono text-sm text-[#F58321]">.com.br</span>.
          </p>

          <ul className="grid gap-2.5 pt-1 sm:grid-cols-2">
            {SAAS_HERO_PILLARS.map((pillar) => (
              <li key={pillar} className="flex items-start gap-2.5 text-sm text-[#F2F3F4]">
                <span
                  aria-hidden="true"
                  className="mt-1 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm bg-[#F58321] text-[10px] font-bold text-[#241F21]"
                >
                  ✓
                </span>
                <span>{pillar}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <a
              href="#demonstracao"
              className="inline-flex items-center justify-center rounded bg-[#F58321] px-6 py-3.5 text-sm font-bold uppercase tracking-wide text-[#241F21] transition-opacity hover:opacity-90"
            >
              Solicitar Demonstração
            </a>
            <Link
              href="/moinhomaquinas"
              className="inline-flex items-center justify-center rounded border border-[#5A5255] bg-[#2E282A] px-6 py-3.5 text-sm font-semibold uppercase tracking-wide text-white transition-colors hover:border-[#F58321] hover:text-[#F58321]"
            >
              Ver Demo ao Vivo (/moinhomaquinas) →
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-lg border border-[#3E3739] bg-[#2E282A] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#3E3739] pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#F58321]">
                  Arquitetura SaaS Pronta para Produção
                </p>
                <p className="mt-0.5 font-display text-2xl font-bold uppercase text-white">
                  Painel Único, Sites Isolados
                </p>
              </div>
              <span className="rounded bg-[#241F21] px-2.5 py-1 font-mono text-[11px] text-[#B8B5B7]">
                SSR · HTTPS
              </span>
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded border border-[#3E3739] bg-[#241F21] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wide text-[#F58321]">
                    Site Público do Cliente
                  </span>
                  <span className="font-mono text-[#B8B5B7]">/moinhomaquinas</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D4D6D9]">
                  Páginas montadas no Page Builder, catálogo técnico sob consulta, cases, artigos e
                  orçamentos com LGPD.
                </p>
              </div>

              <div className="rounded border border-[#3E3739] bg-[#241F21] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wide text-white">
                    Painel Editorial da Empresa
                  </span>
                  <span className="font-mono text-[#B8B5B7]">/admin</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D4D6D9]">
                  Edição visual de blocos, rascunho vs. publicado, biblioteca de mídia, Copiloto IA,
                  SEO, domínios DNS e gestão de leads.
                </p>
              </div>

              <div className="rounded border border-[#3E3739] bg-[#241F21] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold uppercase tracking-wide text-white">
                    Governança Multi-Tenant
                  </span>
                  <span className="font-mono text-[#B8B5B7]">/backoffice</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#D4D6D9]">
                  Provisionamento de novos clientes com administrador inicial, isolamento por tenant
                  e verificação automática de domínios.
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#3E3739] pt-4 text-xs text-[#B8B5B7]">
              <span>Navegue agora no ambiente demonstrativo:</span>
              <Link
                href="/moinhomaquinas"
                className="font-semibold text-[#F58321] underline-offset-4 hover:underline"
              >
                Abrir /moinhomaquinas
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

