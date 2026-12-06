# Tarefa 10-04 — Redirect 301 Automático, Prevenção de Ciclos e Checagem de Dependências

- **Fase:** Phase 10 — Editorial Governance & Productivity (Onda 2)
- **SpecKit:** `US-10` · `T041`–`T043`
- **Status:** Pendente
- **Dependências:** `09-01`, `09-02`, `09-03`
- **Migração Prisma:** Nenhuma
- **Pacotes NPM:** Nenhum

## Objetivo
Prevenir links quebrados no site público quando slugs publicados forem alterados, impedir ciclos indiretos de redirecionamento e avisar o usuário antes de excluir mídias ou páginas que estejam referenciadas em menus, produtos, artigos ou blocos.

## O que já existe (reutilizar)
- `src/modules/seo/service.ts`: `createRedirect`, `resolveActiveRedirect` (já rejeita auto-loop `fromPath === toPath`).
- `src/app/(public)/[slug]/page.tsx`: já aplica `resolveActiveRedirect`.
- `src/modules/media/service.ts` e `src/modules/pages/service.ts`.

## Arquivos previstos
- `src/modules/seo/service.ts`
- `src/modules/pages/service.ts`
- `src/modules/products/service.ts`
- `src/modules/content/service.ts`
- `src/app/(public)/equipamentos/[slug]/page.tsx`
- `src/app/(public)/conteudos/[slug]/page.tsx`
- `src/modules/media/service.ts`
- `src/app/api/admin/media/[id]/usage/route.ts` *(novo)*
- `src/app/api/admin/pages/[id]/usage/route.ts` *(novo)*
- `src/components/admin/media-manager.tsx`
- `src/components/admin/pages-manager.tsx`
- `src/components/admin/products-manager.tsx`
- `src/components/admin/articles-manager.tsx`
- `src/modules/seo/sitemap-and-redirects.test.ts`

## Plano técnico detalhado

### 1. Backend / Redirects
- Em `createRedirect` (`src/modules/seo/service.ts`): após validar `fromPath` e `toPath`, se `toPath` for caminho interno (`/...`), percorrer os `Redirect` ativos do tenant até profundidade máxima 10; se a cadeia retornar a `fromPath`, rejeitar com `AppDomainError("REDIRECT_LOOP", "Redirecionamento gera ciclo indireto.", 400)`.
- Em `updatePage`, `updateProduct` e `updateArticle`: aceitar `createRedirectOnSlugChange?: boolean`. Quando a entidade estiver `PUBLISHED`, o slug mudar e `createRedirectOnSlugChange === true`, criar/atualizar `Redirect` `301` da URL antiga para a nova dentro da mesma transação (respeitando prefixos `/equipamentos/` e `/conteudos/`).
- Em `src/app/(public)/equipamentos/[slug]/page.tsx` e `src/app/(public)/conteudos/[slug]/page.tsx`: se o registro não for encontrado, consultar `resolveActiveRedirect(ctx.tenant.tenantId, currentPath)` e redirecionar com `permanentRedirect(rule.toPath)` antes de `notFound()`.

### 2. Backend / Checagem de Dependências
- Criar `getMediaAssetUsage(tenantId, assetId)` (`GET /api/admin/media/[id]/usage`, `media.read`) retornando `{ inUse, references: [{ kind, id, label }] }` consultando `ProductImage`, `ProductDocument`, `Article.coverImageId`, `Banner` (`desktopImageId`/`mobileImageId`), `ProjectCase.coverImageId`, `SiteSetting.logoMediaId` e ocorrências de `/api/media/${assetId}` em `PageSection.data`.
- Criar `getPageUsage(tenantId, pageId)` (`GET /api/admin/pages/[id]/usage`, `pages.read`) consultando `MenuItem` cujo `href` aponte para o path da página.

### 3. UI
- Nos formulários de edição de Página, Equipamento e Artigo: se o item estiver `PUBLISHED` e o usuário alterar o campo `slug`, exibir confirmação explícita perguntando se deseja criar redirect 301 automático da URL antiga.
- Em `media-manager.tsx` e `pages-manager.tsx`: ao clicar em **Excluir**, consultar o endpoint `/usage` e exibir os itens dependentes encontrados antes de confirmar a operação.

## Testes e validação
- Adicionar testes em `src/modules/seo/sitemap-and-redirects.test.ts` cobrindo ciclo indireto (`A -> B -> C -> A`), criação automática de `301` ao mudar slug publicado e checagem de dependências de mídia/página.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Ciclos indiretos em redirects são bloqueados no servidor.
- Alterar slug de conteúdo publicado cria redirect `301` mediante confirmação e rotas de produto/artigo obedecem redirects.
- Excluir mídia ou página em uso informa previamente todas as dependências detectadas.

