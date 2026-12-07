"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LogoutButton } from "@/components/admin/logout-button";

import { withAdminPath, withTenantApiPath } from "@/lib/admin/paths";
import type { PermissionKey } from "@/modules/auth/permissions";

interface NavItem {
  subPath: string;
  label: string;
  exact?: boolean;
  requiredAny?: PermissionKey[];
  icon: ReactNode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Visão Geral",
    items: [
      {
        subPath: "",
        label: "Dashboard",
        exact: true,
        icon: (
          <NavIcon>
            <rect x="3" y="3" width="7" height="9" rx="1" />
            <rect x="14" y="3" width="7" height="5" rx="1" />
            <rect x="14" y="12" width="7" height="9" rx="1" />
            <rect x="3" y="16" width="7" height="5" rx="1" />
          </NavIcon>
        ),
      },
    ],
  },
  {
    title: "Conteúdo",
    items: [
      {
        subPath: "/pages",
        label: "Páginas",
        requiredAny: ["pages.read"],
        icon: (
          <NavIcon>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="8" y1="13" x2="16" y2="13" />
            <line x1="8" y1="17" x2="13" y2="17" />
          </NavIcon>
        ),
      },
      {
        subPath: "/articles",
        label: "Artigos",
        requiredAny: ["articles.manage"],
        icon: (
          <NavIcon>
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
          </NavIcon>
        ),
      },
      {
        subPath: "/media",
        label: "Mídia",
        requiredAny: ["media.read", "media.manage"],
        icon: (
          <NavIcon>
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <polyline points="21 15 16 10 5 21" />
          </NavIcon>
        ),
      },
      {
        subPath: "/menus",
        label: "Menus",
        requiredAny: ["pages.update", "settings.manage"],
        icon: (
          <NavIcon>
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="15" y2="12" />
            <line x1="3" y1="18" x2="18" y2="18" />
          </NavIcon>
        ),
      },
    ],
  },
  {
    title: "Catálogo & Comercial",
    items: [
      {
        subPath: "/products",
        label: "Equipamentos",
        requiredAny: ["products.read", "products.manage"],
        icon: (
          <NavIcon>
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
            <line x1="12" y1="22.08" x2="12" y2="12" />
          </NavIcon>
        ),
      },
      {
        subPath: "/campaigns",
        label: "Campanhas & Cases",
        requiredAny: ["campaigns.manage", "articles.manage"],
        icon: (
          <NavIcon>
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </NavIcon>
        ),
      },
      {
        subPath: "/leads",
        label: "Leads & Orçamentos",
        requiredAny: ["leads.read", "leads.manage"],
        icon: (
          <NavIcon>
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </NavIcon>
        ),
      },
    ],
  },
  {
    title: "Otimização & IA",
    items: [
      {
        subPath: "/seo",
        label: "SEO & Redirects",
        requiredAny: ["seo.manage"],
        icon: (
          <NavIcon>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </NavIcon>
        ),
      },
      {
        subPath: "/ai",
        label: "Copiloto IA",
        requiredAny: ["ai.use", "ai.manage"],
        icon: (
          <NavIcon>
            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
          </NavIcon>
        ),
      },
    ],
  },
  {
    title: "Governança",
    items: [
      {
        subPath: "/settings",
        label: "Configurações",
        requiredAny: ["settings.manage", "seo.manage"],
        icon: (
          <NavIcon>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
          </NavIcon>
        ),
      },
      {
        subPath: "/users",
        label: "Usuários",
        requiredAny: ["users.read", "users.manage"],
        icon: (
          <NavIcon>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </NavIcon>
        ),
      },
      {
        subPath: "/domains",
        label: "Domínios",
        requiredAny: ["domains.manage"],
        icon: (
          <NavIcon>
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </NavIcon>
        ),
      },
      {
        subPath: "/audit",
        label: "Auditoria",
        requiredAny: ["audit.read"],
        icon: (
          <NavIcon>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          </NavIcon>
        ),
      },
    ],
  },
];

function buildTenantMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || "CM";
}

export function AdminSidebarNav({
  tenantName,
  userName,
  roleName,
  permissions = [],
  basePath = "",
  logoUrl = null,
  siteHref = "/",
}: {
  tenantName: string;
  userName: string;
  roleName: string;
  permissions?: readonly PermissionKey[];
  basePath?: string;
  logoUrl?: string | null;
  siteHref?: string;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items
      .filter(
        (item) => !item.requiredAny || item.requiredAny.some((perm) => permissions.includes(perm)),
      )
      .map((item) => ({
        ...item,
        href: withAdminPath(basePath, item.subPath),
      })),
  })).filter((group) => group.items.length > 0);

  function isActive(href: string, exact?: boolean) {
    if (exact) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const dashboardHref = withAdminPath(basePath, "");
  const accountHref = withAdminPath(basePath, "/account");
  const loginHref = withAdminPath(basePath, "/login");
  const logoutEndpoint = withTenantApiPath(basePath, "/api/auth/logout");

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[var(--theme-primary,#241F21)] text-[var(--theme-on-primary,#FFFFFF)]">
      <div className="space-y-6 p-4">
        <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
          <Link href={dashboardHref} className="flex items-center gap-3 min-w-0">
            {logoUrl ? (
              <div className="shrink-0 rounded bg-white p-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt={tenantName}
                  className="h-6 w-auto max-w-[72px] object-contain"
                />
              </div>
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--theme-action,#F58321)] font-display text-sm font-extrabold text-[var(--theme-on-action,#241F21)]">
                {buildTenantMonogram(tenantName)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-accent,#F58321)]">
                {tenantName}
              </p>
              <p className="text-xs font-semibold text-[var(--theme-on-primary,#FFFFFF)]">
                Painel Administrativo
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded border border-white/20 px-2 py-1 text-xs text-white/80 lg:hidden"
            aria-label="Fechar menu"
          >
            ✕
          </button>
        </div>

        <nav aria-label="Navegação administrativa" className="space-y-5">
          {visibleGroups.map((group) => (
            <div key={group.title} className="space-y-1.5">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-white/60">
                {group.title}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isActive(item.href, item.exact);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex items-center gap-2.5 rounded-md border-l-4 px-3 py-2 text-sm font-medium transition-colors ${
                          active
                            ? "border-[var(--theme-accent,#F58321)] bg-white/15 text-[var(--theme-on-primary,#FFFFFF)]"
                            : "border-transparent text-white/80 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <span
                          className={
                            active ? "text-[var(--theme-accent,#F58321)]" : "text-white/70"
                          }
                        >
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="space-y-2 border-t border-white/15 p-4">
        <a
          href={siteHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between rounded-md border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[var(--theme-accent,#F58321)]"
        >
          <span>Ver site público</span>
          <span aria-hidden="true">↗</span>
        </a>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Link href={accountHref} className="min-w-0 hover:opacity-90" title="Minha conta">
            <p className="truncate text-xs font-semibold text-white">{userName}</p>
            <p className="truncate text-[11px] text-white/70">{roleName} · Conta</p>
          </Link>
          <LogoutButton redirectTo={loginHref} logoutEndpoint={logoutEndpoint} />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle button rendered inside top bar */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center gap-2 rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface,#FFFFFF)] px-3 py-1.5 text-xs font-semibold text-[var(--theme-on-surface,#241F21)] hover:bg-[var(--theme-surface-alt,#F2F3F4)]"
          aria-label="Abrir navegação administrativa"
        >
          <span aria-hidden="true">☰</span>
          <span>Menu</span>
        </button>
      </div>

      {/* Desktop fixed left sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-white/15 bg-[var(--theme-primary,#241F21)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto shadow-xl">
            {navContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
