# Task 15-04 — CRUD Completo de Tenants e Usuários no `/backoffice`

- **Fase:** Phase 15 — Strict Tenant Admin & Independent Backoffice Governance
- **Status:** Concluída (`typegen + tsc + backoffice/service.test.ts` verdes)
- **Spec:** `specs/005-strict-tenant-admin-and-backoffice-governance/spec.md` (FR-04)
- **Tasks SpecKit:** T119–T122

## Objetivo
Consolidar no portal `/backoffice` toda a governança CRUD dos tenants da plataforma (criar, listar, editar inclusive `slug`, suspender/reativar, excluir com segurança), CRUD completo dos usuários de cada tenant e entrada temporária auditada em modo suporte (`PLATFORM_IMPERSONATION`) sem criar vínculo `Membership`.

## Entregáveis
- Evolução de `PATCH /api/backoffice/tenants/[id]` permitindo editar `slug` (validado contra slugs reservados e unicidade), `name`, `status`, `planKey`, `allowCustomDomains`, `locale` e `timezone`.
- Endpoint `DELETE /api/backoffice/tenants/[id]` exigindo `{ confirmSlug }`, revogando sessões ativas, removendo domínios na Vercel (`removeDomainFromVercel()`) e gravando `AuditLog`.
- Endpoints `/api/backoffice/tenants/[id]/users` (`GET`/`POST`) e `/api/backoffice/tenants/[id]/users/[membershipId]` (`PATCH`/`DELETE`) para governança completa de usuários do tenant (criar, trocar papel, suspender/reativar, redefinir senha e desvincular) diretamente pelo `/backoffice`.
- Evolução de `POST /api/backoffice/tenants/[id]/enter` para emitir sessão temporária `SessionScope.PLATFORM_IMPERSONATION` (sem criar `Membership`) retornando a URL de destino (`/<slug>/admin` ou domínio próprio ativo), e criação de `POST /api/backoffice/impersonation/exit` restaurando sessão `PLATFORM` e voltando para `/backoffice/tenants/[id]`.
- Atualização de `BackofficeTenantDetail` (`/backoffice/tenants/[id]`) com seções estruturadas de CRUD do tenant, Domínios DNS, Usuários do Tenant e Acesso Suporte.
- Testes Vitest de integração cobrindo edição de slug, exclusão com `confirmSlug`, CRUD de usuários no `/backoffice` e impersonação sem `Membership`.

## Critérios de Aceite
- Super Admin consegue listar todos os tenants, selecionar qualquer um e executar CRUD completo (tenant + domínios + usuários) diretamente no `/backoffice/tenants/[id]`.
- Entrar em modo suporte abre `/<slug>/admin` sem gravar `Membership` na tabela do cliente, e sair retorna à sessão `PLATFORM` no `/backoffice`.
- Exclusão de tenant exige digitação exata do `slug` e limpa recursos associados com `AuditLog`.
- `pnpm check` passa sem regressões.

