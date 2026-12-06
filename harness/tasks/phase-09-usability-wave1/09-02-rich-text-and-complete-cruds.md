# Tarefa 09-02 — Editor Rich Text + CRUD Completo de Artigos, Categorias, Equipamentos (Galeria/PDFs) e `duplicatePage`

- **Fase:** Phase 09 — Usability & Backend-UI Alignment (Onda 1)
- **SpecKit:** `US-02` · `T006`–`T011`
- **Status:** Pendente
- **Dependências:** `09-01` (`MediaPicker`)
- **Migração Prisma:** Nenhuma (`ProductImage`, `ProductDocument` e `ArticleCategory` já existem no schema)
- **Pacotes NPM:** `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-link`, `@tiptap/extension-underline`

## Objetivo
Eliminar edição de HTML cru em `<textarea>`, liberar edição/exclusão/categoria/capa de artigos, liberar edição de categorias e vínculo de galeria (`ProductImage`) e fichas técnicas PDF (`ProductDocument`) em equipamentos, além de corrigir `duplicatePage` para clonar as seções da página.

## O que já existe (reutilizar)
- `src/lib/security/sanitize.ts`: `sanitizeRichHtml` e `isSafeHref`.
- `src/modules/content/service.ts`: `updateArticle` já suporta `categoryId`, `coverImageId`, `seoTitle`, `seoDescription`, `robotsIndex`, `robotsFollow`.
- `src/app/api/admin/articles/[id]/route.ts`: `PATCH` já implementado.
- `prisma/schema.prisma`: modelos `ArticleCategory`, `ProductImage` e `ProductDocument`.
- `src/app/(public)/equipamentos/[slug]/page.tsx`: já renderiza `product.images` e `product.documents`.

## Arquivos previstos
- `package.json` (dependências Tiptap)
- `src/components/admin/rich-text-editor.tsx` *(novo)*
- `src/modules/content/service.ts`
- `src/app/api/admin/articles/[id]/route.ts`
- `src/app/api/admin/article-categories/route.ts` *(novo)*
- `src/app/api/admin/article-categories/[id]/route.ts` *(novo)*
- `src/modules/products/service.ts`
- `src/app/api/admin/categories/[id]/route.ts`
- `src/modules/pages/service.ts`
- `src/components/admin/articles-manager.tsx`
- `src/components/admin/products-manager.tsx`
- `src/components/admin/campaigns-manager.tsx`
- `src/components/admin/section-visual-form.tsx`
- `src/modules/content/service.test.ts`, `src/modules/products/service.test.ts`, `src/modules/pages/service.test.ts`

## Plano técnico detalhado

### 1. Editor Rich Text (`src/components/admin/rich-text-editor.tsx`)
- Instalar pacotes Tiptap compatíveis com React 19.
- Configurar `useEditor` com `immediatelyRender: false` (obrigatório para evitar hydration mismatch no Next.js 16).
- Toolbar limpa alinhada à allowlist de `sanitizeRichHtml`: `H2`, `H3`, `Negrito`, `Itálico`, `Sublinhado`, `Lista`, `Lista Numerada`, `Citação`, `Link` (validando `isSafeHref` no popover de URL).

### 2. Backend / API
- **Artigos & Categorias (`src/modules/content/service.ts`):**
  - Adicionar `getArticleById(tenantId, articleId)` e `deleteArticle(ctx, articleId, ipAddress)` com `AuditLog` (`articles.delete`).
  - Adicionar CRUD de `ArticleCategory`: `listArticleCategories`, `createArticleCategory`, `updateArticleCategory`, `deleteArticleCategory` (bloquear exclusão com `409` se `_count.articles > 0`).
  - Atualizar `listArticles` para retornar `category` e `coverImageId`.
  - Expor `GET` e `DELETE` em `src/app/api/admin/articles/[id]/route.ts` e criar `/api/admin/article-categories/**` (permissão `articles.manage` + CSRF).
- **Produtos & Categorias (`src/modules/products/service.ts`):**
  - Adicionar `updateCategory(ctx, categoryId, input)` e `PATCH` em `src/app/api/admin/categories/[id]/route.ts`.
  - Incluir `images` (ordenadas por `position`, com `mediaAsset`) e `documents` (ordenados por `position`, com `mediaAsset`) em `listProducts` e `getProductById`.
  - Estender `createProductInputSchema` e `updateProductInputSchema` com `images?: Array<{ mediaAssetId, isPrimary, position }>` e `documents?: Array<{ mediaAssetId, title, position }>`: validar que todo `mediaAssetId` existe no `ctx.tenantId` (e que documentos têm `mimeType === "application/pdf"`), sincronizando dentro de `prisma.$transaction`.
- **Páginas (`src/modules/pages/service.ts`):**
  - Corrigir `duplicatePage` para buscar as `PageSection` da página origem (`orderBy: { position: "asc" }`) e criá-las na nova página dentro da transação.

### 3. UI
- `src/components/admin/articles-manager.tsx`: adicionar botões **Editar** e **Excluir**, seletor de categoria + painel de gestão de `ArticleCategory`, `MediaPicker` para `coverImageId` e `RichTextEditor` no corpo.
- `src/components/admin/products-manager.tsx`: edição inline de categorias, seção **Galeria de Imagens** (`MediaPicker` múltiplo, marcar principal, reordenar `↑`/`↓`, remover), seção **Fichas Técnicas PDF** (`MediaPicker` filtrado para PDF + título) e `RichTextEditor` na Descrição Técnica.
- Substituir `<textarea>` HTML cru por `RichTextEditor` em `campaigns-manager.tsx` (Cases) e `section-visual-form.tsx` (bloco `rich_text`).

## Segurança e Next.js 16.5
- Toda saída HTML do Tiptap continua passando por `sanitizeRichHtml` no servidor antes de gravar no banco.
- Validar ownership por `tenantId` em todo `mediaAssetId` vinculado a produto ou artigo.

## Testes e validação
- Testar `duplicatePage` clonando seções; `deleteArticle` e `deleteArticleCategory` em uso; `updateProduct` com `images`/`documents` e rejeição de ativo cross-tenant ou não-PDF em documento.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Nenhum campo editorial comum exige HTML cru do usuário.
- Artigos podem ser editados (com categoria e capa) e excluídos pela UI.
- Produtos exibem galeria e downloads PDF configurados no painel em `/equipamentos/[slug]`.
- Duplicar uma página copia todos os seus blocos visuais.

