import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasHowItWorks({ section }: { section?: SaasLandingContent["howItWorksSection"] }) {
  const data = section ?? getDefaultSaasLandingContent().howItWorksSection;

  return (
    <section
      id="como-funciona"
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
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {data.steps.map((item) => (
            <div
              key={`${item.step}-${item.title}`}
              className="relative rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]/50 p-6"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded bg-[var(--theme-primary,#241F21)] font-display text-xl font-bold text-[var(--theme-action,#F58321)]">
                {item.step}
              </span>
              <h3 className="mt-4 font-display text-2xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--theme-text-secondary,#5C5C5C)]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
