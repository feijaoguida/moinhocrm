# Tarefa 05-03 — Painel Administrativo de SEO, Crawlers e Redirects

- **Fase:** Phase 05 — SEO & Discovery
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Disponibilizar rotas e tela administrativa para gerenciar marca, Search Console/GA4/GTM, visibilidade independente de `OAI-SearchBot` e `GPTBot` e redirecionamentos 301/308.

## Implementação realizada
1. **Route Handlers (`/api/admin/seo/**`):**
   - `GET/PATCH /api/admin/seo/settings`, `GET/POST /api/admin/seo/redirects`, `DELETE /api/admin/seo/redirects/[id]` protegidos por `seo.manage` e CSRF.
2. **UI Admin (`/admin/seo`):**
   - Adicionado link `SEO` no `AdminShell`, criado `SeoManager` e página `/admin/seo` com `<Suspense>`.

## Testes e validações executados
- `src/modules/seo/seo.test.ts` — passou (3 testes: `robots.txt` com `OAI-SearchBot`/`GPTBot` independentes, JSON-LD sem ofertas inventadas e escape XSS, Metadata API).
- `src/modules/seo/sitemap-and-redirects.test.ts` — passou (integração PostgreSQL: sitemap sem drafts/noindex/outro tenant e redirects sem loops/vazamento).
- `pnpm check` (24 arquivos de teste, 47 testes) e `pnpm build` — aprovados sem warnings.

