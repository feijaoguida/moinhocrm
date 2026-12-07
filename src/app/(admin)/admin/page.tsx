import { ContentStatus, LeadStatus } from "@prisma/client";
import Link from "next/link";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { AdminTenantRequired } from "@/components/admin/admin-tenant-required";
import { withAdminPath } from "@/lib/admin/paths";
import { prisma } from "@/lib/prisma";
import { listAuditLogs } from "@/modules/audit/service";
import { requireAdminPageContext } from "@/modules/auth/admin-page-guard";
import type { PermissionKey } from "@/modules/auth/permissions";
import { hasPermission } from "@/server/policies/rbac";

async function AdminDashboardContent() {
  const gate = await requireAdminPageContext();
  if (gate.status === "no_tenant") {
    return <AdminTenantRequired />;
  }
  const { auth, tenant } = gate;
  const basePath = tenant.basePath;

  const canAudit = hasPermission(auth, "audit.read");

  const [
    totalPages,
    publishedPages,
    unpublishedDraftPages,
    totalMedia,
    totalArticles,
    articlesWithoutCover,
    totalProducts,
    productsWithoutImageOrCategory,
    totalLeads,
    newLeadsCount,
    recentLogs,
  ] = await Promise.all([
    prisma.page.count({ where: { tenantId: auth.tenantId } }),
    prisma.page.count({
      where: { tenantId: auth.tenantId, status: ContentStatus.PUBLISHED },
    }),
    prisma.page.count({
      where: {
        tenantId: auth.tenantId,
        status: ContentStatus.PUBLISHED,
        hasUnpublishedChanges: true,
      },
    }),
    prisma.mediaAsset.count({ where: { tenantId: auth.tenantId } }),
    prisma.article.count({ where: { tenantId: auth.tenantId } }),
    prisma.article.count({
      where: {
        tenantId: auth.tenantId,
        status: ContentStatus.PUBLISHED,
        coverImageId: null,
      },
    }),
    prisma.product.count({ where: { tenantId: auth.tenantId } }),
    prisma.product.count({
      where: {
        tenantId: auth.tenantId,
        status: ContentStatus.PUBLISHED,
        OR: [{ categoryId: null }, { images: { none: {} } }],
      },
    }),
    prisma.lead.count({ where: { tenantId: auth.tenantId } }),
    prisma.lead.count({
      where: { tenantId: auth.tenantId, status: LeadStatus.NEW },
    }),
    canAudit ? listAuditLogs(auth.tenantId, { limit: 8 }) : Promise.resolve([]),
  ]);

  const allKpis: Array<{
    href: string;
    label: string;
    value: number;
    hint: string;
    badgeBg: string;
    tag: string;
    requiredAny: PermissionKey[];
  }> = [
    {
      href: withAdminPath(basePath, "/pages"),
      label: "Páginas",
      value: totalPages,
      hint: `${publishedPages} publicadas no ar`,
      badgeBg: "bg-[var(--theme-action,#F58321)]/15 text-[var(--theme-action,#A34C00)]",
      tag: "CMS",
      requiredAny: ["pages.read"],
    },
    {
      href: withAdminPath(basePath, "/products"),
      label: "Equipamentos",
      value: totalProducts,
      hint: "Catálogo industrial",
      badgeBg: "bg-[var(--theme-primary,#241F21)]/10 text-[var(--theme-on-surface,#241F21)]",
      tag: "CATÁLOGO",
      requiredAny: ["products.read", "products.manage"],
    },
    {
      href: withAdminPath(basePath, "/leads"),
      label: "Leads / Orçamentos",
      value: totalLeads,
      hint: `${newLeadsCount} novos aguardando triagem`,
      badgeBg: "bg-emerald-500/15 text-emerald-800",
      tag: "COMERCIAL",
      requiredAny: ["leads.read", "leads.manage"],
    },
    {
      href: withAdminPath(basePath, "/media"),
      label: "Mídias",
      value: totalMedia,
      hint: "Arquivos armazenados",
      badgeBg: "bg-sky-500/15 text-sky-800",
      tag: "ARQUIVOS",
      requiredAny: ["media.read", "media.manage"],
    },
    {
      href: withAdminPath(basePath, "/articles"),
      label: "Artigos Técnicos",
      value: totalArticles,
      hint: "Conteúdos editoriais",
      badgeBg: "bg-amber-500/15 text-amber-800",
      tag: "BLOG",
      requiredAny: ["articles.manage"],
    },
  ];
  const kpis = allKpis.filter((item) => item.requiredAny.some((perm) => hasPermission(auth, perm)));

  const allPendencies: Array<{
    href: string;
    label: string;
    count: number;
    tone: "amber" | "red";
    requiredAny: PermissionKey[];
  }> = [
    {
      href: withAdminPath(basePath, "/leads"),
      label: "Leads novos aguardando primeiro contato",
      count: newLeadsCount,
      tone: "red",
      requiredAny: ["leads.read", "leads.manage"],
    },
    {
      href: withAdminPath(basePath, "/pages"),
      label: "Páginas publicadas com alterações não publicadas",
      count: unpublishedDraftPages,
      tone: "amber",
      requiredAny: ["pages.read"],
    },
    {
      href: withAdminPath(basePath, "/products"),
      label: "Equipamentos publicados sem foto ou sem categoria",
      count: productsWithoutImageOrCategory,
      tone: "amber",
      requiredAny: ["products.read", "products.manage"],
    },
    {
      href: withAdminPath(basePath, "/articles"),
      label: "Artigos publicados sem imagem de capa",
      count: articlesWithoutCover,
      tone: "amber",
      requiredAny: ["articles.manage"],
    },
  ];
  const pendencies = allPendencies.filter(
    (item) => item.count > 0 && item.requiredAny.some((perm) => hasPermission(auth, perm)),
  );

  const allQuickActions: Array<{
    href: string;
    title: string;
    description: string;
    external?: boolean;
    requiredAny?: PermissionKey[];
  }> = [
    {
      href: withAdminPath(basePath, "/pages"),
      title: "Editar Páginas",
      description: "Reordenar seções com arrastar e soltar no Editor Visual.",
      requiredAny: ["pages.read"],
    },
    {
      href: withAdminPath(basePath, "/products"),
      title: "Gerenciar Equipamentos",
      description: "Cadastrar máquinas, fotos, PDFs e especificações técnicas.",
      requiredAny: ["products.read", "products.manage"],
    },
    {
      href: withAdminPath(basePath, "/leads"),
      title: "Ver Leads Recebidos",
      description: "Acompanhar pedidos de orçamento, notas internas e exportar CSV.",
      requiredAny: ["leads.read", "leads.manage"],
    },
    {
      href: withAdminPath(basePath, "/media"),
      title: "Biblioteca de Mídia",
      description: "Enviar novas fotos de máquinas e fichas técnicas em PDF.",
      requiredAny: ["media.read", "media.manage"],
    },
    {
      href: withAdminPath(basePath, "/settings"),
      title: "Configurações Gerais",
      description: "Definir logotipo, WhatsApp, canais de contato e alerta SMTP.",
      requiredAny: ["settings.manage", "seo.manage"],
    },
    {
      href: basePath || "/",
      title: "Abrir Site Público",
      description: "Visualizar o site publicado na perspectiva do visitante.",
      external: true,
    },
  ];
  const quickActions = allQuickActions.filter(
    (item) => !item.requiredAny || item.requiredAny.some((perm) => hasPermission(auth, perm)),
  );

  return (
    <AdminShell
      auth={auth}
      basePath={basePath}
      title="Dashboard"
      description="Visão geral do conteúdo, pendências operacionais e atividade recente do tenant."
    >
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map((kpi) => (
          <Link
            key={kpi.href}
            href={kpi.href}
            className="group rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-5 transition-all hover:border-[var(--theme-action,#F58321)] hover:shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-text-secondary,#5C5C5C)]">
                {kpi.label}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${kpi.badgeBg}`}
              >
                {kpi.tag}
              </span>
            </div>
            <p className="mt-2 font-display text-4xl font-bold text-[var(--theme-on-surface,#241F21)] tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-1 flex items-center justify-between text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              <span>{kpi.hint}</span>
              <span className="font-semibold text-[var(--theme-action,#A34C00)] transition-transform group-hover:translate-x-0.5">
                Abrir →
              </span>
            </p>
          </Link>
        ))}

        <div className="rounded-lg border border-[#3E3739] bg-[var(--theme-primary,#241F21)] p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-action,#F58321)]">
              Ambiente & Acesso
            </span>
            <span className="rounded-full bg-[#2E282A] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-white">
              Ativo
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold uppercase text-white">
            {auth.tenantSlug}
          </p>
          <p className="mt-1 text-xs text-[#B8B5B7]">
            {auth.roleName} · {auth.permissions.length} permissões ativas
          </p>
        </div>
      </section>

      {/* Operational Pendencies */}
      <section className="rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
              Pendências Operacionais
            </h2>
            <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              Itens que merecem atenção editorial ou comercial antes de impactar conversões.
            </p>
          </div>
          <span className="rounded-full bg-[var(--theme-surface-alt,#F2F3F4)] px-3 py-1 text-xs font-bold text-[var(--theme-on-surface,#241F21)]">
            {pendencies.length} alerta(s)
          </span>
        </div>

        {pendencies.length === 0 ? (
          <p className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            Tudo em dia! Nenhuma pendência crítica detectada no momento.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--theme-outline,#D4D6D9)] rounded-md border border-[var(--theme-outline,#D4D6D9)]">
            {pendencies.map((item) => (
              <li key={item.label} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                      item.tone === "red"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {item.count}
                  </span>
                  <span className="text-sm font-medium text-[var(--theme-on-surface,#241F21)]">
                    {item.label}
                  </span>
                </div>
                <Link
                  href={item.href}
                  className="shrink-0 text-xs font-semibold text-[var(--theme-action,#A34C00)] hover:underline"
                >
                  Resolver →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Quick Actions */}
      <section className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6">
        <div>
          <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
            Ações Rápidas
          </h2>
          <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
            Atalhos diretos para as tarefas mais frequentes do seu papel.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action) =>
            action.external ? (
              <a
                key={action.href}
                href={action.href}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4 transition-colors hover:border-[var(--theme-action,#F58321)] hover:bg-white"
              >
                <p className="text-sm font-bold text-[var(--theme-on-surface,#241F21)]">
                  {action.title} ↗
                </p>
                <p className="mt-1 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                  {action.description}
                </p>
              </a>
            ) : (
              <Link
                key={action.href}
                href={action.href}
                className="rounded-md border border-[var(--theme-outline,#D4D6D9)] bg-[var(--theme-surface-alt,#F2F3F4)] p-4 transition-colors hover:border-[var(--theme-action,#F58321)] hover:bg-white"
              >
                <p className="text-sm font-bold text-[var(--theme-on-surface,#241F21)]">
                  {action.title} →
                </p>
                <p className="mt-1 text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                  {action.description}
                </p>
              </Link>
            ),
          )}
        </div>
      </section>

      {/* Recent Activity (Audit Log) */}
      {canAudit ? (
        <section className="space-y-4 rounded-lg border border-[var(--theme-outline,#D4D6D9)] bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold uppercase text-[var(--theme-on-surface,#241F21)]">
                Atividades Recentes
              </h2>
              <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
                Últimas ações registradas na trilha de auditoria deste tenant.
              </p>
            </div>
            <Link
              href={withAdminPath(basePath, "/audit")}
              className="text-xs font-semibold text-[var(--theme-action,#A34C00)] hover:underline"
            >
              Ver auditoria completa →
            </Link>
          </div>

          {recentLogs.length === 0 ? (
            <p className="text-xs text-[var(--theme-text-secondary,#5C5C5C)]">
              Nenhuma atividade registrada ainda.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--theme-outline,#D4D6D9)] text-xs">
              {recentLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[var(--theme-primary,#241F21)] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                      {log.action}
                    </span>
                    <span className="font-medium text-[var(--theme-on-surface,#241F21)]">
                      {log.actorUser?.name ?? "Sistema"}
                    </span>
                    <span className="text-[var(--theme-text-secondary,#5C5C5C)]">
                      em {log.resource}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--theme-text-secondary,#5C5C5C)]">
                    {log.createdAt.toLocaleString("pt-BR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </AdminShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-zinc-500">Carregando...</div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
