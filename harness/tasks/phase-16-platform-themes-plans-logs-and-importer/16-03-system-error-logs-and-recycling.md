# Task 16-03 — Controle de Logs de Erros com Reciclagem Manual e Automática

- **Fase:** Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer
- **Status:** Concluída
- **Spec:** `specs/006-platform-themes-plans-logs-and-site-importer/spec.md` (FR-04)
- **Tasks SpecKit:** T134–T137

## Objetivo
Implementar observabilidade centralizada de erros de aplicação no `/backoffice/logs` com sanitização de dados sensíveis, deduplicação por `fingerprint`, triagem e reciclagem manual e automática.

## Entregáveis
- Serviço `src/modules/error-logs/service.ts` (`recordSystemError`, `listErrorLogs`, `resolveErrorLog`, `reopenErrorLog`, `recycleErrorLogs`) com redação obrigatória de senhas, tokens, cookies e cabeçalhos de autorização.
- Integração de captura não bloqueante no `handleRouteError()` (`src/lib/http/route-errors.ts`) e nos fluxos críticos (`proxy.ts`, SMTP, IA, importer).
- Rotas protegidas por `requirePlatformAdmin`: `GET /api/backoffice/logs`, `PATCH /api/backoffice/logs/[id]`, `POST /api/backoffice/logs/recycle`.
- Endpoint `POST /api/internal/cron/recycle-error-logs` protegido por `CRON_SECRET` (`timingSafeEqual`) aplicando a política configurada em `PlatformSetting` (`errorLogRetentionDays`, `errorLogAutoRecycleEnabled`, `errorLogMaxRows`).
- Interface `/backoffice/logs` (`BackofficeErrorLogsManager`) com indicadores, filtros (nível, origem, status, tenant, busca), modal de detalhes, resolver/reabrir, reciclagem manual e configuração de retenção.
- Testes Vitest cobrindo redação de segredos, deduplicação por `fingerprint`, reciclagem por política e autenticação do cron.

## Critérios de Aceite
- Erros 500/inesperados são persistidos sem derrubar a resposta HTTP e nunca armazenam segredos.
- O Super Admin consegue filtrar, inspecionar, marcar como resolvido e reciclar logs manualmente ou via cron sem erro.

