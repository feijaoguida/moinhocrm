# Task 14-01 — Migração In-Place `moinho` → `moinhomaquinas` e Desvinculação dos Domínios Raiz

- **Fase:** Phase 14 — SaaS Root Landing & `moinhomaquinas` Migration
- **Status:** Concluída
- **Spec:** `specs/004-saas-landing-and-moinhomaquinas-migration/spec.md` (FR-01)
- **Tasks SpecKit:** T087–T090

## Objetivo
Transportar sem perda de dados o tenant existente da Moinho Máquinas (`slug: "moinho"`) para `slug: "moinhomaquinas"` (acessível em `/moinhomaquinas` e `moinhomaquinas.<APP_ROOT_DOMAIN>`), removendo vínculos com os hosts raiz da plataforma (`localhost`, `127.0.0.1`, `moinhocrm.vercel.app`) e impedindo que qualquer tenant cadastre o domínio raiz do SaaS como domínio customizado.

## Entregáveis
- Script idempotente `prisma/scripts/migrate-moinho-to-moinhomaquinas.ts` e comando `pnpm db:migrate-moinhomaquinas` no `package.json`:
  - Renomeia in-place `slug: "moinho"` → `"moinhomaquinas"` preservando 100% de páginas, revisões, seções, produtos, categorias, artigos, mídias, menus, leads, usuários/memberships, configurações e redirecionamentos.
  - Remove da tabela `Domain` apenas hosts raiz da plataforma (`localhost`, `127.0.0.1`, `*.vercel.app` do projeto, `APP_ROOT_DOMAIN`), mantendo eventuais domínios customizados reais (`moinhomaquinas.com.br`).
  - Grava evento de auditoria (`tenant.slug_migrated`).
- Atualização de `prisma/seed.ts` para usar `slug: "moinhomaquinas"` (com reconciliação segura se encontrar `"moinho"`) sem cadastrar hosts raiz da plataforma em `Domain`.
- Atualização de `src/modules/auth/service.ts` (preferência de membership inicial `"moinhomaquinas"`) e `src/modules/domains/service.ts` (bloqueio de hosts raiz em `createTenantDomain` com `PLATFORM_ROOT_HOST_RESERVED` e permissão para remover o último domínio customizado em modo híbrido).
- Testes Vitest cobrindo bloqueio de domínio raiz, remoção do último domínio customizado e idempotência da migração.

## Critérios de Aceite
- Todo conteúdo existente do tenant `moinho` fica intacto sob `slug: "moinhomaquinas"` após rodar `pnpm db:migrate-moinhomaquinas` ou `pnpm db:seed`.
- Nenhum registro na tabela `Domain` aponta `localhost` ou `moinhocrm.vercel.app` para um tenant.
- Tentativa de cadastrar `localhost` ou `moinhocrm.vercel.app` em `/api/admin/domains` retorna `400` (`PLATFORM_ROOT_HOST_RESERVED`).
- `pnpm check` passa sem regressões.

