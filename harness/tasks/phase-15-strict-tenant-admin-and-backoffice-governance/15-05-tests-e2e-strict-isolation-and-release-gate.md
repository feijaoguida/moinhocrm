# Task 15-05 — Atualização de Testes (Vitest + E2E), Documentação e Gate Final

- **Fase:** Phase 15 — Strict Tenant Admin & Independent Backoffice Governance
- **Status:** Concluída (`pnpm check + pnpm build + pnpm test:e2e` verdes)
- **Spec:** `specs/005-strict-tenant-admin-and-backoffice-governance/spec.md` (FR-05)
- **Tasks SpecKit:** T123–T125

## Objetivo
Atualizar toda a suíte de testes automatizados (Vitest e Playwright), adicionar suíte E2E dedicada ao isolamento estrito entre `/backoffice` e `/<slug>/admin`, atualizar a documentação operacional e validar o gate final completo.

## Entregáveis
- Atualização das specs Playwright existentes (`e2e/auth-rbac.spec.ts`, `e2e/page-builder-publish.spec.ts`, `e2e/backoffice-and-multitenant.spec.ts`) para autenticar admins de clientes em `/<slug>/admin/login` e Super Admin em `/backoffice/login`.
- Criação da spec E2E `e2e/strict-tenant-admin-isolation.spec.ts` cobrindo:
  - Super Admin (0 memberships) autenticando em `/backoffice/login`, realizando CRUD completo de tenant (criar, editar slug/nome, criar/editar usuário, entrar/sair de modo suporte e excluir com `confirmSlug`);
  - Admin da `empresa1` autenticando em `/empresa1/admin/login`, sendo bloqueado em `/empresa2/admin/login` e tendo cookie rejeitado em `/empresa2/admin`;
  - Bloqueio de `/admin` na raiz da plataforma e ausência de outros tenants/Super Admins na listagem de usuários do cliente.
- Atualização de `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md`, `docs/MEMORY.md` e `docs/PROGRESS.md` (incluindo comando `pnpm db:detach-superadmin-memberships` no runbook).
- Execução completa de `pnpm check`, `pnpm build` e `pnpm test:e2e`, mais fechamento de Harness e SpecKit.

## Critérios de Aceite
- `pnpm check` (`eslint`, `tsc --noEmit`, `prettier --check .`, `vitest run`) 100% verde.
- `pnpm build` 100% verde sem avisos ou erros.
- `pnpm test:e2e` (todas as 8 specs Playwright) 100% verde.

