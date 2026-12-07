import Link from "next/link";
import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasShowcase({ section }: { section?: SaasLandingContent["showcaseSection"] }) {
  const data = section ?? getDefaultSaasLandingContent().showcaseSection;

  return (
    <section
      id="vitrine"
      className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-accent,#A34C00)]">
              {data.eyebrow}
            </p>
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--theme-on-surface,#241F21)] sm:text-4xl">
              {data.title}
            </h2>
            <p className="text-base leading-relaxed text-[var(--theme-text-secondary,#5C5C5C)]">
              {data.subtitle}
            </p>
          </div>
          <Link
            href={data.ctaHref}
            className="inline-flex shrink-0 items-center justify-center rounded bg-[var(--theme-primary,#241F21)] px-6 py-3 text-sm font-bold uppercase tracking-wide text-[var(--theme-on-primary,#FFFFFF)] transition-colors hover:bg-[var(--theme-action,#F58321)] hover:text-[var(--theme-on-action,#241F21)]"
          >
            {data.ctaLabel}
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {data.links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] p-5 transition-all hover:border-[var(--theme-action,#F58321)] hover:shadow-md"
            >
              <div className="space-y-2.5">
                <span className="inline-block rounded bg-[var(--theme-surface-alt,#F2F3F4)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--theme-accent,#A34C00)]">
                  {item.tag}
                </span>
                <h3 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)] group-hover:text-[var(--theme-accent,#A34C00)]">
                  {item.label}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--theme-text-secondary,#5C5C5C)]">
                  {item.description}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[var(--theme-outline,#D4D6D9)] pt-3 text-xs font-semibold text-[var(--theme-on-surface,#241F21)]">
                <span className="font-mono text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                  {item.href}
                </span>
                <span className="text-[var(--theme-accent,#A34C00)] transition-transform group-hover:translate-x-0.5">
                  Visitar →
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 rounded-lg border border-white/15 bg-[var(--theme-primary,#241F21)] p-6 text-[var(--theme-on-primary,#FFFFFF)] lg:p-8">
          <div className="max-w-3xl space-y-2">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#F58321)]">
              {data.routingEyebrow}
            </p>
            <h3 className="font-display text-2xl font-bold uppercase sm:text-3xl">
              {data.routingTitle}
            </h3>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {data.routingModes.map((mode) => (
              <div
                key={mode.title}
                className="space-y-2.5 rounded-md border border-white/15 bg-[var(--theme-primary-container,#2E282A)] p-5"
              >
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
                  {mode.badge}
                </span>
                <h4 className="font-display text-xl font-bold uppercase text-[var(--theme-on-primary,#FFFFFF)]">
                  {mode.title}
                </h4>
                <p className="rounded bg-[var(--theme-primary,#241F21)] px-3 py-1.5 font-mono text-xs text-white/90">
                  {mode.example}
                </p>
                <p className="text-xs leading-relaxed text-white/80">{mode.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
