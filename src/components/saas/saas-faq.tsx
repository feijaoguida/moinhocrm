import { SAAS_FAQ_ITEMS } from "@/modules/saas/landing-content";

export function SaasFaq() {
  return (
    <section id="faq" className="border-b border-[#D4D6D9] bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-4xl px-4 lg:px-6">
        <div className="space-y-3 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
            Perguntas Frequentes
          </p>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#241F21] sm:text-4xl">
            Dúvidas técnicas e comerciais sobre o MoinhoCMS
          </h2>
        </div>

        <div className="mt-10 divide-y divide-[#D4D6D9] rounded-lg border border-[#D4D6D9] bg-[#F2F3F4]/40">
          {SAAS_FAQ_ITEMS.map((item) => (
            <details key={item.question} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-[#241F21]">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-display text-xl font-bold text-[#A34C00] transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[#5C5C5C]">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

