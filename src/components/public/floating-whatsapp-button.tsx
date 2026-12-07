"use client";

import { buildWhatsappMessageUrl, ThemeIcon } from "@/components/public/theme-icons";

export function FloatingWhatsappButton({
  whatsappHref,
  brandName,
}: {
  whatsappHref?: string | null;
  brandName: string;
}) {
  const href = buildWhatsappMessageUrl(
    whatsappHref,
    `Olá! Estou no site da ${brandName} e gostaria de ajuda para escolher um bebedouro.`,
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Solicitar orçamento pelo WhatsApp"
      className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#15803D] px-4 py-3 text-[13px] font-semibold text-white shadow-lg transition-opacity duration-150 hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
    >
      <ThemeIcon name="chat" className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
