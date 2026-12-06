# Tasks: Phases 11 & 12 (Front↔Back Parity & Production Readiness)

## Phase 11 — Onda 3: Front↔Back Parity

- [x] T053 [11-01] Create `shellPropsFromContext` helper and render `socialLinks` in `PublicSiteShell` footer across all public routes
- [x] T054 [11-01] Expose `getActivePromotions` and render active promotions strip in `/equipamentos`
- [x] T055 [11-01] Create `/projetos/[slug]` detail page with SEO, JSON-LD, `resolveActiveRedirect`, and include in `sitemap.xml`
- [x] T056 [11-02] Pre-fill `scheduledFor` in `articles-manager.tsx` edit drawer and display scheduled date badge
- [x] T057 [11-02] Integrate `AiAssistButton` directly into `products-manager.tsx` (`product_description`) and `articles-manager.tsx` (`article_draft`)
- [x] T058 [11-02] Add `createRedirectOnSlugChange` checkbox in `pages-manager.tsx`, `page-builder-editor.tsx`, `products-manager.tsx`, and `articles-manager.tsx`
- [x] T059 [11-03] Expose `parentId`, `position`, `description`, `seoTitle`, `seoDescription` for `ProductCategory` in Admin and order `/equipamentos` categories by `position`
- [x] T060 [11-03] Support 2-level `MenuItem.parentId` in `menus/service.ts`, `menus-manager.tsx`, `PublicSiteShell`, and `MobileNav`
- [x] T061 [11-03] Expose `MediaAsset.visibility` (`PUBLIC`/`PRIVATE`) on upload and edit in `media-manager.tsx` and filter `PUBLIC` in `media-picker.tsx`
- [x] T062 [11-04] Implement cursor pagination (`cursor`, `limit`, `nextCursor`, `total`) on Pages, Products, Articles, Media, Leads, and Audit APIs + "Carregar mais" buttons in Admin UI

## Phase 12 — Onda 4: Production Readiness

- [x] T063 [12-01] Add `PasswordResetToken` Prisma model + migration and implement `changePassword`, `requestPasswordReset`, `resetPasswordWithToken` + integration tests
- [x] T064 [12-01] Create `/api/auth/change-password`, `/api/auth/forgot-password`, `/api/auth/reset-password` and UI pages `/admin/account`, `/admin/forgot-password`, `/admin/reset-password`
- [x] T065 [12-02] Implement Domains CRUD service + `/api/admin/domains/**` + `/admin/domains` page + RBAC sidebar link + tests
- [x] T066 [12-02] Implement `POST /api/auth/switch-tenant` + header tenant switcher + `/api/admin/tenants` + `/admin/tenants` (platform admin) + tests
- [x] T067 [12-03] Implement S3/R2 storage adapter (`src/lib/storage/s3.ts`) + env validation + unit tests
- [x] T068 [12-03] Integrate `sharp` image optimization & EXIF stripping on upload + document production cron setup in `docs/operacao-producao.md`
- [x] T069 [12-04] Configure Playwright (`playwright.config.ts`, `pnpm test:e2e`) and implement 5 critical E2E specs
- [x] T070 [12-04] Run full `pnpm check`, `pnpm build`, and `pnpm test:e2e` and update Harness/SpecKit/PROGRESS docs
