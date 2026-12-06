# Tarefa 09-03 — Painel Reutilizável de Metadados & SEO por Entidade e Preview SERP/Social

- **Fase:** Phase 09 — Usability & Backend-UI Alignment (Onda 1)
- **SpecKit:** `US-03` · `T012`–`T015`
- **Status:** Pendente
- **Dependências:** `09-01` (`MediaPicker`), `09-02` (drawers de edição completos)
- **Migração Prisma:** Nenhuma
- **Pacotes NPM:** Nenhum

## Objetivo
Expor na interface administrativa os metadados e diretivas de SEO que já existem no schema (`seoTitle`, `seoDescription`, `canonicalUrl`, `robotsIndex`, `robotsFollow`, `ogImageUrl`) para Páginas, Equipamentos e Artigos, acompanhados de contadores e preview aproximado de busca/compartilhamento.

## O que já existe (reutilizar)
- `Page`: `seoTitle`, `seoDescription`, `canonicalUrl`, `robotsIndex`, `robotsFollow`, `ogImageUrl` + `PATCH/DELETE /api/admin/pages/[id]`.
- `Product` e `Article`: `seoTitle`, `seoDescription`, `robotsIndex`, `robotsFollow`.
- `src/modules/seo/metadata.ts`: `buildPageMetadata` (gera Open Graph, Twitter Card, canonical e robots).

## Arquivos previstos
- `src/modules/pages/service.ts`
- `src/app/(public)/page.tsx`
- `src/app/(public)/[slug]/page.tsx`
- `src/components/admin/seo-fields-panel.tsx` *(novo)*
- `src/components/admin/pages-manager.tsx`
- `src/components/admin/page-builder-editor.tsx`
- `src/components/admin/products-manager.tsx`
- `src/components/admin/articles-manager.tsx`
- `src/modules/seo/seo.test.ts`

## Plano técnico detalhado

### 1. Backend / Metadados Públicos
- Incluir `ogImageUrl` validado (caminho `/api/media/...`, `/...` ou URL HTTPS via `isSafeHref`) em `createPageInputSchema` / `updatePageInputSchema` (`src/modules/pages/service.ts`).
- Repassar `page.ogImageUrl` para `buildPageMetadata` em `src/app/(public)/page.tsx` e `src/app/(public)/[slug]/page.tsx` (e para produtos/artigos usar a imagem principal/capa quando disponível).

### 2. UI (`SeoFieldsPanel` + Integrações)
- Criar `src/components/admin/seo-fields-panel.tsx`:
  - Campos: `seoTitle` (com contador recomendado até 60 caracteres), `seoDescription` (até 155 caracteres), `canonicalUrl` (quando aplicável), `ogImageUrl` (com seleção via `MediaPicker`, quando aplicável), checkboxes `robotsIndex` e `robotsFollow`.
  - Alertas objetivos (sem pontuação gamificada): avisa quando `seoTitle` ou `seoDescription` estão ausentes ou excedem o recomendado, ou quando `robotsIndex = false`.
  - **Preview SERP + Social aproximado:** caixa simulando resultado no Google e card de compartilhamento (WhatsApp/LinkedIn), com aviso explícito de que a exibição final depende da plataforma e do cache externo.
- Em `src/components/admin/pages-manager.tsx`: adicionar botão **"Configurações & SEO"** (editando `title`, `slug`, `summary` e `SeoFieldsPanel` via `PATCH /api/admin/pages/[id]`) e botão **"Arquivar/Excluir"** (`DELETE /api/admin/pages/[id]`).
- Em `src/components/admin/page-builder-editor.tsx`: botão de atalho no topo para abrir as configurações/SEO da página sem voltar à listagem.
- Integrar `SeoFieldsPanel` nos drawers de `src/components/admin/products-manager.tsx` e `src/components/admin/articles-manager.tsx`.

## Segurança e Next.js 16.5
- Validar `canonicalUrl` e `ogImageUrl` com `isSafeHref` no servidor.
- Manter fallback seguro quando `seoTitle`/`seoDescription` estiverem vazios.

## Testes e validação
- Testar `ogImageUrl` em `updatePage` e confirmar que páginas com `robotsIndex = false` são omitidas de `buildTenantSitemapEntries` (`src/modules/seo/sitemap-and-redirects.test.ts`).
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- É possível configurar título, slug, resumo, SEO, OG image e `robotsIndex`/`robotsFollow` em páginas, equipamentos e artigos pela UI.
- O HTML público renderiza os metadados configurados e o `sitemap.xml` respeita `robotsIndex`.

