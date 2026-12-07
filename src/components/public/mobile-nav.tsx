"use client";

import Link from "next/link";
import { useState } from "react";
import type { ThemeKey } from "@/modules/themes/registry";

export interface MobileNavItem {
  label: string;
  href: string;
  openInNewTab: boolean;
  children?: readonly { label: string; href: string; openInNewTab: boolean }[];
}

export function MobileNav({
  items,
  contactHref = "/contato",
  themeKey = "industrial-default",
}: {
  items: readonly MobileNavItem[];
  contactHref?: string;
  themeKey?: ThemeKey;
}) {
  const [open, setOpen] = useState(false);
  const isAqua = themeKey === "aqua-clean";

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label={open ? "Fechar menu de navegação" : "Abrir menu de navegação"}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={
          isAqua
            ? "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE2F3] bg-[#F8FAFC] text-[#0B2D6B] hover:bg-[#E6F4FF]"
            : "inline-flex h-10 w-10 items-center justify-center rounded border border-[#D4D6D9] bg-white text-[#241F21]"
        }
      >
        <span className="text-lg font-semibold leading-none">{open ? "✕" : "☰"}</span>
      </button>

      {open ? (
        <div
          className={
            isAqua
              ? "absolute left-0 right-0 top-20 z-50 border-t border-b border-[#DCE2F3] bg-white px-4 py-4 shadow-lg"
              : "absolute left-0 right-0 top-20 z-50 border-b border-[#D4D6D9] bg-white px-6 py-5 shadow-lg"
          }
        >
          <nav aria-label="Navegação mobile" className="flex flex-col gap-2">
            {items.map((item, idx) => (
              <div key={`${item.href}-${idx}`} className="flex flex-col">
                {item.openInNewTab ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className={
                      isAqua
                        ? "rounded-lg px-3 py-2 text-[15px] font-semibold text-[#0B2D6B] hover:bg-[#E6F4FF]"
                        : "py-1.5 text-sm font-semibold text-[#241F21] hover:text-[#A34C00]"
                    }
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={
                      isAqua
                        ? "rounded-lg px-3 py-2 text-[15px] font-semibold text-[#0B2D6B] hover:bg-[#E6F4FF]"
                        : "py-1.5 text-sm font-semibold text-[#241F21] hover:text-[#A34C00]"
                    }
                  >
                    {item.label}
                  </Link>
                )}
                {item.children && item.children.length > 0 ? (
                  <div
                    className={
                      isAqua
                        ? "ml-4 flex flex-col border-l border-[#DCE2F3] pl-3"
                        : "ml-4 flex flex-col border-l border-[#D4D6D9] pl-3"
                    }
                  >
                    {item.children.map((child, cIdx) =>
                      child.openInNewTab ? (
                        <a
                          key={`${child.href}-${cIdx}`}
                          href={child.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setOpen(false)}
                          className={
                            isAqua
                              ? "py-1 text-xs font-medium text-[#404754] hover:text-[#005BC0]"
                              : "py-1 text-xs font-medium text-[#5C5C5C] hover:text-[#A34C00]"
                          }
                        >
                          {child.label}
                        </a>
                      ) : (
                        <Link
                          key={`${child.href}-${cIdx}`}
                          href={child.href}
                          onClick={() => setOpen(false)}
                          className={
                            isAqua
                              ? "py-1 text-xs font-medium text-[#404754] hover:text-[#005BC0]"
                              : "py-1 text-xs font-medium text-[#5C5C5C] hover:text-[#A34C00]"
                          }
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
              className={
                isAqua
                  ? "mt-2 inline-flex items-center justify-center rounded-lg bg-[#005BC0] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#0B2D6B]"
                  : "mt-2 inline-flex items-center justify-center rounded bg-[#F58321] px-4 py-2.5 text-sm font-semibold text-[#241F21]"
              }
            >
              {isAqua ? "Solicitar orçamento" : "Solicitar Orçamento"}
            </Link>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
