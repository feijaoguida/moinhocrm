import { SAAS_PLAN_PROFILES } from "@/modules/saas/landing-content";

export function SaasPlansOverview() {
  return (
    <section id="planos" className="border-b border-[#D4D6D9] bg-[#F2F3F4] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
            Formatos de Implantação
          </p>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#241F21] sm:text-4xl">
            Planos estruturados sob consulta para o momento da sua empresa
          </h2>
          <p className="text-base leading-relaxed text-[#5C5C5C]">
            Todos os formatos contam com isolamento multi-tenant, hospedagem gerenciada e SSR.
            Escolha o perfil que melhor atende sua operação e solicite uma proposta comercial.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {SAAS_PLAN_PROFILES.map((plan) => {
            const isHighlighted = plan.key === "professional";
            return (
              <article
                key={plan.key}
                className={`flex flex-col justify-between rounded-lg border p-6 ${
                  isHighlighted
                    ? "border-[#F58321] bg-[#241F21] text-white shadow-xl"
                    : "border-[#D4D6D9] bg-white text-[#241F21]"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-3xl font-bold uppercase">{plan.name}</h3>
                    {plan.badge ? (
                      <span className="rounded bg-[#F58321] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#241F21]">
                        {plan.badge}
                      </span>
                    ) : null}
                  </div>
                  <p
                    className={`text-sm leading-relaxed ${
                      isHighlighted ? "text-[#D4D6D9]" : "text-[#5C5C5C]"
                    }`}
                  >
                    {plan.subtitle}
                  </p>
                  <p
                    className={`border-y py-3 text-xs font-semibold uppercase tracking-wider ${
                      isHighlighted
                        ? "border-[#3E3739] text-[#F58321]"
                        : "border-[#D4D6D9] text-[#A34C00]"
                    }`}
                  >
                    Proposta sob consulta comercial
                  </p>
                  <ul className="space-y-2.5 text-sm">
                    {plan.included.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 font-bold ${
                            isHighlighted ? "text-[#F58321]" : "text-[#A34C00]"
                          }`}
                        >
                          ✓
                        </span>
                        <span className={isHighlighted ? "text-[#F2F3F4]" : "text-[#241F21]"}>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-2">
                  <a
                    href={`/?plano=${plan.key}#demonstracao`}
                    data-plan-cta={plan.key}
                    className={`inline-flex w-full items-center justify-center rounded px-5 py-3 text-sm font-bold uppercase tracking-wide transition-opacity hover:opacity-90 ${
                      isHighlighted
                        ? "bg-[#F58321] text-[#241F21]"
                        : "bg-[#241F21] text-white hover:bg-[#2E282A]"
                    }`}
                  >
                    {plan.ctaLabel}
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
