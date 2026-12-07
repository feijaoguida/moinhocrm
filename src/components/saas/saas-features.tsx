import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasFeatures({ section }: { section?: SaasLandingContent["featuresSection"] }) {
  const data = section ?? getDefaultSaasLandingContent().featuresSection;

  return (
    <section
      id="recursos"
      className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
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

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((feature) => (
            <article
              key={`${feature.code}-${feature.title}`}
              className="flex flex-col justify-between rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]/60 p-6 transition-colors hover:border-[var(--theme-action,#F58321)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold uppercase tracking-widest text-[var(--theme-accent,#A34C00)]">
                    Módulo {feature.code}
                  </span>
                  <span
                    className="h-2 w-2 rounded-full bg-[var(--theme-action,#F58321)]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--theme-text-secondary,#5C5C5C)]">
                  {feature.summary}
                </p>
              </div>

              <ul className="mt-5 space-y-2 border-t border-[var(--theme-outline,#D4D6D9)] pt-4 text-xs text-[var(--theme-on-surface,#241F21)]">
                {feature.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span
                      className="font-bold text-[var(--theme-accent,#A34C00)]"
                      aria-hidden="true"
                    >
                      ▸
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
