# Tarefa 02-01 — Schema CMS Core, Páginas e Revisões

- **Fase:** Phase 02 — CMS Core
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Estender o schema Prisma com os modelos centrais do CMS, implementar normalização de slugs, sanitização server-side por allowlist, serviço tenant-scoped de páginas com histórico de revisões e Route Handlers protegidos por RBAC e CSRF.

## Implementação realizada
1. **Schema e Migration (`add_cms_core`):**
   - Enums `ContentStatus` (`DRAFT`, `SCHEDULED`, `PUBLISHED`, `ARCHIVED`) e `MediaVisibility` (`PUBLIC`, `PRIVATE`).
   - Modelos `Page`, `PageRevision`, `MediaAsset`, `Menu`, `MenuItem`, `ArticleCategory`, `Article` e `SiteSetting`, todos com `tenantId`, índices compostos e `onDelete` explícito.
2. **Validação e Sanitização:**
   - `src/lib/validation/slug.ts`: `normalizeSlug` (remove diacríticos em português) e `isReservedPageSlug`.
   - `src/lib/security/sanitize.ts`: `sanitizeRichHtml` (allowlist de tags e atributos seguros) e `isSafeHref` (bloqueio de `javascript:`, `data:` e protocol-relative `//`).
   - `src/lib/http/route-errors.ts`: `AppDomainError` e `handleRouteError`.
3. **Páginas e Revisões (`src/modules/pages/service.ts`):**
   - `listPages`, `getPageById`, `createPage` (cria revisão v1), `updatePage` (incrementa revisão atomicamente), `setPageStatus` (publicação, rascunho, agendamento futuro e arquivamento), `duplicatePage`, `deletePage` e `getPublishedPageBySlug` (público: apenas `PUBLISHED` com `publishedAt <= now`).
4. **Rotas `/api/admin/pages/**`:**
   - `GET/POST /api/admin/pages`, `GET/PATCH/DELETE /api/admin/pages/[id]`, `POST /api/admin/pages/[id]/status`, `POST /api/admin/pages/[id]/duplicate`.

## Testes e validações executados
- `src/lib/validation/slug.test.ts` — passou.
- `src/lib/security/sanitize.test.ts` — passou.
- `src/modules/pages/service.test.ts` — passou (integração PostgreSQL: revisões, visibilidade publicada e isolamento entre tenants).

