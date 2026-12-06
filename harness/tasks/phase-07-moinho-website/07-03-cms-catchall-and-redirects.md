# Tarefa 07-03 — Páginas Institucionais Catch-All, Redirects e Seed Neutro

- **Fase:** Phase 07 — Moinho Website
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar a rota pública dinâmica `/[slug]` com suporte a redirecionamentos 301/308 e renderização de páginas do Page Builder, e atualizar o seed idempotente com conteúdo inicial neutro e claramente pendente.

## Implementação realizada
1. **Rota Dinâmica (`src/app/(public)/[slug]/page.tsx`):**
   - Verifica `resolveActiveRedirect` antes de buscar `getPublishedPageBySlug`, executa `permanentRedirect` quando ativo e renderiza `PageSectionsRenderer` + `WebPage` e `BreadcrumbList` JSON-LD.
2. **Seed Neutro (`prisma/seed.ts`):**
   - Garante menu `header` completo e páginas publicadas `home` e `empresa` com textos neutros indicando pendência de dados oficiais (sem inventar especificações, clientes ou números).

## Testes e validações executados
- `src/modules/public/public-site.test.ts` — passou (integração PostgreSQL: resolução de `localhost` -> `moinho`, páginas `home` e `empresa` publicadas e seções visíveis).
- `pnpm db:seed && pnpm db:seed` — passou de forma idempotente.
- `pnpm check` (27 arquivos, 51 testes) e `pnpm build` — aprovados sem warnings.

