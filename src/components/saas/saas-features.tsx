import { SAAS_FEATURES } from "@/modules/saas/landing-content";

export function SaasFeatures() {
  return (
    <section id="recursos" className="border-b border-[#D4D6D9] bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 lg:px-6">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#A34C00]">
            Recursos da Plataforma
          </p>
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#241F21] sm:text-4xl">
            Tudo o que sua operação B2B precisa para publicar, ranquear e gerar orçamentos
          </h2>
          <p className="text-base leading-relaxed text-[#5C5C5C]">
            Cada módulo do MoinhoCMS foi construído especificamente para empresas e indústrias que
            vendem soluções técnicas sob consulta — sem remendos de plugins nem dependência de
            terceiros para edições do dia a dia.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SAAS_FEATURES.map((feature) => (
            <article
              key={feature.code}
              className="flex flex-col justify-between rounded-lg border border-[#D4D6D9] bg-[#F2F3F4]/60 p-6 transition-colors hover:border-[#F58321]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold uppercase tracking-widest text-[#A34C00]">
                    Módulo {feature.code}
                  </span>
                  <span className="h-2 w-2 rounded-full bg-[#F58321]" aria-hidden="true" />
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-[#241F21]">
                  {feature.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#5C5C5C]">{feature.summary}</p>
              </div>

              <ul className="mt-5 space-y-2 border-t border-[#D4D6D9] pt-4 text-xs text-[#241F21]">
                {feature.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="font-bold text-[#A34C00]" aria-hidden="true">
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

