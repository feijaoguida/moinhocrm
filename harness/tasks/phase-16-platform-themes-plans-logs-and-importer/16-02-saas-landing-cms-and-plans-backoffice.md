# Task 16-02 — CRUD de Planos e Landing Page SaaS Administrável no Backoffice

- **Fase:** Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer
- **Status:** Concluída
- **Spec:** `specs/006-platform-themes-plans-logs-and-site-importer/spec.md` (FR-02, FR-03)
- **Tasks SpecKit:** T130–T133

## Objetivo
Transferir os planos e o conteúdo da Landing Page do SaaS (`/`), atualmente estáticos em `src/modules/saas/landing-content.ts`, para o banco de dados com gestão completa pelo Super Admin no `/backoffice`.

## Entregáveis
- Serviço `src/modules/plans/service.ts` (`listPlatformPlans`, `listActivePublicPlans`, `createPlatformPlan`, `updatePlatformPlan`, `deletePlatformPlan` bloqueando exclusão de plano em uso com `409 PLAN_IN_USE`) + seed idempotente dos planos iniciais (`starter`, `professional`, `enterprise`).
- APIs `/api/backoffice/plans` (`GET`/`POST`), `/api/backoffice/plans/[id]` (`PATCH`/`DELETE`) e tela `/backoffice/plans` (`BackofficePlansManager`).
- Integração dos planos dinâmicos no provisionamento/edição de tenants (`/backoffice/tenants` e `/backoffice/tenants/[id]`).
- Serviço `src/modules/saas/landing-service.ts` (`landingContentSchema`, `getPublicSaasLandingData`, `updateSaasLandingContent`, `resetSaasLandingContent`), API `/api/backoffice/landing` (`GET`/`PATCH`/`DELETE`) e tela `/backoffice/landing`.
- Atualização de `SaasLandingPage` e `generateMetadata()` da raiz `/` para ler `PlatformSetting` + `PlatformPlan` ativos com fallback seguro para defaults de código.
- Testes Vitest cobrindo CRUD de planos, proteção `PLAN_IN_USE` e fallback/atualização da Landing Page SaaS.

## Critérios de Aceite
- Planos criados, editados ou reordenados no `/backoffice/plans` refletem na seção `#planos` e no formulário `#demonstracao` de `/`, bem como no cadastro de tenants.
- Textos da Landing Page SaaS editados em `/backoffice/landing` passam a ser renderizados no SSR de `/` sem necessidade de deploy.

