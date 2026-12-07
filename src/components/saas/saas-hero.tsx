import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasHero({ hero }: { hero?: SaasLandingContent["hero"] }) {
  const data = hero ?? getDefaultSaasLandingContent().hero;

  return (
    <section className="relative overflow-hidden border-b border-white/10 bg-[var(--theme-primary,#11182E)] text-[var(--theme-on-primary,#FFFFFF)]">
      {/* Subtle geometric radial glow in Electric Blue, Indigo and Cyan */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(circle at 12% 18%, rgba(37,99,235,0.28), transparent 45%), radial-gradient(circle at 86% 24%, rgba(102,87,232,0.28), transparent 42%), radial-gradient(circle at 75% 88%, rgba(34,198,216,0.14), transparent 36%)",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 lg:grid-cols-12 lg:items-center lg:px-6 lg:py-20">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[var(--theme-primary-container,#1B2547)] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[var(--theme-cyan,#22C6D8)]">
            <span
              className="h-2 w-2 rounded-full bg-[var(--theme-cyan,#22C6D8)]"
              aria-hidden="true"
            />
            <span>{data.eyebrow}</span>
          </div>

          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-[var(--theme-on-primary,#FFFFFF)] sm:text-5xl lg:text-[3.35rem]">
            {data.title}
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            {data.subtitle}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#demonstracao"
              style={{
                backgroundImage:
                  "var(--theme-gradient, linear-gradient(135deg, #2563EB 0%, #6657E8 100%))",
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--theme-action,#2563EB)] px-6 py-3.5 text-sm font-semibold text-[var(--theme-on-action,#FFFFFF)] shadow-lg shadow-blue-950/40 transition-opacity hover:opacity-95"
            >
              <span>{data.primaryCtaLabel}</span>
              <span aria-hidden="true">→</span>
            </a>
            <a
              href={data.secondaryCtaHref}
              className="inline-flex items-center rounded-lg border border-white/20 bg-[var(--theme-primary-container,#1B2547)]/80 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:border-[var(--theme-cyan,#22C6D8)] hover:text-[var(--theme-cyan,#22C6D8)]"
            >
              {data.secondaryCtaLabel}
            </a>
            <a
              href="#recursos"
              className="px-2 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white"
            >
              Conhecer a plataforma
            </a>
          </div>

          <ul className="grid gap-2.5 pt-2 sm:grid-cols-2">
            {data.pillars.map((pillar) => (
              <li
                key={pillar}
                className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-[var(--theme-primary-container,#1B2547)]/70 px-3.5 py-2.5 text-xs leading-snug text-slate-200"
              >
                <span
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--theme-cyan,#22C6D8)]/20 text-[10px] font-bold text-[var(--theme-cyan,#22C6D8)]"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span>{pillar}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Visual Workspace Preview */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-white/15 bg-[var(--theme-primary-container,#1B2547)]/95 p-4 shadow-2xl backdrop-blur sm:p-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
                </span>
                <span className="ml-2 rounded bg-white/10 px-2.5 py-0.5 font-mono text-[11px] text-slate-200">
                  app.rkspace.com.br
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                SSL Ativo · Publicado
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-12">
              {/* Left mini sidebar */}
              <div className="space-y-2 rounded-xl border border-white/10 bg-[var(--theme-primary,#11182E)] p-3 sm:col-span-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--theme-cyan,#22C6D8)]">
                  Espaço da Empresa
                </p>
                <div className="space-y-1 text-xs">
                  <div className="rounded-md bg-[var(--theme-action,#2563EB)]/25 px-2.5 py-1.5 font-medium text-white">
                    Editor Visual
                  </div>
                  <div className="rounded-md px-2.5 py-1.5 text-slate-300">
                    Catálogo &amp; Itens
                  </div>
                  <div className="rounded-md px-2.5 py-1.5 text-slate-300">
                    Conteúdos &amp; Blog
                  </div>
                  <div className="rounded-md px-2.5 py-1.5 text-slate-300">SEO &amp; Metadados</div>
                  <div className="rounded-md px-2.5 py-1.5 text-slate-300">
                    Leads &amp; Contatos
                  </div>
                </div>
              </div>

              {/* Right visual canvas preview */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white p-4 text-[var(--theme-on-surface,#11182E)] sm:col-span-8">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--theme-action,#2563EB)]">
                    suaempresa.com.br
                  </span>
                  <span className="rounded-full bg-[#F5F7FB] px-2 py-0.5 text-[10px] font-semibold text-[var(--theme-accent,#6657E8)]">
                    Tema Próprio
                  </span>
                </div>

                <div className="rounded-lg bg-[#F5F7FB] p-3">
                  <p className="font-display text-sm font-bold text-[#11182E]">
                    Tudo em um só espaço.
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                    Construa páginas, organize produtos, publique conteúdos e conecte seu domínio
                    sem depender de programação.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className="rounded bg-[var(--theme-action,#2563EB)] px-2 py-1 text-[10px] font-semibold text-white">
                      Publicar alteração
                    </span>
                    <span className="rounded border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-700">
                      Preview responsivo
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-slate-200/80 p-2.5">
                    <p className="text-[10px] font-medium text-slate-500">Ambientes</p>
                    <p className="font-display text-base font-bold text-[#11182E]">100% Isolados</p>
                  </div>
                  <div className="rounded-lg border border-slate-200/80 p-2.5">
                    <p className="text-[10px] font-medium text-slate-500">Assistência IA</p>
                    <p className="font-display text-base font-bold text-[var(--theme-accent,#6657E8)]">
                      Com Revisão
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[var(--theme-primary,#11182E)] px-4 py-3 text-xs">
              <span className="text-slate-300">Sites reais rodando agora na plataforma:</span>
              <div className="flex flex-wrap gap-2">
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a
                  href="/moinhomaquinas"
                  className="rounded-md bg-[var(--theme-action,#2563EB)] px-2.5 py-1 font-semibold text-white transition-opacity hover:opacity-90"
                >
                  /moinhomaquinas
                </a>
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a
                  href="/jcbebedouros"
                  className="rounded-md border border-[var(--theme-cyan,#22C6D8)]/40 bg-[var(--theme-cyan,#22C6D8)]/10 px-2.5 py-1 font-semibold text-[var(--theme-cyan,#22C6D8)] transition-colors hover:bg-[var(--theme-cyan,#22C6D8)]/20"
                >
                  /jcbebedouros
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
