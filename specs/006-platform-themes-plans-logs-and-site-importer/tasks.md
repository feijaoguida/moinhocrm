# Tasks: Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer

**Feature:** `006-platform-themes-plans-logs-and-site-importer`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/spec.md)  
**Plan:** [plan.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/plan.md)  
**Data Model:** [data-model.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/data-model.md)

## Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer

### 16-01 — Schema, Temas Dinâmicos por Site e Tema Global da Plataforma

- [ ] T126 [16-01] Create Prisma migration `add_platform_settings_plans_error_logs` adding `PlatformSetting`, `PlatformPlan`, `enum ErrorLogLevel`, `SystemErrorLog`, and `SiteSetting.themeTokens` + `SiteSetting.faviconMediaId`
- [ ] T127 [16-01] Implement `src/modules/themes/tokens.ts` (`themeTokensSchema`, `FONT_PRESETS`, `RADIUS_PRESETS`, `buildThemeCssVars()`) and integrate `themeTokens` into `PublicSiteShell`, `PageSectionsRenderer`, `SiteContext`, `/admin/settings`, and `/backoffice/tenants/[id]`
- [ ] T128 [16-01] Implement `src/modules/platform/service.ts` (`getPlatformSettings`, `updatePlatformSettings`), API `/api/backoffice/settings` (`GET`/`PATCH`), and UI `/backoffice/settings` (`PlatformSettingsManager`) applying the global theme to `BackofficeShell` and `SaasLandingPage`
- [ ] T129 [16-01] Add Vitest tests validating strict hex color/preset enforcement (XSS/CSS injection rejection) and tenant/platform theme isolation

### 16-02 — CRUD de Planos e Landing Page SaaS Administrável no Backoffice

- [ ] T130 [16-02] Implement `src/modules/plans/service.ts` (`listPlatformPlans`, `listActivePublicPlans`, `createPlatformPlan`, `updatePlatformPlan`, `deletePlatformPlan` with `409 PLAN_IN_USE` guard) and seed the 3 initial plans idempotently
- [ ] T131 [16-02] Create `/api/backoffice/plans` (`GET`/`POST`), `/api/backoffice/plans/[id]` (`PATCH`/`DELETE`), and `/backoffice/plans` UI (`BackofficePlansManager`), plus wire dynamic plan selectors in `/backoffice/tenants` and `/backoffice/tenants/[id]`
- [ ] T132 [16-02] Implement `src/modules/saas/landing-service.ts` (`landingContentSchema`, `getPublicSaasLandingData`, `updateSaasLandingContent`, `resetSaasLandingContent`), API `/api/backoffice/landing` (`GET`/`PATCH`/`DELETE`), and `/backoffice/landing` visual editor
- [ ] T133 [16-02] Update `SaasLandingPage` (`/`) and `/sitemap.xml` / `generateMetadata` of root `/` to consume `PlatformSetting` (theme + content) and active `PlatformPlan` rows dynamically, with Vitest coverage

### 16-03 — Controle de Logs de Erros com Reciclagem Manual e Automática

- [ ] T134 [16-03] Implement `src/modules/error-logs/service.ts` (`recordSystemError` with secret redaction and fingerprint deduplication, `listErrorLogs`, `resolveErrorLog`, `reopenErrorLog`, `recycleErrorLogs`)
- [ ] T135 [16-03] Wire `handleRouteError()` (`src/lib/http/route-errors.ts`) and critical server error handlers (`proxy.ts`, SMTP, AI, importer) to emit sanitized `SystemErrorLog` entries without breaking responses
- [ ] T136 [16-03] Create `/api/backoffice/logs` (`GET`), `/api/backoffice/logs/[id]` (`PATCH`), `/api/backoffice/logs/recycle` (`POST`), `/api/internal/cron/recycle-error-logs` (`POST` protected by `CRON_SECRET`), and `/backoffice/logs` UI (`BackofficeErrorLogsManager`)
- [ ] T137 [16-03] Add Vitest tests for secret redaction, fingerprint deduplication, manual/policy recycling, and cron secret verification

### 16-04 — Importador de Sites: Engine Estruturada (Cenário 1: `site.json` + `assets/`)

- [ ] T138 [16-04] Register justified pure-JS `.zip` dependency (`fflate`) and implement `src/modules/importer/zip-security.ts` (anti zip-slip, zip-bomb limits, allowlist of extensions, and binary validation)
- [ ] T139 [16-04] Implement `sitePackageManifestSchema` and `src/modules/importer/structured-importer.ts` supporting Dry-Run preview (`previewStructuredSiteImport`) and transactional/idempotent execution (`executeStructuredSiteImport`) uploading `assets/` to `MediaAsset` and rewriting `assets/...` references to `/api/media/<id>`
- [ ] T140 [16-04] Create `/api/backoffice/importer/preview` and `/api/backoffice/importer/execute` protected by `requirePlatformAdmin()`, with `AuditLog` tracking
- [ ] T141 [16-04] Add Vitest tests covering zip-slip rejection, invalid magic bytes rejection, dry-run non-persistence, media path rewriting, and end-to-end structured package import

### 16-05 — Importador de Sites: Conversor Assistido HTML (Cenário 2) & Guia na UI

- [ ] T142 [16-05] Implement `src/modules/importer/html-converter.ts` (safe static extraction of HTML, `tailwind-config.js`, `styles.css`, and catalog structures into a draft `site.json` + compatibility report, with optional AI refinement when configured, never executing JS/HTML)
- [ ] T143 [16-05] Create `/api/backoffice/importer/convert-html` protected by `requirePlatformAdmin()` returning draft manifest + warnings for mandatory human review
- [ ] T144 [16-05] Build `/backoffice/importer` UI (`BackofficeSiteImporter`) covering Scenario 1 (direct ZIP), Scenario 2 (HTML ZIP → review JSON/report → Dry-Run → Execute), and the embedded **"Guia do ZIP & Prompt para IA"** tab with `site-template.json` download and copy-prompt button
- [ ] T145 [16-05] Add Vitest tests for Scenario 2 HTML-to-manifest conversion using static fixture bundles

### 16-06 — Documentação Operacional, E2E Playwright e Release Gate

- [ ] T146 [16-06] Create `e2e/platform-themes-plans-logs-importer.spec.ts` testing `/backoffice/settings` theme update, `/backoffice/plans` CRUD, `/backoffice/landing` edit reflected on `/`, `/backoffice/logs` resolve/recycle, and `/backoffice/importer` Scenario 1 dry-run + execute
- [ ] T147 [16-06] Update `docs/ambientes-e-deploy-vercel.md`, `docs/operacao-producao.md` (cron `/api/internal/cron/recycle-error-logs`), `docs/MEMORY.md`, and `docs/PROGRESS.md`
- [ ] T148 [16-06] Run full verification gate (`pnpm format`, `pnpm check`, `pnpm build`, `pnpm test:e2e`) and finalize Harness Phase 16

