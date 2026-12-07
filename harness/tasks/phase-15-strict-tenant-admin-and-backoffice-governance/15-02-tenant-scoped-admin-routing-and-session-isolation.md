# Task 15-02 — `/admin` Exclusivo por Domínio/Path do Tenant e Isolamento Estrito de Login/Sessão

- **Fase:** Phase 15 — Strict Tenant Admin & Independent Backoffice Governance
- **Status:** Concluída
- **Spec:** `specs/005-strict-tenant-admin-and-backoffice-governance/spec.md` (FR-02)
- **Tasks SpecKit:** T110–T114

## Objetivo
Garantir que o painel `/admin` só exista sob o endereço de um tenant válido (`/<slug>/admin`, `<slug>.<APP_ROOT_DOMAIN>/admin` ou `<domínio-próprio>/admin`), bloqueando `/admin` na raiz da plataforma e validando no servidor que login e cookie de sessão pertencem exatamente ao tenant da URL/domínio atual.

## Entregáveis
- Atualização de `src/modules/tenants/proxy-routing.ts` e `src/proxy.ts` para reescrever `/<slug>/admin/**`, `/<slug>/api/admin/**` e `/<slug>/api/auth/**` no host raiz para as rotas internas com `x-tenant-path-slug` e `x-tenant-base-path: /<slug>`, mantendo `/<slug>/backoffice/**` bloqueado.
- Bloqueio de `/admin/**` na raiz da plataforma sem tenant resolvido (tela neutra orientando acesso por `/<sua-empresa>/admin` ou domínio próprio, com link para `/backoffice/login` e `/`) e resposta `404 TENANT_CONTEXT_REQUIRED` em `/api/admin/**` e `/api/auth/login` chamados na raiz.
- Vinculação estrita de `POST /api/auth/login` (`loginWithPassword`) ao `requestTenant.tenantId` resolvido no servidor: exige `Membership` `ACTIVE` exclusivamente nesse tenant e rejeita contas `isPlatformAdmin`.
- Validação obrigatória `auth.tenantId === requestTenant.tenantId` em `getCurrentAuthContext()`, `requireAuth()` e `requirePermission()` (`403 TENANT_MISMATCH` nas APIs; redirect para `<basePath>/admin/login` nas páginas UI).
- Testes Vitest cobrindo rewrite de `/<slug>/admin`, bloqueio da raiz `/admin`, rejeição de login cruzado (`empresa1` em `empresa2`) e rejeição de cookie de outro tenant.

## Critérios de Aceite
- Admin da `empresa1` não consegue autenticar em `/empresa2/admin/login` (nem em `empresa2.com.br/admin/login`).
- Cookie autenticado na `empresa1` não acessa `/empresa2/admin` nem `/empresa2/api/admin/**` (`403 TENANT_MISMATCH` / redirect para login da `empresa2`).
- `localhost:3000/admin` e `moinhocrm.vercel.app/admin` nunca carregam painel de nenhum tenant.
- `pnpm check` passa sem regressões.

