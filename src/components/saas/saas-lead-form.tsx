"use client";

import { useState } from "react";
import { getDefaultPlatformPlans, type PlatformPlanView } from "@/modules/plans/service";
import { SAAS_BRAND_NAME } from "@/modules/saas/seo";

function parsePlanParam(raw: string | null | undefined, allowedKeys: string[]): string {
  const trimmed = raw?.trim();
  if (trimmed && allowedKeys.includes(trimmed)) {
    return trimmed;
  }
  return "";
}

export function SaasLeadForm({
  initialPlan,
  plans,
  brandName,
}: {
  initialPlan?: string | null;
  plans?: PlatformPlanView[];
  brandName?: string;
}) {
  const effectiveBrand = brandName?.trim() || SAAS_BRAND_NAME;
  const effectivePlans = plans && plans.length > 0 ? plans : getDefaultPlatformPlans();
  const allowedKeys = effectivePlans.map((p) => p.key);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [segment, setSegment] = useState("");
  const [desiredPlan, setDesiredPlan] = useState<string>(() =>
    parsePlanParam(initialPlan, allowedKeys),
  );
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage(null);

    try {
      const res = await fetch("/api/public/saas-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone: phone.trim() || null,
          company: company.trim() || null,
          segment: segment.trim() || null,
          desiredPlan: desiredPlan || null,
          message,
          source: "saas-landing",
          originPath: typeof window !== "undefined" ? window.location.pathname : "/",
          consentAccepted,
          consentVersion: "v1",
          website,
        }),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: { message?: string };
        } | null;
        setStatus("error");
        setErrorMessage(body?.error?.message ?? "Não foi possível enviar sua solicitação.");
        return;
      }

      setStatus("success");
      setName("");
      setEmail("");
      setPhone("");
      setCompany("");
      setSegment("");
      setDesiredPlan("");
      setMessage("");
      setConsentAccepted(false);
    } catch {
      setStatus("error");
      setErrorMessage("Falha de comunicação ao enviar o formulário. Tente novamente.");
    }
  }

  const inputClassName =
    "mt-1 w-full rounded-lg border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] px-3 py-2.5 text-sm text-[var(--theme-on-surface,#11182E)] focus:border-[var(--theme-action,#2563EB)] focus:outline-none focus:ring-1 focus:ring-[var(--theme-action,#2563EB)]";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-2xl border border-[var(--theme-outline,#DCE3F1)] bg-[var(--theme-surface,#FFFFFF)] p-6 text-[var(--theme-on-surface,#11182E)] shadow-2xl"
    >
      <div className="border-b border-[var(--theme-outline-subtle,#E8EDF7)] pb-3">
        <h3 className="font-display text-2xl font-bold text-[var(--theme-on-surface,#11182E)]">
          Solicitar demonstração da {effectiveBrand}
        </h3>
        <p className="mt-1 text-xs text-[var(--theme-text-secondary,#475569)]">
          Preencha os campos abaixo e nossa equipe entrará em contato para apresentar a plataforma.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="saas-lead-name" className="block text-xs font-semibold uppercase">
            Seu nome *
          </label>
          <input
            id="saas-lead-name"
            name="name"
            required
            placeholder="Nome completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="saas-lead-email" className="block text-xs font-semibold uppercase">
            E-mail corporativo *
          </label>
          <input
            id="saas-lead-email"
            name="email"
            type="email"
            required
            placeholder="voce@suaempresa.com.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="saas-lead-phone" className="block text-xs font-semibold uppercase">
            WhatsApp / Telefone
          </label>
          <input
            id="saas-lead-phone"
            name="phone"
            type="tel"
            placeholder="(00) 00000-0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="saas-lead-company" className="block text-xs font-semibold uppercase">
            Empresa *
          </label>
          <input
            id="saas-lead-company"
            name="company"
            required
            placeholder="Nome da empresa"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="saas-lead-segment" className="block text-xs font-semibold uppercase">
            Segmento de atuação
          </label>
          <input
            id="saas-lead-segment"
            name="segment"
            placeholder="Ex.: Indústria, serviços, comércio, tecnologia"
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className={inputClassName}
          />
        </div>

        <div>
          <label htmlFor="saas-lead-plan" className="block text-xs font-semibold uppercase">
            Formato de interesse
          </label>
          <select
            id="saas-lead-plan"
            name="desiredPlan"
            value={desiredPlan}
            onChange={(e) => setDesiredPlan(parsePlanParam(e.target.value, allowedKeys))}
            className={inputClassName}
          >
            <option value="">Ainda avaliando</option>
            {effectivePlans.map((plan) => (
              <option key={plan.key} value={plan.key}>
                {plan.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="saas-lead-message" className="block text-xs font-semibold uppercase">
          O que você deseja construir ou evoluir? *
        </label>
        <textarea
          id="saas-lead-message"
          name="message"
          required
          minLength={5}
          rows={3}
          placeholder="Ex.: Precisamos de um novo site institucional, catálogo de produtos e domínio próprio."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={inputClassName}
        />
      </div>

      {/* Honeypot anti-spam field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="saas-lead-website">Não preencher</label>
        <input
          id="saas-lead-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-[var(--theme-text-secondary,#475569)]">
        <input
          id="saas-lead-consent"
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[var(--theme-outline,#DCE3F1)] text-[var(--theme-action,#2563EB)] focus:ring-[var(--theme-action,#2563EB)]"
        />
        <span>
          Concordo com o tratamento dos meus dados pessoais para retorno comercial e agendamento da
          demonstração da {effectiveBrand} (LGPD). *
        </span>
      </label>

      {status === "error" && errorMessage ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
          {errorMessage}
        </p>
      ) : null}

      {status === "success" ? (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800"
        >
          Solicitação registrada com sucesso! Nossa equipe comercial entrará em contato pelos canais
          informados.
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === "submitting"}
        style={{
          backgroundImage:
            "var(--theme-gradient, linear-gradient(135deg, #2563EB 0%, #6657E8 100%))",
        }}
        className="w-full rounded-lg bg-[var(--theme-action,#2563EB)] px-5 py-3 text-sm font-semibold text-[var(--theme-on-action,#FFFFFF)] shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
      >
        {status === "submitting" ? "Enviando solicitação..." : "Quero agendar minha demonstração"}
      </button>
    </form>
  );
}
