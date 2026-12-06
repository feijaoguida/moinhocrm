# Tarefa 05-02 — JSON-LD, Sitemap Dinâmico e Robots.txt por Tenant

- **Fase:** Phase 05 — SEO & Discovery
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Gerar JSON-LD factual server-side, `sitemap.xml` dinâmico apenas com URLs publicadas e indexáveis do tenant e `robots.txt` dinâmico com controle independente para buscadores, `OAI-SearchBot` e `GPTBot`.

## Implementação realizada
1. **JSON-LD (`src/modules/seo/json-ld.ts`):**
   - Construtores `buildOrganizationJsonLd`, `buildWebSiteJsonLd`, `buildWebPageJsonLd`, `buildBreadcrumbJsonLd`, `buildProductJsonLd` (sem inventar `Offer`/preço/avaliação) e `buildArticleJsonLd`, além de `serializeJsonLd` escapando `<`.
2. **Robots.txt (`src/modules/seo/robots.ts` e `src/app/robots.txt/route.ts`):**
   - Sempre bloqueia `/admin`, `/api` e `/preview`; aplica regras independentes para `User-agent: *`, `OAI-SearchBot` e `GPTBot` conforme `SiteSetting` do tenant resolvido pelo host.
3. **Sitemap XML (`src/modules/seo/sitemap.ts` e `src/app/sitemap.xml/route.ts`):**
   - Inclui apenas páginas, equipamentos (`/equipamentos/[slug]`) e artigos (`/conteudos/[slug]`) com `status: PUBLISHED`, `publishedAt <= now` e `robotsIndex: true` do tenant ativo.

