"use client";

import { useState } from "react";
import { withBasePath } from "@/modules/tenants/reserved-slugs";
import type { ThemeKey } from "@/modules/themes/registry";

export function QuoteRequestForm({
  productId,
  productName,
  source = "contact-form",
  variant = "default",
  themeKey = "industrial-default",
  whatsappHref,
  basePath = "",
}: {
  productId?: string;
  productName?: string;
  source?: string;
  variant?: "default" | "sidebar";
  themeKey?: ThemeKey;
  whatsappHref?: string;
  basePath?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [website, setWebsite] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [message, setMessage] = useState(
    productName ? `Solicito informações técnicas e orçamento para: ${productName}.` : "",
  );
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSidebar = variant === "sidebar";
  const isAqua = themeKey === "aqua-clean";
  const resolvedWhatsappHref = whatsappHref
    ? productName
      ? `${whatsappHref}?text=${encodeURIComponent(`Tenho interesse no equipamento ${productName}`)}`
      : whatsappHref
    : null;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage(null);

    try {
      const res = await fetch(withBasePath(basePath, "/api/public/leads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: productId ?? null,
          name,
          email,
          phone: phone.trim() || null,
          company: company.trim() || null,
          message,
          source,
          originPath: typeof window !== "undefined" ? window.location.pathname : null,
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
      if (!productName) {
        setMessage("");
      }
    } catch {
      setStatus("error");
      setErrorMessage("Falha de comunicação ao enviar o formulário.");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-md border border-[#D4D6D9] bg-[#F2F3F4] p-6"
    >
      {isSidebar ? (
        <div className="space-y-1 border-b border-[#D4D6D9] pb-4">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[#A34C00]">
            Cotação Direta de Fábrica
          </span>
          <h2 className="font-display text-2xl font-bold uppercase text-[#241F21]">
            Solicitar Orçamento deste Equipamento
          </h2>
        </div>
      ) : (
        <h2 className="font-display text-2xl font-bold uppercase text-[#241F21]">
          {productName ? `Solicitar orçamento — ${productName}` : "Solicitar contato ou orçamento"}
        </h2>
      )}

      {isSidebar && productName ? (
        <div>
          <label
            htmlFor="lead-product-name"
            className="block text-xs font-semibold uppercase tracking-wide text-[#241F21]"
          >
            Equipamento selecionado
          </label>
          <input
            id="lead-product-name"
            type="text"
            readOnly
            value={productName}
            className="mt-1 w-full rounded border border-[#D4D6D9] bg-[#E5E7EB] px-3 py-2.5 text-sm font-semibold text-[#241F21]"
          />
        </div>
      ) : null}

      <div className={isSidebar ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
        <div>
          <label
            htmlFor="lead-name"
            className={`block font-semibold text-[#241F21] ${isSidebar ? "text-xs uppercase tracking-wide" : "text-sm"}`}
          >
            Seu nome *
          </label>
          <input
            id="lead-name"
            required
            placeholder="Nome completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 w-full rounded border border-[#D4D6D9] bg-white px-3 py-2.5 text-sm text-[#241F21] focus:border-[#F58321] focus:outline-none focus:ring-1 focus:ring-[#F58321]"
          />
        </div>

        <div className={isSidebar ? "" : "sm:order-4"}>
          <label
            htmlFor="lead-company"
            className={`block font-semibold text-[#241F21] ${isSidebar ? "text-xs uppercase tracking-wide" : "text-sm"}`}
          >
            {isSidebar ? "Empresa *" : "Empresa"}
          </label>
          <input
            id="lead-company"
            required={isSidebar}
            placeholder="Razão social ou nome fantasia"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="mt-1 w-full rounded border border-[#D4D6D9] bg-white px-3 py-2.5 text-sm text-[#241F21] focus:border-[#F58321] focus:outline-none focus:ring-1 focus:ring-[#F58321]"
          />
        </div>

        <div className={isSidebar ? "" : "sm:order-3"}>
          <label
            htmlFor="lead-phone"
            className={`block font-semibold text-[#241F21] ${isSidebar ? "text-xs uppercase tracking-wide" : "text-sm"}`}
          >
            {isSidebar ? "WhatsApp / Telefone *" : "WhatsApp / Telefone"}
          </label>
          <input
            id="lead-phone"
            type="tel"
            required={isSidebar}
            placeholder="(00) 00000-0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded border border-[#D4D6D9] bg-white px-3 py-2.5 text-sm text-[#241F21] focus:border-[#F58321] focus:outline-none focus:ring-1 focus:ring-[#F58321]"
          />
        </div>

        <div className={isSidebar ? "" : "sm:order-2"}>
          <label
            htmlFor="lead-email"
            className={`block font-semibold text-[#241F21] ${isSidebar ? "text-xs uppercase tracking-wide" : "text-sm"}`}
          >
            E-mail corporativo *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            placeholder="voce@empresa.com.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded border border-[#D4D6D9] bg-white px-3 py-2.5 text-sm text-[#241F21] focus:border-[#F58321] focus:outline-none focus:ring-1 focus:ring-[#F58321]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="lead-message"
          className={`block font-semibold text-[#241F21] ${isSidebar ? "text-xs uppercase tracking-wide" : "text-sm"}`}
        >
          Detalhes da necessidade / aplicação *
        </label>
        <textarea
          id="lead-message"
          required
          minLength={5}
          rows={isSidebar ? 3 : 4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1 w-full rounded border border-[#D4D6D9] bg-white px-3 py-2.5 text-sm text-[#241F21] focus:border-[#F58321] focus:outline-none focus:ring-1 focus:ring-[#F58321]"
        />
      </div>

      {/* Honeypot anti-spam field */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="lead-website">Não preencher</label>
        <input
          id="lead-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-[#5C5C5C]">
        <input
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#D4D6D9] text-[#F58321] focus:ring-[#F58321]"
        />
        <span>
          Concordo com o tratamento dos meus dados pessoais para atendimento técnico e comercial
          desta solicitação (LGPD). *
        </span>
      </label>

      {status === "error" && errorMessage ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {errorMessage}
        </p>
      ) : null}

      {status === "success" ? (
        <p role="status" className="rounded bg-emerald-50 p-3 text-sm text-emerald-800">
          Solicitação registrada com sucesso. Nossa equipe responderá pelos canais informados.
        </p>
      ) : null}

      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={status === "submitting"}
          className={`rounded px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 ${
            isSidebar ? "w-full " : ""
          }${
            isAqua ? "bg-[#005BC0] text-white hover:bg-[#0B2D6B]" : "bg-[#F58321] text-[#241F21]"
          }`}
        >
          {status === "submitting"
            ? "Enviando..."
            : isSidebar
              ? `Solicitar Orçamento${productName ? ` — ${productName}` : ""}`
              : "Enviar solicitação"}
        </button>

        {isSidebar && resolvedWhatsappHref ? (
          <a
            href={resolvedWhatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center rounded border border-[#D4D6D9] bg-white py-3 text-center text-sm font-semibold text-[#241F21] transition-colors hover:bg-[#E5E7EB]"
          >
            Tirar dúvidas no WhatsApp
          </a>
        ) : null}
      </div>
    </form>
  );
}
