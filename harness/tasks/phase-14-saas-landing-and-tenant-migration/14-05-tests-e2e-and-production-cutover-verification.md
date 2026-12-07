# Task 14-05 — Atualização de Testes (Vitest + E2E), Runbook de Cutover e Gate Final

- **Fase:** Phase 14 — SaaS Root Landing & `moinhomaquinas` Migration
- **Status:** Concluída
- **Spec:** `specs/004-saas-landing-and-moinhomaquinas-migration/spec.md` (FR-05)
- **Tasks SpecKit:** T103–T105

## Objetivo
Atualizar toda a suíte de testes automatizados (Vitest e Playwright) para a nova arquitetura de raiz SaaS + `/moinhomaquinas`, documentar o runbook seguro de migração em Homologação e Produção na Vercel + Neon, e concluir o gate completo de verificação.

## Entregáveis
- Atualização de testes existentes afetados pela saída da Moinho da raiz:
  - `src/modules/public/public-site.test.ts`
  - `e2e/catalog-and-media.spec.ts`
  - `e2e/leads-and-lgpd.spec.ts`
  - `e2e/seo-redirects.spec.ts`
- Nova spec Playwright `e2e/saas-landing-and-moinhomaquinas.spec.ts` cobrindo ponta a ponta:
  - `/` renderizando a página de venda do SaaS;
  - Navegação da vitrine para `/moinhomaquinas` e subrotas mantendo `basePath`;
  - Redirect `308` de `/moinho` → `/moinhomaquinas`;
  - Submissão de lead comercial na raiz (`/`) e conferência pelo Super Admin em `/backoffice/leads`;
  - `robots.txt` e `sitemap.xml` distintos entre raiz SaaS e `/moinhomaquinas`.
- Atualização de `docs/ambientes-e-deploy-vercel.md` e `docs/operacao-producao.md` com o runbook de cutover (migrations + `pnpm db:migrate-moinhomaquinas` + smoke tests em `moinhocrm.vercel.app/` e `moinhocrm.vercel.app/moinhomaquinas`).
- Execução completa de `pnpm check`, `pnpm build` e `pnpm test:e2e` e atualização final do Harness, SpecKit (`tasks.md`) e `docs/PROGRESS.md`.

## Critérios de Aceite
- `pnpm check` (`lint`, `typecheck`, `format:check`, `test`) 100% verde.
- `pnpm build` 100% verde sem erros de TypeScript ou `cacheComponents`.
- `pnpm test:e2e` (todas as 6 specs Playwright) 100% verde.
- Documentação de cutover validada e pronta para aplicação em Homologação e Produção.

