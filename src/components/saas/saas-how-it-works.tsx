import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasHowItWorks({ section }: { section?: SaasLandingContent["howItWorksSection"] }) {
  const data = section ?? getDefaultSaasLandingContent().howItWorksSection;

  return (
    <section
      id="como-funciona"
      className="border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#2563EB)]">
            {data.eyebrow}
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--theme-on-surface,#11182E)] sm:text-4xl">
            {data.title}
          </h2>
        </div>

        <div
          className={`mt-10 grid gap-6 sm:grid-cols-2 ${
            data.steps.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"
          }`}
        >
          {data.steps.map((item) => (
            <div
              key={`${item.step}-${item.title}`}
              className="relative rounded-2xl border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface-alt,#F5F7FB)]/70 p-6 transition-colors hover:border-[var(--theme-action,#2563EB)]"
            >
              <span
                style={{
                  backgroundImage:
                    "var(--theme-gradient, linear-gradient(135deg, #2563EB 0%, #6657E8 100%))",
                }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--theme-action,#2563EB)] font-display text-base font-bold text-white shadow-sm"
              >
                {item.step}
              </span>
              <h3 className="mt-4 font-display text-xl font-bold text-[var(--theme-on-surface,#11182E)]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--theme-text-secondary,#475569)]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
