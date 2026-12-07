import Link from "next/link";
import { SAAS_ROUTING_MODES, SAAS_SHOWCASE_LINKS } from "@/modules/saas/landing-content";

export function SaasShowcase() {
  return (
    <section id="vitrine" className="border-b border-[#D4D6D9] bg-[#F2F3F4] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
              Vitrine Real em Produção
            </p>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#241F21] sm:text-4xl">
              Navegue agora pelo site da Moinho Máquinas rodando dentro do MoinhoCMS
            </h2>
            <p className="text-base leading-relaxed text-[#5C5C5C]">
              Em vez de telas estáticas, teste uma operação industrial completa rodando na própria
              arquitetura multi-tenant da plataforma, com páginas do Page Builder, catálogo técnico,
              cases e formulário de orçamento.
            </p>
          </div>
          <Link
            href="/moinhomaquinas"
            className="inline-flex shrink-0 items-center justify-center rounded bg-[#241F21] px-6 py-3 text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-[#F58321] hover:text-[#241F21]"
          >
            Abrir Site Demonstrativo →
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {SAAS_SHOWCASE_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between rounded-lg border border-[#D4D6D9] bg-white p-5 transition-all hover:border-[#F58321] hover:shadow-md"
            >
              <div className="space-y-2.5">
                <span className="inline-block rounded bg-[#F2F3F4] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#A34C00]">
                  {item.tag}
                </span>
                <h3 className="font-display text-xl font-bold uppercase text-[#241F21] group-hover:text-[#A34C00]">
                  {item.label}
                </h3>
                <p className="text-sm leading-relaxed text-[#5C5C5C]">{item.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#D4D6D9] pt-3 text-xs font-semibold text-[#241F21]">
                <span className="font-mono text-[11px] text-[#5C5C5C]">{item.href}</span>
                <span className="text-[#A34C00] group-hover:translate-x-0.5 transition-transform">
                  Visitar →
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 rounded-lg border border-[#3E3739] bg-[#241F21] p-6 text-white lg:p-8">
          <div className="max-w-3xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[#F58321]">
              Roteamento Multi-Tenant Híbrido
            </p>
            <h3 className="font-display text-2xl font-bold uppercase sm:text-3xl">
              Evolua do endereço imediato para o domínio próprio sem refazer o site
            </h3>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {SAAS_ROUTING_MODES.map((mode) => (
              <div
                key={mode.title}
                className="rounded-md border border-[#3E3739] bg-[#2E282A] p-5 space-y-2.5"
              >
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#F58321]">
                  {mode.badge}
                </span>
                <h4 className="font-display text-xl font-bold uppercase text-white">
                  {mode.title}
                </h4>
                <p className="rounded bg-[#241F21] px-3 py-1.5 font-mono text-xs text-[#F2F3F4]">
                  {mode.example}
                </p>
                <p className="text-xs leading-relaxed text-[#D4D6D9]">{mode.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

