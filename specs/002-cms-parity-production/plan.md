# Implementation Plan: Phases 11 & 12

1. **Phase 11 (Onda 3 — Front↔Back Parity):**
   - `11-01`: `shellPropsFromContext` helper, `socialLinks` footer rendering, `getActivePromotions` + `/equipamentos` strip, `/projetos/[slug]` detail route + `sitemap.xml`.
   - `11-02`: `scheduledFor` pre-fill in `articles-manager.tsx`, `AiAssistButton` in `products-manager.tsx` and `articles-manager.tsx`, `createRedirectOnSlugChange` checkbox in Pages/PageBuilder/Products/Articles.
   - `11-03`: `ProductCategory` full fields UI, `MenuItem.parentId` 2-level menus in Admin + Public, `MediaAsset.visibility` toggle/selector.
   - `11-04`: Cursor pagination (`cursor`, `limit`, `nextCursor`, `total`) across 6 admin modules + "Carregar mais" UI.
2. **Phase 12 (Onda 4 — Production Readiness):**
   - `12-01`: Prisma migration `add_password_reset_tokens`, auth self-service APIs & pages, Vitest integration tests.
   - `12-02`: `/api/admin/domains/**`, `/admin/domains`, `/api/auth/switch-tenant`, `/api/admin/tenants`, `/admin/tenants`, Vitest integration tests.
   - `12-03`: `@aws-sdk/client-s3` adapter + `sharp` EXIF strip/resize on upload + `docs/operacao-producao.md` + unit tests.
   - `12-04`: `@playwright/test` setup + 5 E2E specs + full verification (`pnpm check`, `pnpm build`, `pnpm test:e2e`).
