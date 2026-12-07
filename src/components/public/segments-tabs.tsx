"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buildWhatsappMessageUrl, ThemeIcon } from "@/components/public/theme-icons";
import { withBasePath } from "@/modules/tenants/reserved-slugs";

export interface SegmentShowcaseItem {
  key: string;
  label: string;
  badge?: string;
  title: string;
  summary: string;
  description?: string;
  imageUrl?: string;
  imageAlt?: string;
  icon?: string;
  ctaLabel?: string;
  segmentValue?: string;
  highlights?: Array<{ title: string; description: string }>;
}

export function SegmentsTabs({
  items,
  basePath = "",
  whatsappHref,
  brandName = "JC Bebedouros",
}: {
  items: SegmentShowcaseItem[];
  basePath?: string;
  whatsappHref?: string | null;
  brandName?: string;
}) {
  const [activeKey, setActiveKey] = useState<string>(items[0]?.key ?? "");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash.replace("#", "").toLowerCase();
      const initial = (params.get("tab") || hash || "").toLowerCase();
      if (initial && items.some((item) => item.key.toLowerCase() === initial)) {
        const match = items.find((item) => item.key.toLowerCase() === initial);
        if (match) setActiveKey(match.key);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [items]);

  const activeItem = items.find((item) => item.key === activeKey) ?? items[0];
  if (!activeItem) return null;

  const segValue = activeItem.segmentValue || activeItem.label;
  const quoteHref = withBasePath(
    basePath,
    `/sobre-contato?segmento=${encodeURIComponent(segValue)}#orcamento`,
  );
  const waHref = buildWhatsappMessageUrl(
    whatsappHref,
    `Olá! Vim pela página de Segmentos da ${brandName} e preciso de orçamento para: ${segValue}.`,
  );

  return (
    <div className="space-y-8">
      <div
        className="flex flex-wrap items-center gap-2 pt-1"
        role="tablist"
        aria-label="Segmentos atendidos"
      >
        {items.map((item) => {
          const isActive = item.key === activeItem.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveKey(item.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13px] font-semibold transition-colors duration-150 ${
                isActive
                  ? "bg-[#0B2D6B] text-white"
                  : "border border-[#DCE2F3] bg-white text-[#0B2D6B] hover:bg-[#E6F4FF]"
              }`}
            >
              <ThemeIcon name={item.icon || "water_drop"} className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <section id={`panel-${activeItem.key}`} role="tabpanel" className="bg-white py-6 md:py-8">
        <div className="space-y-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-6">
              {activeItem.badge ? (
                <span className="inline-flex self-start rounded-full bg-[#E6F4FF] px-3 py-1 text-xs font-medium text-[#0B2D6B]">
                  {activeItem.badge}
                </span>
              ) : null}
              <h2 className="font-display text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#0B2D6B] md:text-[36px] md:leading-[44px]">
                {activeItem.title}
              </h2>
              <p className="text-base leading-6 text-[#404754]">
                {activeItem.description || activeItem.summary}
              </p>
              <div className="flex flex-wrap gap-4 pt-1">
                <Link
                  href={quoteHref}
                  className="inline-flex items-center justify-center rounded-lg bg-[#005BC0] px-6 py-3 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#0B2D6B]"
                >
                  {activeItem.ctaLabel || `Solicitar orçamento`}
                </Link>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] px-5 py-3 text-[15px] font-semibold text-white transition-opacity duration-150 hover:opacity-90"
                >
                  <ThemeIcon name="chat" className="h-5 w-5" />
                  <span>Falar no WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              {activeItem.imageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={withBasePath(basePath, activeItem.imageUrl)}
                  alt={activeItem.imageAlt || activeItem.title}
                  className="h-72 w-full rounded-xl border border-[#DCE2F3] object-cover sm:h-80"
                />
              ) : null}
            </div>
          </div>

          {activeItem.highlights && activeItem.highlights.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {activeItem.highlights.map((h, idx) => (
                <article
                  key={`${h.title}-${idx}`}
                  className="flex flex-col gap-1.5 rounded-xl border border-[#DCE2F3] bg-[#F8FAFC] p-6"
                >
                  <h3 className="text-xl font-semibold text-[#0B2D6B]">{h.title}</h3>
                  <p className="text-base leading-6 text-[#404754]">{h.description}</p>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
