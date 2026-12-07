# Implementation Plan: Strict Tenant-Scoped `/admin` & Independent `/backoffice` Governance (Phase 15)

**Feature:** `005-strict-tenant-admin-and-backoffice-governance`  
**Data:** 2026-12-07  
**Especificação:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/005-strict-tenant-admin-and-backoffice-governance/spec.md)  
**Modelo de Dados:** [data-model.md](file:///home/feijao/projetos/moinhocms/specs/005-strict-tenant-admin-and-backoffice-governance/data-model.md)  
**Mapa de tarefas:** [tasks.md](file:///home/feijao/projetos/moinhocms/specs/005-strict-tenant-admin-and-backoffice-governance/tasks.md)

---

## Constitution Check

| Princípio                       | Verificação no Plano                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. Multi-tenancy estrito**    | Reforça o isolamento no `/admin`: cada requisição administrativa valida no servidor que `requestTenant` (derivado do domínio/subdomínio ou rewrite `/<slug>` no proxy) coincide com `session.activeTenantId`. Super Admin opera em escopo `PLATFORM` sem `Membership` em clientes.                                                                        |
| **II. Segurança por padrão**    | Login do tenant exige `Membership` ativo exatamente no `requestTenant.tenantId` e bloqueia `isPlatformAdmin`. Login do `/backoffice` é isolado em `/api/backoffice/auth/login`. Impersonação usa sessão auditada `PLATFORM_IMPERSONATION` sem poluir `Membership`. Exclusão de tenant exige `confirmSlug` + `requirePlatformAdmin()` + CSRF + `AuditLog`. |
| **III. Page Builder tipado**    | Não altera contratos de seções ou templates; apenas garante que o editor `/<slug>/admin/pages/[id]` propague `basePath` em suas chamadas de API e preview.                                                                                                                                                                                                |
| **IV. Catálogo B2B industrial** | Nenhuma alteração nas regras de negócio do catálogo sob consulta.                                                                                                                                                                                                                                                                                         |
| **V. IA assistiva**             | Mantém configuração de IA isolada por `tenantId`, propagando `basePath` nas chamadas do Copiloto IA em `/<slug>/admin/ai`.                                                                                                                                                                                                                                |
| **VI. SSR e SEO factual**       | Mantém rotas `/admin/**` e `/backoffice/**` com `robots: noindex, nofollow`; links de demo na landing SaaS apontam explicitamente para `/moinhomaquinas/admin/login` e `/backoffice/login`.                                                                                                                                                               |
| **VII. Stack e Next.js 16.5**   | Zero novas dependências NPM. Migration Prisma versionada (`add_session_scope`). Preserva `<Suspense>` sob `cacheComponents: true`. Gate obrigatório: `pnpm check`, `pnpm build` e `pnpm test:e2e`.                                                                                                                                                        |

---

## Decisões Arquiteturais (ADR-023)

1. **Separação de Escopos de Sessão (`SessionScope`):**
   - `PLATFORM`: exclusiva do Super Admin no `/backoffice` (`activeTenantId = null`, sem `Membership`).
   - `TENANT`: exclusiva de usuários do cliente no `/admin` do seu domínio/path (`activeTenantId = tenant.id`).
   - `PLATFORM_IMPERSONATION`: sessão temporária emitida pelo `/backoffice` ao clicar em "Acessar Painel do Cliente", permitindo suporte auditado sem criar `Membership` permanente, com botão explícito para encerrar e retornar ao `/backoffice`.
2. **Acesso Exclusivo do `/admin` por Domínio ou `/<slug>`:**
   - `src/proxy.ts` reescreve `/<slug>/admin/**`, `/<slug>/api/admin/**` e `/<slug>/api/auth/**` na raiz da plataforma para os handlers internos injetando `x-tenant-path-slug` e `x-tenant-base-path`.
   - `/admin` na raiz da plataforma nunca carrega dados de nenhum tenant.
3. **Governança Completa no `/backoffice`:**
   - Todo CRUD de tenants (incluindo edição de `slug` e exclusão com confirmação `confirmSlug`) e CRUD de usuários do tenant passa a ser operado no `/backoffice/tenants/[id]`, eliminando `/admin/tenants` e `/api/auth/switch-tenant` do painel do cliente.

---

## Estrutura da Fase 15 (5 Tarefas no Harness)

1. **`15-01` — Sessão `PLATFORM` Independente para Super Admin e Estabilização do `/backoffice` (`T106`–`T109`):**
   - Migration Prisma `add_session_scope` (`SessionScope` + `Session.scope`).
   - `PlatformAuthContext`, `loginPlatformAdmin()`, `POST /api/backoffice/auth/login`, `getCurrentPlatformAuthContext()`, `requirePlatformAdmin()` sem exigir `Membership`.
   - Atualização de `prisma/seed.ts` e `provisionTenantFromBackoffice()` + script `pnpm db:detach-superadmin-memberships`.
   - Resiliência de `getBackofficeOverview()` + testes Vitest.

2. **`15-02` — `/admin` Exclusivo por Domínio/Path do Tenant e Isolamento de Login/Sessão (`T110`–`T114`):**
   - Rewrite `/<slug>/admin/**`, `/<slug>/api/admin/**` e `/<slug>/api/auth/**` em `proxy-routing.ts` + `src/proxy.ts`.
   - Bloqueio de `/admin/**` e `/api/admin/**` na raiz sem contexto de tenant.
   - Login preso ao `requestTenant.tenantId` e validação `auth.tenantId === requestTenant.tenantId` em `getCurrentAuthContext` / `requireAuth` / `requirePermission` + testes Vitest.

3. **`15-03` — Propagação de `basePath` no `/admin` e Remoção Total de Vazamentos Cross-Tenant (`T115`–`T118`):**
   - `withAdminPath` / `withTenantApiPath` em `AdminShell`, `AdminSidebarNav`, `LoginForm`, `LogoutButton`, forgot/reset password, redirects e managers.
   - Remoção de `/admin/tenants`, `/api/admin/tenants`, `/api/auth/switch-tenant` e logo hardcoded; banner `PLATFORM_IMPERSONATION`.
   - Endurecimento de `src/modules/users/service.ts` (filtro `isPlatformAdmin: false`, isolamento de `Membership`).
   - Atualização dos links na landing SaaS (`SaasHeader`, `SaasFooter`).

4. **`15-04` — CRUD Completo de Tenants e Usuários no `/backoffice` (`T119`–`T122`):**
   - Edição de `slug` e exclusão segura (`DELETE` com `confirmSlug`) em `/api/backoffice/tenants/[id]`.
   - CRUD completo de usuários do tenant em `/api/backoffice/tenants/[id]/users/**`.
   - Modo suporte `PLATFORM_IMPERSONATION` em `/api/backoffice/tenants/[id]/enter` e `/api/backoffice/impersonation/exit`.
   - UI completa em `BackofficeTenantDetail` (`/backoffice/tenants/[id]`) + testes Vitest.

5. **`15-05` — Atualização de Testes (Vitest + E2E), Documentação e Gate Final (`T123`–`T125`):**
   - Atualização de `e2e/auth-rbac.spec.ts`, `e2e/page-builder-publish.spec.ts` e `e2e/backoffice-and-multitenant.spec.ts`.
   - Nova spec `e2e/strict-tenant-admin-isolation.spec.ts`.
   - Atualização de `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md`, `docs/MEMORY.md`, `docs/PROGRESS.md` e execução de `pnpm check`, `pnpm build` e `pnpm test:e2e`.
