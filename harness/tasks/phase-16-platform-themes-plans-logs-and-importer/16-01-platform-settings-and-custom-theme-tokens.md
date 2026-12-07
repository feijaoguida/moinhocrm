# Task 16-01 — Schema, Temas Dinâmicos por Site e Tema Global da Plataforma

- **Fase:** Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer
- **Status:** Concluída
- **Spec:** `specs/006-platform-themes-plans-logs-and-site-importer/spec.md` (FR-01)
- **Tasks SpecKit:** T126–T129

## Objetivo
Permitir que cada tenant possua seu próprio tema visual (`themeKey` + `themeTokens` + favicon) sem necessidade de deploy, e introduzir a configuração global de tema da plataforma (`PlatformSetting`) aplicada tanto ao `/backoffice/**` quanto à Landing Page SaaS (`/`).

## Entregáveis
- Migration Prisma `add_platform_settings_plans_error_logs` (`PlatformSetting`, `PlatformPlan`, `enum ErrorLogLevel`, `SystemErrorLog`, `SiteSetting.themeTokens`, `SiteSetting.faviconMediaId`).
- Módulo `src/modules/themes/tokens.ts` (`themeTokensSchema`, `FONT_PRESETS`, `RADIUS_PRESETS`, `buildThemeCssVars()`) com validação estrita de cores hex `#RRGGBB` e presets por allowlist.
- Serviço `src/modules/platform/service.ts` (`getPlatformSettings`, `updatePlatformSettings`), API `/api/backoffice/settings` (`GET`/`PATCH`) e tela `/backoffice/settings` (`PlatformSettingsManager`).
- Aplicação dinâmica das variáveis CSS de tema em `BackofficeShell`, `SaasLandingPage`, `PublicSiteShell` e `PageSectionsRenderer`, além de editor de tokens de tema no `/backoffice/tenants/[id]` e `/<slug>/admin/settings`.
- Testes Vitest validando rejeição de CSS injection e isolamento entre tema da plataforma e tema dos tenants.

## Critérios de Aceite
- Alterar o tema em `/backoffice/settings` atualiza imediatamente o visual do `/backoffice/**` e da raiz `/`.
- Alterar `themeTokens` de um tenant não afeta outros tenants nem a plataforma.
- Valores inválidos (ex.: `red; background: url(...)`) são rejeitados pelo schema Zod.

