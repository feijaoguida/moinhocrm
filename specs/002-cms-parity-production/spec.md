# Feature Specification: CMS Front↔Back Parity & Production Readiness (Phases 11 & 12)

**Feature Branch**: `002-cms-parity-production`
**Created**: 2026-12-05
**Status**: Approved for Execution
**Reference**: `docs/plano-acao-ondas-3-4.md` & `docs/relatorio-pos-ondas-1-2.md`

## Functional Requirements

- **FR-01 (Public Social Links, Promotions & Case Details):** `PublicSiteShell` renders valid `SiteSetting.socialLinks` in the footer across all public routes; active `Promotion` items render in `/equipamentos`; published `ProjectCase` items have dedicated `/projetos/[slug]` detail routes indexed in `sitemap.xml` with `resolveActiveRedirect`.
- **FR-02 (Editorial Parity Front→Back):** `ArticlesManager` pre-fills `scheduledFor` when editing a scheduled article; `AiAssistButton` is integrated directly into Product (`product_description`) and Article (`article_draft`) editors; published entity slug edits expose an explicit `createRedirectOnSlugChange` checkbox (default `true`).
- **FR-03 (Full Schema Exposure):** `ProductCategory` UI exposes `parentId`, `position`, `description`, `seoTitle`, `seoDescription`; `MenuItem.parentId` enables 2-level dropdowns in Admin and Public Header/MobileNav; `MediaAsset.visibility` (`PUBLIC` / `PRIVATE`) is selectable on upload and editable in Media Manager.
- **FR-04 (Real Admin Pagination):** Cursor-based pagination (`cursor`, `limit`, `nextCursor`, `total`) on Pages, Products, Articles, Media, Leads, and Audit APIs + "Carregar mais" UI controls.
- **FR-05 (Auth Self-Service):** Logged-in password change (`/admin/account` + `POST /api/auth/change-password`) and forgot/reset password flow (`/admin/forgot-password`, `/admin/reset-password`, `PasswordResetToken` SHA-256 hash, SMTP delivery, session revocation).
- **FR-06 (Domains & Multi-Tenant UI):** `/admin/domains` (`domains.manage`) with primary-domain lockout protection; `POST /api/auth/switch-tenant` + header switcher for multi-tenant users; `/admin/tenants` for `isPlatformAdmin` (`tenants.manage`).
- **FR-07 (Production Storage, Sharp & Cron Ops):** S3/R2 `StorageAdapter` (`MEDIA_STORAGE_DRIVER=s3`), image EXIF stripping & max-dimension resize via `sharp` on upload, and `docs/operacao-producao.md` with external cron examples.
- **FR-08 (Playwright E2E Suite):** 5 critical browser E2E specs (`auth-rbac`, `page-builder-publish`, `catalog-and-media`, `leads-and-lgpd`, `seo-redirects`) runnable via `pnpm test:e2e`.
