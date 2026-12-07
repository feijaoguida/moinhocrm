"use client";

import { useEffect, useState } from "react";
import { buildWhatsappMessageUrl, ThemeIcon } from "@/components/public/theme-icons";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

export interface QuotePrefillDetail {
  segment?: string;
  product?: string;
}

export function dispatchQuotePrefill(detail: QuotePrefillDetail) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<QuotePrefillDetail>("jc:prefill-quote", { detail }));
  }
}

export function HomeSegmentActionLink({
  href,
  segmentValue,
  label,
}: {
  href: string;
  segmentValue: string;
  label: string;
}) {
  return (
    <a
      href={href}
      onClick={() => dispatchQuotePrefill({ segment: segmentValue })}
      className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#005BC0] transition-colors duration-150 hover:text-[#0B2D6B]"
    >
      <span>{label}</span>
      <ThemeIcon name="arrow_forward" className="h-4 w-4" />
    </a>
  );
}

export function HomeProductCardActions({
  quoteHref,
  productName,
  brandName,
  whatsappHref,
  detailHref,
}: {
  quoteHref: string;
  productName: string;
  brandName: string;
  whatsappHref?: string | null;
  detailHref: string;
}) {
  const waUrl = buildWhatsappMessageUrl(
    whatsappHref,
    `Olá! Vim pelo site da ${brandName} e gostaria de solicitar orçamento para: ${productName}.`,
  );

  return (
    <footer className="flex flex-wrap items-center gap-2 border-t border-[#DCE2F3] pt-4">
      <a
        href={quoteHref}
        onClick={() => dispatchQuotePrefill({ product: productName })}
        className="inline-flex items-center justify-center rounded-lg bg-[#005BC0] px-4 py-2 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#0B2D6B]"
      >
        Solicitar orçamento
      </a>
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 rounded-lg border border-[#C0C7D6] px-3 py-2 text-[13px] font-semibold text-[#0B2D6B] transition-colors duration-150 hover:bg-[#E6F4FF]"
      >
        <ThemeIcon name="chat" className="h-4 w-4 text-[#15803D]" />
        <span>WhatsApp</span>
      </a>
      <a
        href={detailHref}
        className="ml-auto text-xs font-semibold text-[#585F6C] hover:text-[#005BC0] hover:underline"
      >
        Detalhes →
      </a>
    </footer>
  );
}

export function EmbeddedQuoteForm({
  basePath = "",
  source = "home-quote-form",
  submitLabel = "Enviar solicitação de orçamento",
  whatsappHref,
  brandName = "JC Bebedouros",
}: {
  basePath?: string;
  source?: string;
  submitLabel?: string;
  whatsappHref?: string | null;
  brandName?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [stateUf, setStateUf] = useState("");
  const [segment, setSegment] = useState("");
  const [quantity, setQuantity] = useState("");
  const [need, setNeed] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastWaHref, setLastWaHref] = useState<string>(() =>
    buildWhatsappMessageUrl(
      whatsappHref,
      `Olá! Gostaria de solicitar um orçamento com a ${brandName}.`,
    ),
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const segParam = params.get("segmento");
      const prodParam = params.get("produto");
      if (segParam) setSegment(segParam);
      if (prodParam) setNeed(`Interesse em: ${prodParam}`);
    });

    function handlePrefill(event: Event) {
      const custom = event as CustomEvent<QuotePrefillDetail>;
      if (custom.detail?.segment) {
        setSegment(custom.detail.segment);
      }
      if (custom.detail?.product) {
        setNeed(`Interesse em: ${custom.detail.product}`);
      }
    }

    window.addEventListener("jc:prefill-quote", handlePrefill);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("jc:prefill-quote", handlePrefill);
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (
      !name.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !city.trim() ||
      !stateUf.trim() ||
      !segment.trim() ||
      !need.trim()
    ) {
      setStatus("error");
      setErrorMessage("Por favor, preencha todos os campos obrigatórios marcados com *.");
      return;
    }

    setStatus("submitting");
    const ufNormalized = stateUf.trim().toUpperCase();
    const composedMessage = [
      `Segmento: ${segment.trim()}`,
      `Cidade/UF: ${city.trim()}/${ufNormalized}`,
      `Necessidade: ${need.trim()}`,
      quantity.trim() ? `Quantidade aproximada: ${quantity.trim()}` : null,
      notes.trim() ? `Mensagem: ${notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    const waText = [
      `Olá! Solicitei um orçamento pelo site da ${brandName}.`,
      `Nome: ${name.trim()}`,
      `WhatsApp: ${phone.trim()}`,
      `Cidade/UF: ${city.trim()}/${ufNormalized}`,
      `Segmento: ${segment.trim()}`,
      `Necessidade: ${need.trim()}`,
      quantity.trim() ? `Quantidade aproximada: ${quantity.trim()}` : null,
      notes.trim() ? `Mensagem: ${notes.trim()}` : null,
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const res = await fetch(withBasePath(basePath, "/api/public/leads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: `${segment.trim()} — ${city.trim()}/${ufNormalized}`,
          message: composedMessage,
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

      setLastWaHref(buildWhatsappMessageUrl(whatsappHref, waText));
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage("Falha de comunicação ao enviar o formulário.");
    }
  }

  function handleReset() {
    setName("");
    setEmail("");
    setPhone("");
    setCity("");
    setStateUf("");
    setSegment("");
    setQuantity("");
    setNeed("");
    setNotes("");
    setConsentAccepted(false);
    setErrorMessage(null);
    setStatus("idle");
  }

  if (status === "success") {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-[#DCE2F3] bg-white p-6">
        <div className="flex items-center gap-2 text-[#15803D]">
          <ThemeIcon name="check_circle" className="h-6 w-6" />
          <h3 className="text-xl font-semibold text-[#0B2D6B]">
            Solicitação registrada com sucesso
          </h3>
        </div>
        <p className="text-base leading-6 text-[#404754]">
          Obrigado! Recebemos os dados da sua cotação. Para agilizar ainda mais, você pode continuar
          o atendimento diretamente pelo WhatsApp com as informações já preenchidas.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={lastWaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-[15px] font-semibold text-white hover:opacity-90"
          >
            <ThemeIcon name="chat" className="h-5 w-5" />
            <span>Continuar no WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={handleReset}
            className="text-[13px] font-semibold text-[#005BC0] hover:underline"
          >
            Enviar nova solicitação
          </button>
        </div>
      </div>
    );
  }

  const inputCls =
    "w-full rounded-lg border border-[#C0C7D6] bg-white px-4 py-2.5 text-base text-[#151C27] placeholder:text-[#585F6C] focus:border-[#007BFF] focus:outline-none focus:ring-2 focus:ring-[#007BFF]/20";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-[#0B2D6B]">Nome completo *</span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Seu nome"
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-[#0B2D6B]">WhatsApp *</span>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="(62) 9 0000-0000"
            className={inputCls}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold text-[#0B2D6B]">E-mail para contato *</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="seuemail@empresa.com.br"
          className={inputCls}
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 sm:col-span-2">
          <span className="text-[13px] font-semibold text-[#0B2D6B]">Cidade *</span>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Ex.: Trindade"
            className={inputCls}
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-[#0B2D6B]">Estado (UF) *</span>
          <input
            type="text"
            required
            maxLength={2}
            value={stateUf}
            onChange={(e) => setStateUf(e.target.value.toUpperCase())}
            placeholder="GO"
            className={`${inputCls} uppercase`}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-[#0B2D6B]">Tipo de cliente *</span>
          <select
            required
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className={inputCls}
          >
            <option value="">Selecione...</option>
            <option value="Escola">Escola</option>
            <option value="Igreja">Igreja</option>
            <option value="Empresa">Empresa</option>
            <option value="Residência">Residência</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold text-[#0B2D6B]">
            Quantidade aproximada (opcional)
          </span>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Ex.: 2"
            className={inputCls}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold text-[#0B2D6B]">Produto ou necessidade *</span>
        <input
          type="text"
          required
          value={need}
          onChange={(e) => setNeed(e.target.value)}
          placeholder="Ex.: Bebedouro para pátio escolar ou orientação de modelo"
          className={inputCls}
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold text-[#0B2D6B]">Mensagem (opcional)</span>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Conte detalhes do ambiente ou prazo desejado"
          className={inputCls}
        />
      </label>

      {/* Honeypot anti-spam */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="quote-website-hp">Não preencher</label>
        <input
          id="quote-website-hp"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <label className="flex cursor-pointer items-start gap-2 text-xs leading-relaxed text-[#585F6C]">
        <input
          type="checkbox"
          required
          checked={consentAccepted}
          onChange={(e) => setConsentAccepted(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#C0C7D6] text-[#005BC0] focus:ring-[#007BFF]"
        />
        <span>
          Concordo com o tratamento dos meus dados pessoais para atendimento comercial desta
          solicitação (LGPD). *
        </span>
      </label>

      {status === "error" && errorMessage ? (
        <p role="alert" className="text-sm font-medium text-[#BA1A1A]">
          {errorMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="inline-flex w-full items-center justify-center gap-2 self-start rounded-lg bg-[#005BC0] px-6 py-3.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#0B2D6B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007BFF] focus-visible:ring-offset-2 disabled:opacity-60 sm:w-auto"
      >
        <span>{status === "submitting" ? "Enviando..." : submitLabel}</span>
      </button>
    </form>
  );
}
