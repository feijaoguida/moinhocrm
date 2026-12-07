import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasShowcase({ section }: { section?: SaasLandingContent["showcaseSection"] }) {
  const data = section ?? getDefaultSaasLandingContent().showcaseSection;

  return (
    <section
      id="vitrine"
      className="border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface-alt,#F5F7FB)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#2563EB)]">
              {data.eyebrow}
            </p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--theme-on-surface,#11182E)] sm:text-4xl">
              {data.title}
            </h2>
            <p className="text-base leading-relaxed text-[var(--theme-text-secondary,#475569)]">
              {data.subtitle}
            </p>
          </div>
          <a
            href={data.ctaHref}
            style={{
              backgroundImage:
                "var(--theme-gradient, linear-gradient(135deg, #2563EB 0%, #6657E8 100%))",
            }}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[var(--theme-action,#2563EB)] px-6 py-3 text-sm font-semibold text-[var(--theme-on-action,#FFFFFF)] shadow-sm transition-opacity hover:opacity-95"
          >
            {data.ctaLabel}
          </a>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {data.links.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] p-5 transition-all hover:-translate-y-0.5 hover:border-[var(--theme-action,#2563EB)] hover:shadow-md"
            >
              <div className="space-y-2.5">
                <span className="inline-block rounded-full bg-[var(--theme-surface-alt,#F5F7FB)] px-3 py-1 text-[11px] font-bold tracking-wide text-[var(--theme-accent,#6657E8)]">
                  {item.tag}
                </span>
                <h3 className="font-display text-lg font-bold text-[var(--theme-on-surface,#11182E)] group-hover:text-[var(--theme-action,#2563EB)]">
                  {item.label}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--theme-text-secondary,#475569)]">
                  {item.description}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--theme-outline-subtle,#E8EDF7)] pt-3 text-xs font-semibold text-[var(--theme-on-surface,#11182E)]">
                <span className="font-mono text-[11px] text-[var(--theme-text-secondary,#475569)]">
                  {item.href}
                </span>
                <span className="text-[var(--theme-action,#2563EB)] transition-transform group-hover:translate-x-0.5">
                  Visitar →
                </span>
              </div>
            </a>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-white/10 bg-[var(--theme-primary,#11182E)] p-6 text-[var(--theme-on-primary,#FFFFFF)] shadow-xl lg:p-8">
          <div className="max-w-3xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-cyan,#22C6D8)]">
              {data.routingEyebrow}
            </p>
            <h3 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {data.routingTitle}
            </h3>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {data.routingModes.map((mode) => (
              <div
                key={mode.title}
                className="space-y-2.5 rounded-xl border border-white/10 bg-[var(--theme-primary-container,#1B2547)] p-5"
              >
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[var(--theme-cyan,#22C6D8)]">
                  {mode.badge}
                </span>
                <h4 className="font-display text-lg font-bold text-[var(--theme-on-primary,#FFFFFF)]">
                  {mode.title}
                </h4>
                <p className="rounded-md border border-white/10 bg-[var(--theme-primary,#11182E)] px-3 py-1.5 font-mono text-xs text-slate-200">
                  {mode.example}
                </p>
                <p className="text-xs leading-relaxed text-slate-300">{mode.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
