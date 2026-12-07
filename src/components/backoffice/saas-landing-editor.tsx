"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SaasLandingContent } from "@/modules/saas/landing-service";

export function SaasLandingEditor({
  initialContent,
  initialCustomized,
}: {
  initialContent: SaasLandingContent;
  initialCustomized: boolean;
}) {
  const router = useRouter();
  const [content, setContent] = useState<SaasLandingContent>(initialContent);
  const [isCustomized, setIsCustomized] = useState(initialCustomized);
  const [pillarsText, setPillarsText] = useState(initialContent.hero.pillars.join("\n"));
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage(null);
    setErrorMessage(null);
    setSaving(true);
    try {
      const payload: SaasLandingContent = {
        ...content,
        hero: {
          ...content.hero,
          pillars: pillarsText
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
        },
      };

      const res = await fetch("/api/backoffice/landing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => null)) as {
        content?: SaasLandingContent;
        isCustomized?: boolean;
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.content) {
        setErrorMessage(body?.error?.message ?? "Erro ao salvar conteúdo da landing page.");
        return;
      }

      setContent(body.content);
      setPillarsText(body.content.hero.pillars.join("\n"));
      setIsCustomized(Boolean(body.isCustomized));
      setMessage("Landing page da plataforma atualizada e publicada na raiz /.");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!window.confirm("Restaurar os textos originais de fábrica da landing page?")) return;
    setMessage(null);
    setErrorMessage(null);
    setResetting(true);
    try {
      const res = await fetch("/api/backoffice/landing", { method: "DELETE" });
      const body = (await res.json().catch(() => null)) as {
        content?: SaasLandingContent;
        isCustomized?: boolean;
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.content) {
        setErrorMessage(body?.error?.message ?? "Erro ao restaurar padrões.");
        return;
      }

      setContent(body.content);
      setPillarsText(body.content.hero.pillars.join("\n"));
      setIsCustomized(Boolean(body.isCustomized));
      setMessage("Textos padrão restaurados com sucesso.");
      router.refresh();
    } finally {
      setResetting(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-4">
        <div className="space-y-0.5 text-xs">
          <p className="font-semibold text-[var(--platform-on-surface,#11182E)]">
            Status:{" "}
            <span
              className={
                isCustomized ? "text-[var(--platform-action,#2563EB)]" : "text-emerald-700"
              }
            >
              {isCustomized ? "Personalizada via Backoffice" : "Padrão de fábrica"}
            </span>
          </p>
          <p className="text-[var(--platform-text-secondary,#475569)]">
            Os cards da seção de planos vêm automaticamente de{" "}
            <Link
              href="/backoffice/plans"
              className="font-semibold text-[var(--platform-action,#2563EB)] underline"
            >
              Planos SaaS
            </Link>
            , e as cores seguem{" "}
            <Link
              href="/backoffice/settings"
              className="font-semibold text-[var(--platform-action,#2563EB)] underline"
            >
              Identidade &amp; Tema Global
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/"
            target="_blank"
            className="rounded border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-xs font-semibold uppercase text-[var(--platform-on-surface,#11182E)] hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
          >
            Visualizar / ↗
          </Link>
          <button
            type="button"
            disabled={resetting || !isCustomized}
            onClick={() => void handleReset()}
            className="rounded border border-red-200 px-3 py-2 text-xs font-semibold uppercase text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            {resetting ? "Restaurando..." : "Restaurar Padrões"}
          </button>
        </div>
      </div>

      {message ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
          {errorMessage}
        </p>
      ) : null}

      <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
          1. Hero Principal
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Eyebrow
            </label>
            <input
              required
              value={content.hero.eyebrow}
              onChange={(e) =>
                setContent((prev) => ({ ...prev, hero: { ...prev.hero, eyebrow: e.target.value } }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              CTA Primário
            </label>
            <input
              required
              value={content.hero.primaryCtaLabel}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, primaryCtaLabel: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Headline (H1)
            </label>
            <input
              required
              value={content.hero.title}
              onChange={(e) =>
                setContent((prev) => ({ ...prev, hero: { ...prev.hero, title: e.target.value } }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Subtítulo
            </label>
            <textarea
              required
              rows={3}
              value={content.hero.subtitle}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, subtitle: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              CTA Secundário (Rótulo)
            </label>
            <input
              required
              value={content.hero.secondaryCtaLabel}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, secondaryCtaLabel: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              CTA Secundário (Link)
            </label>
            <input
              required
              value={content.hero.secondaryCtaHref}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, secondaryCtaHref: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Pilares do Hero (1 por linha)
            </label>
            <textarea
              rows={4}
              value={pillarsText}
              onChange={(e) => setPillarsText(e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
          2. Cabeçalhos das Seções
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Título de Recursos
            </label>
            <input
              required
              value={content.featuresSection.title}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  featuresSection: { ...prev.featuresSection, title: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Título da Vitrine
            </label>
            <input
              required
              value={content.showcaseSection.title}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  showcaseSection: { ...prev.showcaseSection, title: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Título Como Funciona
            </label>
            <input
              required
              value={content.howItWorksSection.title}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  howItWorksSection: { ...prev.howItWorksSection, title: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Título da Seção de Planos
            </label>
            <input
              required
              value={content.plansSection.title}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  plansSection: { ...prev.plansSection, title: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
              Subtítulo da Seção de Planos
            </label>
            <textarea
              rows={2}
              required
              value={content.plansSection.subtitle}
              onChange={(e) =>
                setContent((prev) => ({
                  ...prev,
                  plansSection: { ...prev.plansSection, subtitle: e.target.value },
                }))
              }
              className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
            3. Recursos (Módulos)
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {content.featuresSection.items.map((item, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)]/40 p-4"
            >
              <div className="flex gap-2">
                <input
                  value={item.code}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      featuresSection: {
                        ...prev.featuresSection,
                        items: prev.featuresSection.items.map((it, i) =>
                          i === idx ? { ...it, code: e.target.value } : it,
                        ),
                      },
                    }))
                  }
                  className="w-16 rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-2 py-1 font-mono text-xs"
                />
                <input
                  value={item.title}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      featuresSection: {
                        ...prev.featuresSection,
                        items: prev.featuresSection.items.map((it, i) =>
                          i === idx ? { ...it, title: e.target.value } : it,
                        ),
                      },
                    }))
                  }
                  className="flex-1 rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-2 py-1 text-sm font-semibold"
                />
              </div>
              <textarea
                rows={2}
                value={item.summary}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    featuresSection: {
                      ...prev.featuresSection,
                      items: prev.featuresSection.items.map((it, i) =>
                        i === idx ? { ...it, summary: e.target.value } : it,
                      ),
                    },
                  }))
                }
                className="w-full rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-2 py-1 text-xs"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-[var(--platform-outline,#DCE3F1)] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold uppercase text-[var(--platform-on-surface,#11182E)]">
            4. Perguntas Frequentes (FAQ) &amp; Rodapé
          </h2>
          <button
            type="button"
            onClick={() =>
              setContent((prev) => ({
                ...prev,
                faqSection: {
                  ...prev.faqSection,
                  items: [
                    ...prev.faqSection.items,
                    {
                      question: "Nova pergunta frequente",
                      answer: "Resposta detalhada sobre a plataforma.",
                    },
                  ],
                },
              }))
            }
            className="rounded border border-[var(--platform-outline,#DCE3F1)] px-3 py-1.5 text-xs font-semibold uppercase hover:bg-[var(--platform-surface-alt,#F5F7FB)]"
          >
            + Adicionar FAQ
          </button>
        </div>

        <div className="space-y-3">
          {content.faqSection.items.map((faq, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-md border border-[var(--platform-outline,#DCE3F1)] bg-[var(--platform-surface-alt,#F5F7FB)]/40 p-4"
            >
              <div className="flex items-center gap-2">
                <input
                  value={faq.question}
                  onChange={(e) =>
                    setContent((prev) => ({
                      ...prev,
                      faqSection: {
                        ...prev.faqSection,
                        items: prev.faqSection.items.map((f, i) =>
                          i === idx ? { ...f, question: e.target.value } : f,
                        ),
                      },
                    }))
                  }
                  className="flex-1 rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-1.5 text-sm font-semibold"
                />
                {content.faqSection.items.length > 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setContent((prev) => ({
                        ...prev,
                        faqSection: {
                          ...prev.faqSection,
                          items: prev.faqSection.items.filter((_, i) => i !== idx),
                        },
                      }))
                    }
                    className="rounded border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Remover
                  </button>
                ) : null}
              </div>
              <textarea
                rows={2}
                value={faq.answer}
                onChange={(e) =>
                  setContent((prev) => ({
                    ...prev,
                    faqSection: {
                      ...prev.faqSection,
                      items: prev.faqSection.items.map((f, i) =>
                        i === idx ? { ...f, answer: e.target.value } : f,
                      ),
                    },
                  }))
                }
                className="w-full rounded border border-[var(--platform-outline,#DCE3F1)] bg-white px-3 py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-[var(--platform-text-secondary,#475569)]">
            Descrição do Rodapé
          </label>
          <textarea
            rows={2}
            required
            value={content.footer.description}
            onChange={(e) =>
              setContent((prev) => ({
                ...prev,
                footer: { description: e.target.value },
              }))
            }
            className="mt-1 w-full rounded-md border border-[var(--platform-outline,#DCE3F1)] px-3 py-2 text-sm"
          />
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-[var(--platform-action,#2563EB)] px-6 py-3 text-xs font-bold uppercase tracking-wide text-[var(--platform-on-action,#FFFFFF)] hover:opacity-90 disabled:opacity-60"
        >
          {saving ? "Salvando..." : "Salvar e Publicar Landing Page"}
        </button>
      </div>
    </form>
  );
}
