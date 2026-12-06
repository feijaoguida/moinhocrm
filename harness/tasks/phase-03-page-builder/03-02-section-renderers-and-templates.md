# Tarefa 03-02 — Serviço de Page Builder, Rotas Admin e Renderizadores SSR

- **Fase:** Phase 03 — Page Builder
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar casos de uso tenant-scoped para manipulação de seções e aplicação de templates, Route Handlers protegidos e renderizador Server Component para todos os blocos do catálogo.

## Implementação realizada
1. **Serviço (`src/modules/page-builder/service.ts`):**
   - `listPageSections`, `addPageSection`, `updatePageSection`, `reorderPageSections` (transacional), `duplicatePageSection`, `deletePageSection` (compactação de posições) e `applyPageTemplate`, todos com verificação de pertença ao tenant e trilha de auditoria.
2. **Route Handlers `/api/admin/pages/[id]/...`:**
   - `sections` (`GET`, `POST`), `sections/[sectionId]` (`PATCH`, `DELETE`), `sections/reorder` (`POST`), `sections/[sectionId]/duplicate` (`POST`), `template` (`POST`) e `preview-token` (`POST`), protegidos por RBAC e CSRF.
3. **Renderizador SSR (`src/components/page-builder/section-renderer.tsx`):**
   - `PageSectionsRenderer` renderiza no servidor todos os 14 tipos de seção revalidando o contrato Zod antes de exibir e sanitizando `rich_text`.

## Testes e validações executados
- `src/modules/page-builder/service.test.ts` — passou (integração PostgreSQL: CRUD de seções, reordenação, duplicação, aplicação de template, preview token e isolamento cross-tenant).

