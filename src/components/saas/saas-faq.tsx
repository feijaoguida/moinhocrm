import {
  getDefaultSaasLandingContent,
  type SaasLandingContent,
} from "@/modules/saas/landing-service";

export function SaasFaq({ section }: { section?: SaasLandingContent["faqSection"] }) {
  const data = section ?? getDefaultSaasLandingContent().faqSection;

  return (
    <section
      id="faq"
      className="border-b border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-4xl px-4 lg:px-6">
        <div className="space-y-3 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--theme-accent,#A34C00)]">
            {data.eyebrow}
          </p>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[var(--theme-on-surface,#241F21)] sm:text-4xl">
            {data.title}
          </h2>
        </div>

        <div className="mt-10 divide-y divide-[var(--theme-outline,#D4D6D9)] rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)]/40">
          {data.items.map((item) => (
            <details key={item.question} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[var(--theme-on-surface,#241F21)]">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-display text-xl font-bold text-[var(--theme-accent,#A34C00)] transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[var(--theme-text-secondary,#5C5C5C)]">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
