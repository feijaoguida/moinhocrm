# Feature Specification: Strict Tenant-Scoped `/admin` & Independent `/backoffice` Governance (Phase 15)

**Feature Branch**: `005-strict-tenant-admin-and-backoffice-governance`  
**Created**: 2026-12-07  
**Status**: Completed  
**Reference**: `.specify/memory/constitution.md`, `harness/docs/decisions.md` (ADR-021, ADR-022, ADR-023), `docs/plano-acao-isolamento-admin-e-governanca-backoffice.md`

---

## Contexto e Objetivo

Após a Fase 14, o MoinhoCMS separou a raiz da plataforma (página de venda do SaaS) do site público dos tenants (`/<slug>`, subdomínio ou domínio próprio). Contudo, uma auditoria arquitetural identificou que o painel administrativo `/admin` e o portal `/backoffice` ainda não aplicam separação total entre **Plataforma (Super Admin)** e **Tenant (Cliente)**:

1. O **Super Admin** ainda exige `Membership` ativo dentro de um tenant para se autenticar (`loginWithPassword` e `getAuthContextFromToken`), e tanto o `seed.ts` quanto o `provisionTenantFromBackoffice` criam vínculos `Membership` do Super Admin nos clientes.
2. O **`/admin`** ainda roda no host raiz sem contexto de tenant na URL, `proxy-routing.ts` bloqueia `/<slug>/admin`, e a autenticação/sessão não valida se o usuário ou o cookie pertence ao tenant da URL/domínio acessado.
3. O **`/admin`** ainda expõe superfícies multi-tenant (`/admin/tenants`, botão `Backoffice SaaS`, `/api/admin/tenants`, `/api/auth/switch-tenant`) e o serviço de usuários pode vazar ou afetar contas fora do tenant atual.
4. O **`/backoffice`** ainda não oferece edição de `slug`, exclusão definitiva segura de tenants (`DELETE` com `confirmSlug`) nem CRUD completo dos usuários de cada tenant sem depender de entrada permanente por `Membership`.

Esta especificação corrige integralmente esses pontos para garantir governança isolada de plataforma no `/backoffice` e isolamento estrito por domínio/path no `/admin`.

---

## Functional Requirements

- **FR-01 (Sessão `PLATFORM` Independente para Super Admin e Estabilidade do `/backoffice`):**
  - Introduzir `enum SessionScope { PLATFORM, TENANT, PLATFORM_IMPERSONATION }` e coluna `Session.scope` (`@default(TENANT)`).
  - Separar `PlatformAuthContext` (`scope: "PLATFORM" | "PLATFORM_IMPERSONATION"`, sem `tenantId` obrigatório) de `AuthContext` (sempre vinculado a um tenant).
  - Criar `loginPlatformAdmin()`, `POST /api/backoffice/auth/login`, `getCurrentPlatformAuthContext()` e atualizar `requirePlatformAdmin()` para autenticar contas `User.isPlatformAdmin === true` com **0 memberships** em tenants (`Session.activeTenantId = null`).
  - Atualizar `prisma/seed.ts` e `provisionTenantFromBackoffice()` para nunca criar `Membership` do Super Admin em tenants de clientes, e fornecer script idempotente `prisma/scripts/detach-superadmin-memberships.ts` (`pnpm db:detach-superadmin-memberships`) para limpar vínculos legados.
  - Adicionar resiliência defensiva em `getBackofficeOverview()` para que falhas pontuais de leitura auxiliar não derrubem o painel.

- **FR-02 (`/admin` Exclusivo por Domínio/Path do Tenant e Isolamento Estrito de Login/Sessão):**
  - Atualizar `src/modules/tenants/proxy-routing.ts` e `src/proxy.ts` para reescrever `/<slug>/admin`, `/<slug>/admin/**`, `/<slug>/api/admin/**` e `/<slug>/api/auth/**` no host raiz para `/admin/**`, `/api/admin/**` e `/api/auth/**`, injetando `x-tenant-path-slug` e `x-tenant-base-path: /<slug>`, mantendo `/<slug>/backoffice/**` bloqueado (backoffice exclusivo da raiz da plataforma).
  - Bloquear `/admin/**` na raiz da plataforma sem tenant resolvido (exibir tela neutra orientando acesso via `/<sua-empresa>/admin` ou `https://seudominio.com.br/admin`, com atalho para `/backoffice/login`), e retornar `404 TENANT_CONTEXT_REQUIRED` em `/api/admin/**` e `/api/auth/login` chamados na raiz sem tenant.
  - Vincular `POST /api/auth/login` (`loginWithPassword`) estritamente ao `requestTenant.tenantId` resolvido no servidor: exigir `Membership` `ACTIVE` exclusivamente para esse `tenantId` e rejeitar contas `isPlatformAdmin` (que entram apenas por `/backoffice/login`).
  - Validar `auth.tenantId === requestTenant.tenantId` em `getCurrentAuthContext()`, `requireAuth()` e `requirePermission()`: sessões de outro tenant são rejeitadas (`403 TENANT_MISMATCH` nas APIs; redirect para `<basePath>/admin/login` na UI).

- **FR-03 (Propagação de `basePath` no `/admin` e Remoção Total de Vazamentos Cross-Tenant):**
  - Propagar `basePath` (`/<slug>` no modo path; `""` em subdomínio/domínio próprio) em toda navegação, redirect, formulário de auth (`LoginForm`, `LogoutButton`, `forgot-password`, `reset-password`) e chamadas `fetch()` dentro do `/admin` (`withAdminPath` / `withTenantApiPath`).
  - Remover `/admin/tenants`, item **"Tenants"** e botão **"Backoffice SaaS"** da `AdminSidebarNav`, `/api/admin/tenants` e `/api/auth/switch-tenant`.
  - Substituir o logo hardcoded da Moinho na `AdminSidebarNav` pelo logo do próprio tenant (`SiteSetting.logoMediaId`) ou monograma de `tenantName`.
  - Exibir banner explícito de suporte no `AdminShell` somente quando `scope === "PLATFORM_IMPERSONATION"`, com ação **"Encerrar suporte e voltar ao Backoffice"**.
  - Endurecer `src/modules/users/service.ts`: filtrar `user: { isPlatformAdmin: false }` em `listTenantMembers()`, restringir `updateTenantMember()` ao `Membership` do tenant (`roleId`, `status`) sem alterar `User.isActive` globalmente e bloquear criação/edição envolvendo contas `isPlatformAdmin`.
  - Atualizar links de demonstração na landing do SaaS (`SaasHeader`, `SaasFooter`) para `/moinhomaquinas/admin/login` (admin do cliente) e `/backoffice/login` (Super Admin).

- **FR-04 (CRUD Completo de Tenants e Usuários no `/backoffice`):**
  - Evoluir `PATCH /api/backoffice/tenants/[id]` para permitir editar `name`, `slug` (validando slugs reservados e unicidade), `status`, `planKey`, `allowCustomDomains`, `locale` e `timezone`.
  - Implementar `DELETE /api/backoffice/tenants/[id]` exigindo `{ confirmSlug: tenant.slug }`, revogando sessões ativas, removendo domínios vinculados na Vercel (`removeDomainFromVercel`) e registrando `AuditLog`.
  - Implementar CRUD completo de usuários do tenant pelo Super Admin via `/api/backoffice/tenants/[id]/users` (`GET`/`POST`) e `/api/backoffice/tenants/[id]/users/[membershipId]` (`PATCH`/`DELETE`).
  - Evoluir `POST /api/backoffice/tenants/[id]/enter` para emitir sessão temporária `SessionScope.PLATFORM_IMPERSONATION` (sem criar `Membership` permanente!) redirecionando para `/<slug>/admin` (ou domínio customizado ativo), e criar `POST /api/backoffice/impersonation/exit` restaurando a sessão `PLATFORM` e retornando para `/backoffice/tenants/[id]`.
  - Atualizar `BackofficeTenantDetail` (`/backoffice/tenants/[id]`) com gerenciamento completo de dados do tenant (editar/suspender/excluir), domínios DNS, usuários do tenant (CRUD) e acesso ao modo suporte.

- **FR-05 (Testes Automatizados, E2E Playwright e Documentação):**
  - Atualizar testes Vitest (`auth`, `proxy-routing`, `users`, `backoffice`) e specs Playwright (`e2e/auth-rbac.spec.ts`, `e2e/page-builder-publish.spec.ts`, `e2e/backoffice-and-multitenant.spec.ts`) para refletir `/<slug>/admin/login` e `/backoffice/login`.
  - Criar `e2e/strict-tenant-admin-isolation.spec.ts` validando Super Admin sem membership, CRUD completo de tenant + usuários no `/backoffice`, modo suporte `PLATFORM_IMPERSONATION`, bloqueio de `/admin` na raiz e bloqueio cruzado `empresa1` ↔ `empresa2`.
  - Atualizar `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md`, `docs/MEMORY.md` e `docs/PROGRESS.md`.

---

## Non-Functional Requirements & Guardrails

- **Isolamento estrito:** nenhum dado de tenant pode vazar no `/admin` de outro tenant e nenhum usuário de cliente pode descobrir ou interagir com contas `isPlatformAdmin` ou de outros domínios.
- **Compatibilidade Next.js 16.5 (`cacheComponents: true`):** manter `<Suspense>` explícito em todas as páginas Server Component que leem `headers()`, `cookies()`, `params` ou `searchParams` (sem `export const dynamic = "force-dynamic"`).
- **Zero dependência NPM nova obrigatória.**

---

## Fora de Escopo (Fases Futuras)

- Billing, gateways de pagamento e limites automáticos de assinatura sobre `Tenant.planKey`.
- Autenticação via SSO/OAuth corporativo externo por tenant.
