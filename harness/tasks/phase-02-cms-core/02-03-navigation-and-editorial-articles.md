# Tarefa 02-03 — Menus, Artigos Editoriais, Configurações Base e UI Admin

- **Fase:** Phase 02 — CMS Core
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar módulos de menus de navegação e artigos editoriais com sanitização, atualizar o seed idempotente com configurações base e disponibilizar as telas administrativas operacionais do CMS Core.

## Implementação realizada
1. **Menus (`src/modules/menus/service.ts` e `/api/admin/menus`):**
   - `listMenus`, `getMenuByKey`, `upsertMenuWithItems` validando `isSafeHref` em cada item e persistindo ordem atomicamente.
2. **Artigos (`src/modules/content/service.ts`, `/api/admin/articles`, `/api/admin/articles/[id]`):**
   - `listArticles`, `createArticle`, `updateArticle` (sanitização com `sanitizeRichHtml`), `getPublishedArticles` e `getPublishedArticleBySlug` (somente `PUBLISHED` no tenant).
3. **Seed idempotente (`prisma/seed.ts`):**
   - Cria `SiteSetting` inicial da Moinho Máquinas (`allowSearchIndexing: true`, `allowOaiSearchBot: true`, `allowGptBot: false`) e menu `header` padrão quando ausente.
4. **Painel Admin (`/admin`, `/admin/pages`, `/admin/media`, `/admin/articles`, `/admin/menus`):**
   - `AdminShell` com navegação e `LogoutButton`; páginas Server Component com `<Suspense>` e managers Client Component integrados às rotas `/api/admin/*`.

## Testes e validações executados
- `src/modules/content/service.test.ts` — passou (sanitização XSS e isolamento de artigos publicados por tenant).
- `pnpm db:seed`, `pnpm check` (17 arquivos, 36 testes) e `pnpm build` — todos aprovados.

