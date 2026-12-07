# Tasks: Phase 15 — Strict Tenant-Scoped `/admin` & Independent `/backoffice` Governance

**Feature:** `005-strict-tenant-admin-and-backoffice-governance`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/005-strict-tenant-admin-and-backoffice-governance/spec.md)  
**Plan:** [plan.md](file:///home/feijao/projetos/moinhocms/specs/005-strict-tenant-admin-and-backoffice-governance/plan.md)  
**Data Model:** [data-model.md](file:///home/feijao/projetos/moinhocms/specs/005-strict-tenant-admin-and-backoffice-governance/data-model.md)

## Phase 15 — Strict Tenant Admin & Independent Backoffice Governance

### 15-01 — Sessão `PLATFORM` Independente para Super Admin e Estabilização do `/backoffice`

- [x] T106 [15-01] Create Prisma migration `add_session_scope` adding `enum SessionScope` (`PLATFORM`, `TENANT`, `PLATFORM_IMPERSONATION`) and `Session.scope` (`@default(TENANT)`)
- [x] T107 [15-01] Separate `PlatformAuthContext` from `AuthContext` in `src/modules/auth/types.ts` and `src/modules/auth/service.ts`, implement `loginPlatformAdmin()` + `getCurrentPlatformAuthContext()` + `POST /api/backoffice/auth/login`, and update `requirePlatformAdmin()` to operate with zero tenant memberships
- [x] T108 [15-01] Stop attaching Super Admin `Membership` rows in `prisma/seed.ts` and `provisionTenantFromBackoffice()`, and create idempotent script `prisma/scripts/detach-superadmin-memberships.ts` (`pnpm db:detach-superadmin-memberships`)
- [x] T109 [15-01] Add defensive error resilience in `getBackofficeOverview()` and Vitest integration tests covering Super Admin login, refresh, and `/backoffice` access with 0 tenant memberships

### 15-02 — `/admin` Exclusivo por Domínio/Path do Tenant e Isolamento Estrito de Login/Sessão

- [x] T110 [15-02] Update `src/modules/tenants/proxy-routing.ts` and `src/proxy.ts` to rewrite `/<slug>/admin/**`, `/<slug>/api/admin/**`, and `/<slug>/api/auth/**` on platform root hosts to internal routes with `x-tenant-path-slug` and `x-tenant-base-path`, while keeping `/<slug>/backoffice/**` blocked
- [x] T111 [15-02] Block root `/admin/**` without a resolved tenant (render neutral tenant-access guidance page linking to `/backoffice/login` and `/`) and return `404 TENANT_CONTEXT_REQUIRED` on root `/api/admin/**` and `/api/auth/login`
- [x] T112 [15-02] Bind `POST /api/auth/login` (`loginWithPassword`) strictly to `requestTenant.tenantId` resolved server-side via `resolveTenantFromHeaders()`, requiring an `ACTIVE` `Membership` in that exact tenant and rejecting `isPlatformAdmin` accounts
- [x] T113 [15-02] Enforce `auth.tenantId === requestTenant.tenantId` in `getCurrentAuthContext()`, `requireAuth()`, and `requirePermission()` (`403 TENANT_MISMATCH` on APIs, redirect to `<basePath>/admin/login` in UI)
- [x] T114 [15-02] Add Vitest tests covering `/<slug>/admin` proxy rewrite, root `/admin` block, cross-tenant login rejection (`empresa1` admin on `empresa2`), and cross-tenant cookie rejection

### 15-03 — Propagação de `basePath` no `/admin` e Remoção Total de Vazamentos Cross-Tenant

- [x] T115 [15-03] Introduce `withAdminPath` / `withTenantApiPath` helpers and propagate resolved `basePath` across `AdminShell`, `AdminSidebarNav`, `LoginForm`, `LogoutButton`, `/admin/forgot-password`, `/admin/reset-password`, server redirects, and client `fetch()` calls in all `/admin` managers
- [x] T116 [15-03] Remove `/admin/tenants`, `"Tenants"` nav item, `"Backoffice SaaS"` button, `/api/admin/tenants`, and `/api/auth/switch-tenant` from `/admin`; replace hardcoded Moinho logo in `AdminSidebarNav` with active tenant logo/monogram; show explicit support banner in `AdminShell` only for `PLATFORM_IMPERSONATION`
- [x] T117 [15-03] Harden `src/modules/users/service.ts` to exclude `isPlatformAdmin` accounts from `listTenantMembers()`, isolate `updateTenantMember()` strictly to `Membership` fields (`roleId`, `status`) without modifying global `User` state across tenants, and block touching `isPlatformAdmin` accounts
- [x] T118 [15-03] Update `SaasHeader` and `SaasFooter` links so client demo admin points to `/moinhomaquinas/admin/login` and platform governance points to `/backoffice/login`, plus Vitest tests for `users/service.ts` isolation

### 15-04 — CRUD Completo de Tenants e Usuários no `/backoffice`

- [x] T119 [15-04] Extend `PATCH /api/backoffice/tenants/[id]` to allow editing `slug` (with reserved-slug and uniqueness checks) alongside `name`, `status`, `planKey`, `allowCustomDomains`, `locale`, and `timezone`
- [x] T120 [15-04] Implement `DELETE /api/backoffice/tenants/[id]` requiring `{ confirmSlug }`, revoking active sessions, removing domains via `removeDomainFromVercel()`, and recording `AuditLog`
- [x] T121 [15-04] Implement `/api/backoffice/tenants/[id]/users` (`GET`/`POST`) and `/api/backoffice/tenants/[id]/users/[membershipId]` (`PATCH`/`DELETE`) for full tenant-user governance from `/backoffice`
- [x] T122 [15-04] Evolve `POST /api/backoffice/tenants/[id]/enter` to create temporary `PLATFORM_IMPERSONATION` sessions (0 permanent memberships) redirecting to `/<slug>/admin`, implement `POST /api/backoffice/impersonation/exit`, update `BackofficeTenantDetail` UI with Tenant CRUD + Users CRUD + Support Access, and add Vitest integration tests

### 15-05 — Atualização de Testes (Vitest + E2E), Documentação e Gate Final

- [x] T123 [15-05] Update existing Playwright E2E specs (`e2e/auth-rbac.spec.ts`, `e2e/page-builder-publish.spec.ts`, `e2e/backoffice-and-multitenant.spec.ts`) to authenticate tenant admins at `/<slug>/admin/login` and Super Admin at `/backoffice/login`
- [x] T124 [15-05] Create Playwright E2E spec `e2e/strict-tenant-admin-isolation.spec.ts` validating Super Admin (0 memberships) full CRUD in `/backoffice`, support mode enter/exit, `empresa1` admin blocked on `empresa2`, root `/admin` blocked, and zero cross-tenant/Super Admin leakage in `/<slug>/admin`
- [x] T125 [15-05] Update `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md`, `docs/MEMORY.md`, and `docs/PROGRESS.md`, run `pnpm check`, `pnpm build`, and `pnpm test:e2e`, and finalize Harness + SpecKit
