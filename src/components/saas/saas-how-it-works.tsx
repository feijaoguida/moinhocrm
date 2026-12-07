import { SAAS_ONBOARDING_STEPS } from "@/modules/saas/landing-content";

export function SaasHowItWorks() {
  return (
    <section id="como-funciona" className="border-b border-[#D4D6D9] bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
            Como Funciona
          </p>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#241F21] sm:text-4xl">
            Do provisionamento ao domínio próprio em 3 passos diretos
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {SAAS_ONBOARDING_STEPS.map((item) => (
            <div
              key={item.step}
              className="relative rounded-lg border border-[#D4D6D9] bg-[#F2F3F4]/50 p-6"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded bg-[#241F21] font-display text-xl font-bold text-[#F58321]">
                {item.step}
              </span>
              <h3 className="mt-4 font-display text-2xl font-bold uppercase text-[#241F21]">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5C5C]">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
