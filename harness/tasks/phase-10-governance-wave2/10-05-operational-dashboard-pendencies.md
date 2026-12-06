# Tarefa 10-05 — Dashboard Operacional Real

- **Fase:** Phase 10 — Editorial Governance & Productivity (Onda 2)
- **SpecKit:** `US-11` · `T044`–`T045`
- **Status:** Pendente
- **Dependências:** `10-01`, `10-03`
- **Migração Prisma:** Nenhuma
- **Pacotes NPM:** Nenhum

## Objetivo
Evoluir o Dashboard (`/admin`) para exibir pendências operacionais reais e atividades recentes do tenant, filtradas pelas permissões do usuário autenticado, sem métricas inventadas.

## O que já existe (reutilizar)
- `src/app/(admin)/admin/page.tsx`: já exibe 5 KPIs reais e atalhos rápidos.
- `AuditLog`, `Lead`, `Product`, `Article`, `Page`.

## Arquivos previstos
- `src/app/(admin)/admin/page.tsx`

## Plano técnico detalhado
- Adicionar seção **Pendências Operacionais** com queries reais escopadas a `auth.tenantId` (executando somente as consultas permitidas pelo RBAC do usuário):
  - Leads com `status: "NEW"` aguardando primeiro contato (`/admin/leads`).
  - Equipamentos `PUBLISHED` sem imagem (`images: { none: {} }`) ou sem categoria (`/admin/products`).
  - Artigos `PUBLISHED` sem `coverImageId` (`/admin/articles`).
  - Páginas com `hasUnpublishedChanges: true` (`/admin/pages`).
- Adicionar seção **Atividades Recentes** (visível apenas se `hasPermission(auth, "audit.read")`) exibindo os últimos 8 eventos do `AuditLog` com nome do ator, ação e horário (`America/Sao_Paulo`).
- Filtrar cards de KPI e blocos de **Ações Rápidas** de acordo com `auth.permissions`.

## Segurança e Next.js 16.5
- Manter `<Suspense>` em `AdminDashboardPage`.
- Não expor contagens de leads ou logs de auditoria a usuários sem `leads.read` / `audit.read`.

## Testes e validação
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Dashboard exibe pendências verdadeiras baseadas no banco e atalhos corretos conforme RBAC, sem números fictícios.

