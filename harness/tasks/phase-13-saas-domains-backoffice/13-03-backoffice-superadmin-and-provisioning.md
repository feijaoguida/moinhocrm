# Task 13-03 — Portal `/backoffice` do Super Admin e Provisionamento de Tenants

- **Fase:** Phase 13 — SaaS Multi-Tenant Domains & Backoffice
- **Status:** Concluída
- **Spec:** `specs/003-saas-multitenant-domains-backoffice/spec.md` (FR-03)
- **Tasks SpecKit:** T080–T083

## Objetivo
Criar o portal `/backoffice` exclusivo para o dono do SaaS (`isPlatformAdmin = true`) cadastrar e gerenciar tenants, provisionando automaticamente o administrador inicial de cada empresa para que o cliente consiga entrar e criar seu próprio site, com base estrutural preparada para planos futuros (sem cobrança nesta fase).

## Entregáveis
- Guard server-side `requirePlatformAdmin()` bloqueando usuários não-superadmin com HTTP 403 em todas as rotas `/api/backoffice/**` e páginas `/backoffice/**`.
- Layout dedicado `src/app/(backoffice)/backoffice/layout.tsx` com navegação própria e dashboard consolidado (`/backoffice`).
- Endpoints `/api/backoffice/overview`, `/api/backoffice/tenants`, `/api/backoffice/tenants/[id]` (consulta e alteração de status `ACTIVE`/`SUSPENDED`) e `/api/backoffice/tenants/[id]/domains`.
- Evolução de `createTenantWithBootstrap` para provisionar o usuário `TENANT_ADMIN` inicial (senha com Argon2id ou link de redefinição via SMTP), roles de sistema, `SiteSetting`, página inicial starter e domínio customizado opcional (já nascendo acessível via `/<slug>` e subdomínio).
- Telas `/backoffice/tenants` e `/backoffice/tenants/[id]` com criação guiada, URLs de acesso do tenant, suspensão/reativação e ação auditada para entrar no `/admin` do tenant.
- Testes de integração Vitest validando isolamento RBAC do `/backoffice`, provisionamento completo e bloqueio de tenant suspenso.
