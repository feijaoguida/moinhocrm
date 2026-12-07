import type { ReactNode } from "react";
import { AdminSidebarNav } from "@/components/admin/admin-sidebar-nav";
import type { AuthContext } from "@/modules/auth/types";

interface AdminShellProps {
  auth: AuthContext;
  title: string;
  description?: string;
  children: ReactNode;
}

export function AdminShell({ auth, title, description, children }: AdminShellProps) {
  const siteHref = auth.tenantSlug === "moinho" ? "/" : `/${auth.tenantSlug}`;

  return (
    <div className="flex min-h-screen bg-[#F2F3F4] text-[#241F21]">
      <AdminSidebarNav
        tenantName={auth.tenantName}
        userName={auth.name}
        roleName={auth.roleName}
        permissions={auth.permissions}
        isPlatformAdmin={auth.isPlatformAdmin}
        siteHref={siteHref}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#D4D6D9] bg-white px-6 shadow-2xs">
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold uppercase tracking-tight text-[#241F21] md:text-2xl">
              {title}
            </h1>
            {description ? <p className="truncate text-xs text-[#5C5C5C]">{description}</p> : null}
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden rounded-full border border-[#D4D6D9] bg-[#F2F3F4] px-2.5 py-1 text-xs font-medium text-[#5C5C5C] sm:inline-block">
              {auth.tenantSlug}
            </span>
            <a
              href={siteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-[#D4D6D9] bg-white px-3 py-1.5 text-xs font-semibold text-[#241F21] transition-colors hover:border-[#F58321] hover:bg-[#F2F3F4]"
            >
              Ver site ↗
            </a>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
