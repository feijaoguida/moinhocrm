"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LogoutButton } from "@/components/admin/logout-button";

interface BackofficeShellProps {
  userName: string;
  userEmail: string;
  title: string;
  description?: string;
  children: ReactNode;
}

const BACKOFFICE_LINKS = [
  { href: "/backoffice", label: "Visão Geral SaaS", exact: true },
  { href: "/backoffice/tenants", label: "Tenants (Clientes)", exact: false },
  { href: "/backoffice/leads", label: "Leads SaaS", exact: false },
];

export function BackofficeShell({
  userName,
  userEmail,
  title,
  description,
  children,
}: BackofficeShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  function isActive(href: string, exact: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#181416] text-white">
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between border-b border-[#342D30] pb-4">
          <Link href="/backoffice" className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#F58321]">
              Super Admin
            </p>
            <p className="font-display text-lg font-bold uppercase tracking-tight text-white">
              Backoffice SaaS
            </p>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded border border-[#342D30] px-2 py-1 text-xs text-[#B8B5B7] lg:hidden"
            aria-label="Fechar menu"
          >
            ✕
          </button>
        </div>

        <nav aria-label="Navegação do Backoffice" className="space-y-1.5">
          {BACKOFFICE_LINKS.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block rounded-md border-l-4 px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-[#F58321] bg-[#272124] text-white"
                    : "border-transparent text-[#D4D6D9] hover:bg-[#272124]/70 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="rounded-lg border border-[#342D30] bg-[#211C1E] p-3 text-xs text-[#B8B5B7]">
          <p className="font-semibold text-white">Planos & Cobrança</p>
          <p className="mt-1 leading-relaxed">
            Estrutura pronta (<code className="font-mono text-[#F58321]">planKey</code> /{" "}
            <code className="font-mono text-[#F58321]">allowCustomDomains</code>) para futura
            ativação de assinaturas.
          </p>
        </div>
      </div>

      <div className="space-y-3 border-t border-[#342D30] p-4">
        <Link
          href="/admin"
          className="flex w-full items-center justify-between rounded-md border border-[#342D30] bg-[#272124] px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#F58321]"
        >
          <span>Ir para Painel CMS (/admin)</span>
          <span aria-hidden="true">→</span>
        </Link>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{userName}</p>
            <p className="truncate text-[11px] text-[#B8B5B7]">{userEmail}</p>
          </div>
          <LogoutButton redirectTo="/backoffice/login" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F2F3F4] text-[#241F21]">
      <aside className="hidden w-64 shrink-0 border-r border-[#342D30] bg-[#181416] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#D4D6D9] bg-white px-6 shadow-2xs">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D4D6D9] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#241F21] lg:hidden"
              aria-label="Abrir navegação"
            >
              ☰
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-bold uppercase tracking-tight text-[#241F21] md:text-2xl">
                {title}
              </h1>
              {description ? (
                <p className="truncate text-xs text-[#5C5C5C]">{description}</p>
              ) : null}
            </div>
          </div>

          <span className="hidden rounded-full bg-[#241F21] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F58321] sm:inline-block">
            Platform Super Admin
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
