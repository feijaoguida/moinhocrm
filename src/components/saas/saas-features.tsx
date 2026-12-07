import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasFeatures({ section }: { section?: SaasLandingContent["featuresSection"] }) {
  const data = section ?? getDefaultSaasLandingContent().featuresSection;

  return (
    <section
      id="recursos"
      className="border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface-alt,#F5F7FB)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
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

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((feature, index) => {
            const isSpanHighlight = data.items.length === 7 && index === 6;
            return (
              <article
                key={`${feature.code}-${feature.title}`}
                className={`flex flex-col justify-between rounded-2xl border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] p-6 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-[var(--theme-action,#2563EB)] hover:shadow-md ${
                  isSpanHighlight ? "md:col-span-2 lg:col-span-3" : ""
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[var(--theme-surface-alt,#F5F7FB)] px-3 py-1 font-display text-xs font-bold tracking-wider text-[var(--theme-action,#2563EB)]">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[var(--theme-cyan,#22C6D8)]"
                        aria-hidden="true"
                      />
                      Pilar {feature.code}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full bg-[var(--theme-accent,#6657E8)]"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[var(--theme-on-surface,#11182E)]">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--theme-text-secondary,#475569)]">
                    {feature.summary}
                  </p>
                </div>

                <ul
                  className={`mt-5 gap-2.5 border-t border-[var(--theme-outline-subtle,#E8EDF7)] pt-4 text-xs text-[var(--theme-on-surface,#11182E)] ${
                    isSpanHighlight ? "grid sm:grid-cols-3" : "space-y-2"
                  }`}
                >
                  {feature.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        className="mt-0.5 font-bold text-[var(--theme-action,#2563EB)]"
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
