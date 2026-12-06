# Tarefa 03-01 — Schema de Seções e Catálogo Tipado

- **Fase:** Phase 03 — Page Builder
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Persistir seções tipadas de página no PostgreSQL e definir o catálogo controlado de seções no código com validação Zod, templates permitidos e tokens de pré-visualização.

## Implementação realizada
1. **Schema e Migration (`add_page_builder`):**
   - Adicionado modelo `PageSection` (`tenantId`, `pageId`, `type`, `schemaVersion`, `position`, `variant`, `isVisible`, `data`) com `onDelete: Cascade` e índices `@@index([pageId, position])` e `@@index([tenantId, pageId])`.
2. **Catálogo Tipado (`src/modules/page-builder/catalog.ts`, `metadata.ts`):**
   - Registrados os 14 tipos de seção da especificação (`hero`, `rich_text`, `image_text`, `features_grid`, `products_grid`, `categories_grid`, `process_steps`, `gallery`, `video`, `metrics`, `cta`, `faq`, `client_logos`, `project_cases`).
   - Validação de links (`isSafeHref`), URLs HTTPS em `video`, sanitização HTML em `rich_text` (`sanitizeRichHtml`) e variantes permitidas por bloco.
   - Metadados client-safe separados em `src/modules/page-builder/metadata.ts` e erros puros em `src/lib/http/errors.ts`.
3. **Templates e Preview Token:**
   - Templates controlados em `src/modules/page-builder/templates.ts` (`default`, `industrial-landing`, `institutional`, `catalog-showcase`).
   - Tokens JWT HS256 de 10 minutos (`aud: "moinhocms-preview"`) em `src/modules/page-builder/preview-token.ts`.

## Testes e validações executados
- `src/modules/page-builder/catalog.test.ts` — passou (3 testes: todas as 14 seções, rejeição de tipo/variante inválidos, bloqueio de `javascript:` e sanitização XSS).

