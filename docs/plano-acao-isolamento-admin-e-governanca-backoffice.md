# Plano de Ação — Isolamento Estrito do `/admin` por Domínio/Tenant e Governança Completa no `/backoffice` (Fase 15)

> **SpecKit:** [`specs/005-strict-tenant-admin-and-backoffice-governance/`](file:///home/feijao/projetos/moinhocms/specs/005-strict-tenant-admin-and-backoffice-governance/spec.md)
> **Harness:** [`harness/tasks/phase-15-strict-tenant-admin-and-backoffice-governance/`](file:///home/feijao/projetos/moinhocms/harness/tasks/phase-15-strict-tenant-admin-and-backoffice-governance/15-01-independent-superadmin-session-and-backoffice-stability.md)
> **ADR:** `ADR-023` em [`harness/docs/decisions.md`](file:///home/feijao/projetos/moinhocms/harness/docs/decisions.md)
> **Status:** Planejado (pronto para execução sequencial `15-01` → `15-05`)

---

## 1. Diagnóstico do Estado Atual (Auditoria do Repositório)

### A. Por que `/backoffice` não carregou na sessão local atual
- O processo `next dev` em execução foi iniciado antes da migration `20261207100000_add_platform_leads` e do `prisma generate` da Fase 14. Como [`src/lib/prisma/index.ts`](file:///home/feijao/projetos/moinhocms/src/lib/prisma/index.ts) mantém o `PrismaClient` em cache (`globalThis`), o cliente antigo em memória não conhece `prisma.platformLead`, fazendo `getBackofficeOverview()` falhar em runtime até o reinício do `pnpm dev`.
- Além do reinício imediato do servidor de desenvolvimento, a Tarefa `15-01` adicionará tratamento defensivo em `getBackofficeOverview()` para que contagens auxiliares não derrubem o carregamento do painel.

### B. Divergências Arquiteturais Identificadas

| Requisito de Governança SaaS | Estado Atual no Código | Correção Planejada (Fase 15) |
|---|---|---|
| **Super Admin não pertence a nenhum tenant** | `loginWithPassword()`, `refreshSession()` e `getAuthContextFromToken()` em `src/modules/auth/service.ts` exigem `session.activeTenantId` + `Membership` ativo (`loadMembershipContext()`). `prisma/seed.ts` e `provisionTenantFromBackoffice()` criam `Membership` do Super Admin dentro dos tenants de clientes. | Sessão dedicada `SessionScope.PLATFORM` (`activeTenantId: null`) em `/api/backoffice/auth/login` e `requirePlatformAdmin()`, funcionando com **0 memberships** (`15-01`). |
| **Admin acessível somente via `/<slug>/admin`, `<slug>.dominio/admin` ou `empresa.com.br/admin`** | `src/modules/tenants/proxy-routing.ts` (linhas 173–176) bloqueia `/<slug>/admin` no rewrite; `/admin` roda na raiz (`localhost:3000/admin`) sem saber qual tenant está na URL; `POST /api/auth/login` escolhe `user.memberships[0]` sem validar o tenant da URL. | Reescrever `/<slug>/admin/**`, `/<slug>/api/admin/**` e `/<slug>/api/auth/**` em `src/proxy.ts`; bloquear `/admin` na raiz da plataforma; vincular login e sessão ao `tenantId` resolvido da URL/domínio (`15-02`). |
| **Admin da empresa 1 não pode acessar Admin da empresa 2** | `getCurrentAuthContext()` e `requireAuth()` não comparam `session.activeTenantId` com `requestTenant.tenantId`; um usuário ou cookie válido em um tenant não é validado contra o tenant da URL/domínio atual. | Exigir `Membership` ativo exclusivamente no `requestTenant.tenantId` durante o login e validar `auth.tenantId === requestTenant.tenantId` em toda rota/API `/admin` (`403 TENANT_MISMATCH` / redirect para login do domínio) (`15-02`). |
| **Zero informações de outros tenants e usuários de fora no `/admin`** | `AdminSidebarNav` exibe **"Tenants"** (`/admin/tenants`) e **"Backoffice SaaS"**; `/api/admin/tenants` e `/api/auth/switch-tenant` existem dentro do `/admin`; logo da Moinho está hardcoded na sidebar; `users/service.ts` não filtra contas `isPlatformAdmin` nem isola edições ao `Membership` do tenant. | Remover `/admin/tenants`, botão Backoffice, `switch-tenant` e logo hardcoded do `/admin`; propagar `basePath` em toda a UI/APIs do `/admin`; filtrar `isPlatformAdmin: false` e restringir alterações em `users/service.ts` ao `Membership` do tenant (`15-03`). |
| **CRUD completo de tenants e usuários no `/backoffice`** | `/backoffice/tenants/[id]` permite criar, listar, editar dados básicos, gerenciar domínios e entrar no tenant, mas não edita `slug`, não possui `DELETE` seguro nem CRUD de usuários do tenant diretamente no `/backoffice`, e o modo suporte ainda depende de `Membership`. | Adicionar edição de `slug`, exclusão definitiva segura (`DELETE` com `confirmSlug` + limpeza na Vercel + revogação de sessões), CRUD completo de usuários do tenant em `/backoffice/tenants/[id]` e modo suporte temporário `PLATFORM_IMPERSONATION` sem `Membership` permanente (`15-04`). |

---

## 2. Matriz de Rastreabilidade (Fase 15)

| Tarefa Harness | Tasks SpecKit | Escopo Principal | Arquivos-Chave Impactados |
|---|---|---|---|
| **15-01** | `T106`–`T109` | Sessão `PLATFORM` independente (0 memberships), login exclusivo `/api/backoffice/auth/login`, script de desvinculação e resiliência do `/backoffice` | `prisma/schema.prisma`, `prisma/migrations/*_add_session_scope`, `prisma/seed.ts`, `prisma/scripts/detach-superadmin-memberships.ts`, `src/modules/auth/types.ts`, `src/modules/auth/service.ts`, `src/app/api/backoffice/auth/login/route.ts`, `src/server/policies/rbac.ts`, `src/modules/backoffice/service.ts` |
| **15-02** | `T110`–`T114` | Roteamento `/<slug>/admin/**` + `/<slug>/api/admin/**` + `/<slug>/api/auth/**`, bloqueio de `/admin` na raiz, login preso ao tenant da URL e validação `auth.tenantId === requestTenant.tenantId` | `src/modules/tenants/proxy-routing.ts`, `src/proxy.ts`, `src/modules/auth/service.ts`, `src/app/api/auth/login/route.ts`, `src/server/policies/rbac.ts`, `src/app/(admin)/admin/layout.tsx`, `src/app/(admin)/admin/login/page.tsx` |
| **15-03** | `T115`–`T118` | Propagação de `basePath` no `/admin`, remoção de `/admin/tenants` e `switch-tenant`, branding dinâmico por tenant, faixa `PLATFORM_IMPERSONATION` e isolamento estrito em `users/service.ts` | `src/components/admin/admin-shell.tsx`, `src/components/admin/admin-sidebar-nav.tsx`, `src/components/admin/login-form.tsx`, `src/components/admin/logout-button.tsx`, `src/components/admin/*-manager.tsx`, `src/modules/users/service.ts`, `src/app/(admin)/admin/tenants/**`, `src/app/api/admin/tenants/**`, `src/app/api/auth/switch-tenant/**`, `src/components/saas/*` |
| **15-04** | `T119`–`T122` | CRUD completo de tenants no `/backoffice` (editar `slug`, excluir com `confirmSlug`), CRUD de usuários do tenant em `/backoffice/tenants/[id]` e modo suporte `PLATFORM_IMPERSONATION` | `src/modules/backoffice/service.ts`, `src/app/api/backoffice/tenants/[id]/route.ts`, `src/app/api/backoffice/tenants/[id]/users/**`, `src/app/api/backoffice/tenants/[id]/enter/route.ts`, `src/app/api/backoffice/impersonation/exit/route.ts`, `src/components/backoffice/backoffice-tenant-detail.tsx` |
| **15-05** | `T123`–`T125` | Atualização dos testes Vitest e Playwright existentes, nova spec E2E de isolamento estrito e CRUD do `/backoffice`, docs e gate final | `e2e/auth-rbac.spec.ts`, `e2e/page-builder-publish.spec.ts`, `e2e/backoffice-and-multitenant.spec.ts`, `e2e/strict-tenant-admin-isolation.spec.ts`, `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md`, `docs/MEMORY.md`, `docs/PROGRESS.md` |

---

## 3. Detalhamento Técnico das Tarefas

### Tarefa `15-01` — Sessão `PLATFORM` Independente para Super Admin e Estabilização do `/backoffice`
1. **Schema & Migration (`add_session_scope`):**
   - Adicionar `enum SessionScope { PLATFORM, TENANT, PLATFORM_IMPERSONATION }` e coluna `Session.scope SessionScope @default(TENANT)` em `prisma/schema.prisma` (`Session.activeTenantId` permanece `String?`).
2. **Autenticação de Plataforma (`src/modules/auth/types.ts`, `src/modules/auth/service.ts`):**
   - Separar `PlatformAuthContext` (`userId`, `email`, `name`, `isPlatformAdmin: true`, `sessionId`, `scope: "PLATFORM" | "PLATFORM_IMPERSONATION"`) de `AuthContext` (sempre vinculado a um tenant).
   - Criar `loginPlatformAdmin()` exigindo `user.isPlatformAdmin === true` e criando `Session` com `scope: "PLATFORM"`, `activeTenantId: null` (funciona com **0 memberships**).
   - Criar `POST /api/backoffice/auth/login` e apontar `/backoffice/login` para este endpoint.
   - Atualizar `getCurrentPlatformAuthContext()` e `requirePlatformAdmin()` para validar sessões `PLATFORM` / `PLATFORM_IMPERSONATION` sem exigir `Membership`.
3. **Desvinculação do Super Admin de Tenants de Clientes:**
   - Atualizar `prisma/seed.ts` e `provisionTenantFromBackoffice()` para não criar `Membership` do Super Admin dentro de tenants de clientes.
   - Criar script idempotente `prisma/scripts/detach-superadmin-memberships.ts` (`pnpm db:detach-superadmin-memberships`) removendo memberships legadas de contas `isPlatformAdmin = true`.
4. **Resiliência e Testes:**
   - Adicionar tratamento defensivo em `getBackofficeOverview()` e testes Vitest garantindo login e operação do `/backoffice` para Super Admin com 0 memberships.

---

### Tarefa `15-02` — `/admin` Exclusivo por Domínio/Path do Tenant e Isolamento de Login/Sessão
1. **Rewrite no Proxy (`src/modules/tenants/proxy-routing.ts` e `src/proxy.ts`):**
   - Permitir rewrite de `/<slug>/admin`, `/<slug>/admin/**`, `/<slug>/api/admin/**` e `/<slug>/api/auth/**` no host raiz para `/admin/**`, `/api/admin/**` e `/api/auth/**`, injetando `x-tenant-path-slug` e `x-tenant-base-path: /<slug>`.
   - Manter `/<slug>/backoffice/**` bloqueado (o `/backoffice` existe exclusivamente no domínio raiz da plataforma).
   - Em subdomínio (`empresa1.localhost:3000/admin`) ou domínio próprio (`empresa1.com.br/admin`), o `Host` resolve o tenant com `basePath: ""`.
2. **Bloqueio de `/admin` na Raiz da Plataforma:**
   - Acessar `/admin/**` na raiz (`localhost:3000/admin`, `moinhocrm.vercel.app/admin`) sem contexto de tenant exibe tela neutra orientando o acesso via `/<sua-empresa>/admin` ou domínio próprio (com atalho para `/backoffice/login` apenas para o dono da plataforma).
   - `/api/admin/**` e `/api/auth/login` chamados na raiz sem contexto de tenant retornam `404 TENANT_CONTEXT_REQUIRED`.
3. **Login Preso ao Tenant da URL (`POST /api/auth/login`):**
   - Resolver `requestTenant = await resolveTenantFromHeaders(request.headers)`.
   - Exigir `Membership` `ACTIVE` do usuário **exclusivamente para `requestTenant.tenantId`** e rejeitar contas `isPlatformAdmin` (que autenticam apenas em `/backoffice/login`).
4. **Validação de Sessão vs. Tenant da URL (`getCurrentAuthContext` / `requireAuth` / `requirePermission`):**
   - Toda requisição `/admin/**` e `/api/admin/**` exige `session.activeTenantId === requestTenant.tenantId`.
   - Cookie da `empresa1` acessando `/empresa2/admin` é tratado como não autenticado para `empresa2` (redireciona para `/empresa2/admin/login` na UI e retorna `403 TENANT_MISMATCH` nas APIs).

---

### Tarefa `15-03` — Propagação de `basePath` no `/admin` e Remoção Total de Vazamentos Cross-Tenant
1. **Propagação de `basePath` na UI e APIs do `/admin`:**
   - Criar helpers `withAdminPath(basePath, path)` e `withTenantApiPath(basePath, apiPath)` propagando `basePath` do servidor para `AdminShell`, `AdminSidebarNav`, `LoginForm`, `LogoutButton`, `forgot-password`, `reset-password`, redirects das páginas `/admin/**` e chamadas `fetch()` dos managers.
2. **Remoção de Superfícies Cross-Tenant do `/admin`:**
   - Remover `/admin/tenants`, item **"Tenants"** e botão **"Backoffice SaaS"** da `AdminSidebarNav`, `/api/admin/tenants` e `/api/auth/switch-tenant`.
   - Substituir o logo hardcoded da Moinho na `AdminSidebarNav` pelo logo do próprio tenant (`SiteSetting.logoMediaId`) ou monograma do `tenantName`.
   - Quando `scope === "PLATFORM_IMPERSONATION"`, exibir banner explícito no `AdminShell` com botão **"Encerrar suporte e voltar ao Backoffice"**.
   - Atualizar links da landing do SaaS (`SaasHeader`, `SaasFooter`) para `/moinhomaquinas/admin/login` (demo do cliente) e `/backoffice/login` (Super Admin).
3. **Isolamento Estrito de Usuários (`src/modules/users/service.ts`):**
   - Filtrar `user: { isPlatformAdmin: false }` em `listTenantMembers()`.
   - Restringir `updateTenantMember()` ao `Membership` do tenant (`roleId`, `status`), sem alterar `User.isActive` globalmente nem permitir modificar contas `isPlatformAdmin`.
   - Bloquear `createTenantUser()` para contas `isPlatformAdmin`.

---

### Tarefa `15-04` — CRUD Completo de Tenants e Usuários no `/backoffice`
1. **CRUD Completo de Tenants (`/api/backoffice/tenants/[id]`):**
   - `PATCH`: editar `name`, `slug` (validando slugs reservados e unicidade), `status`, `planKey`, `allowCustomDomains`, `locale` e `timezone`.
   - `DELETE`: exigir `{ confirmSlug: tenant.slug }`, revogar sessões ativas, remover domínios vinculados na Vercel (`removeDomainFromVercel`) e registrar `AuditLog`.
2. **CRUD de Usuários do Tenant pelo Super Admin (`/api/backoffice/tenants/[id]/users`):**
   - `GET / POST /api/backoffice/tenants/[id]/users` e `PATCH / DELETE /api/backoffice/tenants/[id]/users/[membershipId]` para listar, criar, editar papel, suspender/reativar, redefinir senha e desvincular usuários do tenant diretamente no `/backoffice`.
3. **Modo Suporte Auditado (`PLATFORM_IMPERSONATION`):**
   - `POST /api/backoffice/tenants/[id]/enter` cria sessão temporária `PLATFORM_IMPERSONATION` (`activeTenantId: tenant.id`, sem `Membership`) e devolve URL de entrada (`/<slug>/admin` ou domínio customizado ativo).
   - `POST /api/backoffice/impersonation/exit` restaura sessão `PLATFORM` (`activeTenantId: null`) e redireciona para `/backoffice/tenants/[id]`.
4. **UI em `/backoffice/tenants/[id]`:**
   - Seções organizadas em `BackofficeTenantDetail`: **Dados & Ações (Editar / Suspender / Excluir)**, **Domínios & DNS**, **Usuários do Tenant (CRUD)** e **Modo Suporte (`/<slug>/admin`)**.

---

### Tarefa `15-05` — Atualização de Testes (Vitest + E2E), Documentação e Gate Final
1. **Atualização dos E2E existentes:**
   - Atualizar `e2e/auth-rbac.spec.ts`, `e2e/page-builder-publish.spec.ts` e `e2e/backoffice-and-multitenant.spec.ts` para usar `/moinhomaquinas/admin/login` e `/<tenantSlug>/admin/login`.
2. **Nova Spec E2E (`e2e/strict-tenant-admin-isolation.spec.ts`):**
   - Super Admin (0 memberships) faz login em `/backoffice/login`, cria tenant, edita nome/slug, cria/edita usuário pelo `/backoffice`, entra em modo suporte em `/<slug>/admin`, encerra suporte de volta ao `/backoffice` e exclui tenant de teste com `confirmSlug`.
   - Admin da `empresa1` acessa `/empresa1/admin`, é bloqueado no login de `/empresa2/admin/login` e é bloqueado ao tentar reaproveitar sessão em `/empresa2/admin`.
   - Confirma bloqueio de `/admin` na raiz e ausência de outros tenants/Super Admins na tela de usuários do cliente.
3. **Gate Final:**
   - Atualizar `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md`, `docs/MEMORY.md`, `docs/PROGRESS.md`, Harness e SpecKit, validando `pnpm check`, `pnpm build` e `pnpm test:e2e`.

---

## 4. Ordem de Execução Recomendada

```text
15-01 (Sessão PLATFORM Super Admin sem tenant + resiliência /backoffice)
  └─▶ 15-02 (/<slug>/admin/** + bloqueio /admin na raiz + login/sessão presos ao tenant)
        └─▶ 15-03 (basePath no /admin + remoção de leaks cross-tenant + users/service.ts)
              └─▶ 15-04 (CRUD completo de tenants/usuários no /backoffice + PLATFORM_IMPERSONATION)
                    └─▶ 15-05 (Testes Vitest/E2E de isolamento estrito + Docs + Gate Final)
```

