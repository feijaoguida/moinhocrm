# Task 15-01 — Sessão `PLATFORM` Independente para Super Admin e Estabilização do `/backoffice`

- **Fase:** Phase 15 — Strict Tenant Admin & Independent Backoffice Governance
- **Status:** Concluída
- **Spec:** `specs/005-strict-tenant-admin-and-backoffice-governance/spec.md` (FR-01)
- **Tasks SpecKit:** T106–T109

## Objetivo
Desacoplar completamente a conta de Super Admin da plataforma (`User.isPlatformAdmin = true`) de qualquer `Tenant` ou `Membership`, permitindo login e governança total em `/backoffice` com **zero memberships**, e tornar o carregamento do `/backoffice` resiliente a falhas pontuais.

## Entregáveis
- Migration Prisma `add_session_scope` adicionando `enum SessionScope` (`PLATFORM`, `TENANT`, `PLATFORM_IMPERSONATION`) e coluna `Session.scope` (`@default(TENANT)`).
- Separação entre `PlatformAuthContext` (`scope: "PLATFORM" | "PLATFORM_IMPERSONATION"`, sem `tenantId` obrigatório) e `AuthContext` (sempre vinculado a um tenant) em `src/modules/auth/types.ts` e `src/modules/auth/service.ts`.
- Fluxo dedicado de autenticação de plataforma: `loginPlatformAdmin()`, `POST /api/backoffice/auth/login`, `getCurrentPlatformAuthContext()`, atualização de `/backoffice/login` e atualização de `requirePlatformAdmin()` em `src/server/policies/rbac.ts`.
- Remoção da criação de `Membership` do Super Admin em `prisma/seed.ts` e `provisionTenantFromBackoffice()` (`src/modules/backoffice/service.ts`), mais script idempotente `prisma/scripts/detach-superadmin-memberships.ts` (`pnpm db:detach-superadmin-memberships`).
- Tratamento defensivo em `getBackofficeOverview()` e testes Vitest cobrindo login, refresh e acesso ao `/backoffice` com 0 memberships.

## Critérios de Aceite
- Super Admin sem nenhuma `Membership` consegue autenticar em `/backoffice/login` e operar `/backoffice/**` e `/api/backoffice/**`.
- Conta comum (`isPlatformAdmin = false`) recebe `401`/`403` em `/api/backoffice/auth/login` e `/api/backoffice/**`.
- `pnpm db:seed` não vincula `admin@moinho.local` a nenhum tenant de cliente.
- `pnpm check` passa sem regressões.

