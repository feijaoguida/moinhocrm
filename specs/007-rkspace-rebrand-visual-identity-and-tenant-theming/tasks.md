# Tasks: Phase 17 — RKSpace Rebrand, Visual Identity & Tenant-Aware Theming

**Feature:** `007-rkspace-rebrand-visual-identity-and-tenant-theming`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/007-rkspace-rebrand-visual-identity-and-tenant-theming/spec.md)  
**Plan:** [plan.md](file:///home/feijao/projetos/moinhocms/specs/007-rkspace-rebrand-visual-identity-and-tenant-theming/plan.md)

- [x] T149 [17-01] Create faithful RKSpace brand SVGs (`public/brand/rkspace-mark.svg`, `rkspace-icon.svg`, `rkspace-logo.svg`, `rkspace-logo-dark.svg`), `src/app/icon.svg`, regenerated `src/app/favicon.ico`, `src/components/shared/rkspace-logo.tsx`, and reserve `/brand` in `src/modules/tenants/reserved-slugs.ts`
- [x] T150 [17-01] Load `Sora` font in `src/app/layout.tsx`, add `rkspace-saas` CSS tokens in `src/app/globals.css`, and register `rkspace-saas` + `rkspace-geometric` in `src/modules/themes/registry.ts` and `src/modules/themes/tokens.ts`
- [x] T151 [17-02] Rebrand platform identifiers (`package.json`, `app-info.ts`, `saas/seo.ts`, `seo/metadata.ts`, `platform/service.ts`, `leads-service.ts`, `leads/service.ts`, `smtp.ts`, `jwt.ts`, `preview-token.ts`, `cookies.ts`, layouts, importer labels) while keeping `moinhomaquinas` and `jcbebedouros` intact
- [x] T152 [17-02] Update `prisma/schema.prisma` `PlatformSetting` defaults and create + apply idempotent migration `20261207180000_rebrand_platform_rkspace`
- [x] T153 [17-03] Update `landing-content.ts`, `landing-service.ts`, and `src/components/saas/*` with the RKSpace Midnight/Electric Blue/Indigo/Cyan/Cloud visual system and full landing page copy
- [x] T154 [17-04] Update `BackofficeLayout`, `BackofficeShell`, `/backoffice/login`, all `/backoffice/**` pages/managers, and `AdminTenantRequired` to the RKSpace palette and branding
- [x] T155 [17-05] Wire tenant-aware CSS theme injection into `AdminLayout`, `AdminShell`, `AdminSidebarNav`, `AdminLoginPage`, `LoginForm`, `ForgotPasswordPage`, `ResetPasswordPage`, and finish tokenizing `PublicSiteShell` + `src/app/(public)/page.tsx`
- [x] T156 [17-06] Update Vitest tests, Playwright E2E specs, `.env.example`, `README.md`, `docs/ambientes-e-deploy-vercel.md`, `docs/PROGRESS.md`, `docs/MEMORY.md`, and pass `pnpm check`, `pnpm build`, and `pnpm test:e2e`
