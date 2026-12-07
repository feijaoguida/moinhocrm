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
      className="border-b border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface-alt,#F5F7FB)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-action,#2563EB)]">
            {sectionCopy.eyebrow}
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-[var(--theme-on-surface,#11182E)] sm:text-4xl">
            {sectionCopy.title}
          </h2>
          <p className="text-base leading-relaxed text-[var(--theme-text-secondary,#475569)]">
            {sectionCopy.subtitle}
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {effectivePlans.map((plan) => {
            const highlighted = plan.isFeatured;
            return (
              <article
                key={plan.key}
                className={`flex flex-col justify-between rounded-2xl border p-6 ${
                  highlighted
                    ? "border-[var(--theme-action,#2563EB)] bg-[var(--theme-primary,#11182E)] text-[var(--theme-on-primary,#FFFFFF)] shadow-xl"
                    : "border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] text-[var(--theme-on-surface,#11182E)]"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-2xl font-bold">{plan.name}</h3>
                    {plan.badge ? (
                      <span
                        style={{
                          backgroundImage:
                            "var(--theme-gradient, linear-gradient(135deg, #2563EB 0%, #6657E8 100%))",
                        }}
                        className="rounded-full bg-[var(--theme-action,#2563EB)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                      >
                        {plan.badge}
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={`text-sm leading-relaxed ${
                      highlighted ? "text-slate-300" : "text-[var(--theme-text-secondary,#475569)]"
                    }`}
                  >
                    {plan.subtitle}
                  </p>
                  <p
                    className={`border-y py-3 text-xs font-semibold uppercase tracking-wider ${
                      highlighted
                        ? "border-white/15 text-[var(--theme-cyan,#22C6D8)]"
                        : "border-[var(--theme-outline-subtle,#E8EDF7)] text-[var(--theme-action,#2563EB)]"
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
                              ? "text-[var(--theme-cyan,#22C6D8)]"
                              : "text-[var(--theme-action,#2563EB)]"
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
                  style={
                    highlighted
                      ? {
                          backgroundImage:
                            "var(--theme-gradient, linear-gradient(135deg, #2563EB 0%, #6657E8 100%))",
                        }
                      : undefined
                  }
                  className={`mt-8 block rounded-lg px-5 py-3 text-center text-sm font-semibold transition-all ${
                    highlighted
                      ? "bg-[var(--theme-action,#2563EB)] text-white shadow-md hover:opacity-95"
                      : "bg-[var(--theme-primary,#11182E)] text-white hover:bg-[var(--theme-action,#2563EB)]"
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
