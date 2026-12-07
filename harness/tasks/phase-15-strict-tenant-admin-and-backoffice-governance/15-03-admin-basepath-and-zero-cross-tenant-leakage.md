# Task 15-03 — Propagação de `basePath` no `/admin` e Remoção Total de Vazamentos Cross-Tenant

- **Fase:** Phase 15 — Strict Tenant Admin & Independent Backoffice Governance
- **Status:** Concluída (`typegen + tsc + users/service.test.ts` verdes)
- **Spec:** `specs/005-strict-tenant-admin-and-backoffice-governance/spec.md` (FR-03)
- **Tasks SpecKit:** T115–T118

## Objetivo
Eliminar qualquer referência, navegação, imagem ou dado de outros tenants e de Super Admins dentro do painel `/admin`, propagando o `basePath` do tenant em todas as rotas e chamadas de API administrativas.

## Entregáveis
- Helpers `withAdminPath` / `withTenantApiPath` e propagação do `basePath` resolvido no servidor por `AdminShell`, `AdminSidebarNav`, `LoginForm`, `LogoutButton`, `/admin/forgot-password`, `/admin/reset-password`, redirects server-side e chamadas `fetch()` de todos os managers em `src/components/admin/*`.
- Remoção de `/admin/tenants`, item **"Tenants"** e botão **"Backoffice SaaS"** da `AdminSidebarNav`, `/api/admin/tenants` e `/api/auth/switch-tenant`.
- Substituição do logo hardcoded da Moinho na `AdminSidebarNav` pelo logo do próprio tenant (`SiteSetting.logoMediaId`) ou monograma de `tenantName`.
- Banner explícito de modo suporte no `AdminShell` somente quando `scope === "PLATFORM_IMPERSONATION"`, com botão **"Encerrar suporte e voltar ao Backoffice"**.
- Endurecimento de `src/modules/users/service.ts`: filtro `user: { isPlatformAdmin: false }` em `listTenantMembers()`, isolamento de `updateTenantMember()` apenas ao `Membership` do tenant (sem alterar `User.isActive` globalmente entre tenants) e bloqueio de operações envolvendo contas `isPlatformAdmin`.
- Atualização dos links de demonstração em `SaasHeader` e `SaasFooter` para `/moinhomaquinas/admin/login` e `/backoffice/login`, mais testes Vitest de isolamento em `users/service.test.ts`.

## Critérios de Aceite
- Todas as ações no `/<slug>/admin` permanecem dentro de `/<slug>/admin/**` e `/<slug>/api/**` sem voltar para a raiz.
- Usuário do cliente não visualiza outros tenants, não vê opção de trocar tenant, não vê acesso ao Backoffice e não vê contas Super Admin em `/admin/users`.
- `pnpm check` passa sem regressões.

