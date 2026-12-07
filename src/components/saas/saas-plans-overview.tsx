import { getDefaultPlatformPlans, type PlatformPlanView } from "@/modules/plans/service";
import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasPlansOverview({
  plans,
  section,
}: {
  plans?: PlatformPlanView[];
  section?: SaasLandingContent["plansSection"];
}) {
  const effectivePlans = plans && plans.length > 0 ? plans : getDefaultPlatformPlans();
  const sectionCopy = section ?? getDefaultSaasLandingContent().plansSection;

  return (
    <section
      id="planos"
      className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-accent,#A34C00)]">
            {sectionCopy.eyebrow}
          </p>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--theme-on-surface,#241F21)] sm:text-4xl">
            {sectionCopy.title}
          </h2>
          <p className="text-base leading-relaxed text-[var(--theme-text-secondary,#5C5C5C)]">
            {sectionCopy.subtitle}
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {effectivePlans.map((plan) => {
            const highlighted = plan.isFeatured;
            return (
              <article
                key={plan.key}
                className={`flex flex-col justify-between rounded-lg border p-6 ${
                  highlighted
                    ? "border-[var(--theme-action,#F58321)] bg-[var(--theme-primary,#241F21)] text-[var(--theme-on-primary,#FFFFFF)] shadow-xl"
                    : "border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] text-[var(--theme-on-surface,#241F21)]"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-3xl font-bold uppercase">{plan.name}</h3>
                    {plan.badge ? (
                      <span className="rounded bg-[var(--theme-action,#F58321)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--theme-on-action,#241F21)]">
                        {plan.badge}
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={`text-sm leading-relaxed ${
                      highlighted ? "text-white/80" : "text-[var(--theme-text-secondary,#5C5C5C)]"
                    }`}
                  >
                    {plan.subtitle}
                  </p>
                  <p
                    className={`border-y py-3 text-xs font-semibold uppercase tracking-wider ${
                      highlighted
                        ? "border-white/15 text-[var(--theme-action,#F58321)]"
                        : "border-[var(--theme-outline,#D4D6D9)] text-[var(--theme-accent,#A34C00)]"
                    }`}
                  >
                    {plan.priceLabel}
                  </p>

                  <ul className="space-y-2.5 text-sm">
                    {plan.features.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span
                          className={`mt-0.5 font-bold ${
                            highlighted
                              ? "text-[var(--theme-action,#F58321)]"
                              : "text-[var(--theme-accent,#A34C00)]"
                          }`}
                          aria-hidden="true"
                        >
                          ✓
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={`/?plano=${encodeURIComponent(plan.key)}#demonstracao`}
                  className={`mt-8 block rounded px-5 py-3 text-center text-sm font-bold uppercase tracking-wide transition-colors ${
                    highlighted
                      ? "bg-[var(--theme-action,#F58321)] text-[var(--theme-on-action,#241F21)] hover:opacity-90"
                      : "bg-[var(--theme-primary,#241F21)] text-[var(--theme-on-primary,#FFFFFF)] hover:bg-[var(--theme-action,#F58321)] hover:text-[var(--theme-on-action,#241F21)]"
                  }`}
                >
                  {plan.ctaLabel}
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
