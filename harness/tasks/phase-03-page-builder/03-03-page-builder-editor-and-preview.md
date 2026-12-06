# Tarefa 03-03 — Editor Administrativo do Page Builder e Preview Seguro

- **Fase:** Phase 03 — Page Builder
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Disponibilizar interface administrativa para montar, editar, reordenar e aplicar templates em páginas, além de rota de pré-visualização não indexável protegida por token temporário.

## Implementação realizada
1. **Editor Administrativo (`/admin/pages/[id]`):**
   - Adicionado link `"Editar seções"` em `src/components/admin/pages-manager.tsx`.
   - Criado `src/components/admin/page-builder-editor.tsx` (adição de seções do catálogo, edição de variante/visibilidade/JSON validado, reordenação, duplicação, exclusão, aplicação de template e abertura de pré-visualização).
   - Criada página `src/app/(admin)/admin/pages/[id]/page.tsx` com `<Suspense>` passando `params` internamente conforme exigência de `cacheComponents: true` do Next.js 16.5.
2. **Preview Seguro (`/preview/[pageId]`):**
   - Criada rota `src/app/(public)/preview/[pageId]/page.tsx` com `robots: { index: false, follow: false }`, validação de token HS256 (`verifyPreviewToken`) e escopo por `tenantId` e `pageId`.

## Testes e validações executados
- `pnpm check` (`eslint`, `tsc --noEmit`, `prettier --check .`, `vitest run`) — **passou** (19 arquivos de teste, 40 testes).
- `pnpm build` — **passou** (0 erros, 0 warnings).

