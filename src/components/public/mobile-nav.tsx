"use client";

import Link from "next/link";
import { useState } from "react";

export interface MobileNavItem {
  label: string;
  href: string;
  openInNewTab: boolean;
  children?: readonly { label: string; href: string; openInNewTab: boolean }[];
}

export function MobileNav({
  items,
  contactHref = "/contato",
}: {
  items: readonly MobileNavItem[];
  contactHref?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={open ? "Fechar menu de navegação" : "Abrir menu de navegação"}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-10 w-10 items-center justify-center rounded border border-[#D4D6D9] bg-white text-[#241F21]"
      >
        <span className="text-lg font-semibold leading-none">{open ? "✕" : "☰"}</span>
      </button>

      {open ? (
        <div className="absolute left-0 right-0 top-20 z-50 border-b border-[#D4D6D9] bg-white px-6 py-5 shadow-lg">
          <nav aria-label="Navegação mobile" className="flex flex-col gap-3">
            {items.map((item, idx) => (
              <div key={`${item.href}-${idx}`} className="flex flex-col">
                {item.openInNewTab ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="py-1.5 text-sm font-semibold text-[#241F21] hover:text-[#A34C00]"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="py-1.5 text-sm font-semibold text-[#241F21] hover:text-[#A34C00]"
                  >
                    {item.label}
                  </Link>
                )}
                {item.children && item.children.length > 0 ? (
                  <div className="ml-4 flex flex-col border-l border-[#D4D6D9] pl-3">
                    {item.children.map((child, cIdx) =>
                      child.openInNewTab ? (
                        <a
                          key={`${child.href}-${cIdx}`}
                          href={child.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setOpen(false)}
                          className="py-1 text-xs font-medium text-[#5C5C5C] hover:text-[#A34C00]"
                        >
                          {child.label}
                        </a>
                      ) : (
                        <Link
                          key={`${child.href}-${cIdx}`}
                          href={child.href}
                          onClick={() => setOpen(false)}
                          className="py-1 text-xs font-medium text-[#5C5C5C] hover:text-[#A34C00]"
                        >
                          {child.label}
                        </Link>
                      ),
                    )}
                  </div>
                ) : null}
              </div>
            ))}
            <Link
              href={contactHref}
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center rounded bg-[#F58321] px-4 py-2.5 text-sm font-semibold text-[#241F21]"
            >
              Solicitar Orçamento
            </Link>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
