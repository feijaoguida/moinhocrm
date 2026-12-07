# Implementation Plan: Phase 17 — RKSpace Rebrand, Visual Identity & Tenant-Aware Theming

**Feature:** `007-rkspace-rebrand-visual-identity-and-tenant-theming`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/007-rkspace-rebrand-visual-identity-and-tenant-theming/spec.md)  
**Tasks:** [tasks.md](file:///home/feijao/projetos/moinhocms/specs/007-rkspace-rebrand-visual-identity-and-tenant-theming/tasks.md)

---

## Constitution Check (Princípios I–VII)

- **I. Multi-tenancy Estrito:** Preservado integralmente. `AdminThemeStyleInjector` e `AdminShell` resolvem o tema exclusivamente via `getPublicTenantContext()` / `auth.tenantId` no servidor; nenhum parâmetro do cliente seleciona tenant ou CSS arbitrário.
- **II. Segurança por Padrão:** `themeTokensSchema` continua validando estritamente cores `#RRGGBB` e enums de fonte/raio. Cookies e JWTs migram para identificadores `rkspace` mantendo fallback seguro de verificação e limpeza de cookies antigos no logout.
- **III. Page Builder Tipado:** Preservado; nenhuma alteração destrutiva no `SECTION_CATALOG`.
- **IV. Catálogo B2B:** Preservado nos tenants (`moinhomaquinas`, `jcbebedouros`).
- **V. IA Assistiva:** Preservado.
- **VI. SSR, SEO Técnico e Descoberta:** Metadados da raiz SaaS (`buildSaasRootMetadata`) e dos tenants (`buildPageMetadata`) passam a incluir `icons` (`faviconUrl`) com copy institucional precisa e sem promessas irreais de ranqueamento.
- **VII. Stack Next.js 16.5 (`cacheComponents: true`):** Todos os injetores de tema dinâmico em `BackofficeLayout` e `AdminLayout` usam `<Suspense>` explícito; zero uso de `export const dynamic = "force-dynamic"`. Migration Prisma versionada e `pnpm check` + `pnpm build` + `pnpm test:e2e` como gate final.

---

## Arquitetura & Ordem de Execução

1. **Assets & Tokens (`17-01`):**
   - `public/brand/{rkspace-mark,rkspace-icon,rkspace-logo,rkspace-logo-dark}.svg`
   - `src/app/icon.svg` + `src/app/favicon.ico` (gerado a partir do SVG com `sharp`)
   - `src/components/shared/rkspace-logo.tsx`
   - `src/modules/tenants/reserved-slugs.ts` (`"brand"` reservado e bypass em `withBasePath`)
   - `src/app/layout.tsx` (`Sora` + `Inter`), `src/app/globals.css`, `src/modules/themes/registry.ts` (`rkspace-saas`), `src/modules/themes/tokens.ts` (`DEFAULT_THEME_TOKENS["rkspace-saas"]`, `rkspace-geometric`)
2. **Rebrand Plataforma & Migration (`17-02`):**
   - `package.json`, `src/lib/app-info.ts`, `src/modules/saas/seo.ts`, `src/modules/seo/metadata.ts`, `src/modules/platform/service.ts`
   - `src/modules/saas/leads-service.ts`, `src/modules/leads/service.ts`, `src/lib/mail/smtp.ts`
   - `src/lib/security/jwt.ts`, `src/modules/page-builder/preview-token.ts`, `src/lib/security/cookies.ts`
   - `prisma/schema.prisma` + `prisma/migrations/20261207180000_rebrand_platform_rkspace/migration.sql`
3. **Nova Landing Page RKSpace (`17-03`):**
   - `src/modules/saas/landing-content.ts`, `src/modules/saas/landing-service.ts`
   - `src/components/saas/{saas-landing-page,saas-header,saas-hero,saas-features,saas-showcase,saas-how-it-works,saas-plans-overview,saas-lead-form,saas-faq,saas-footer}.tsx`
   - `src/app/(public)/page.tsx`
4. **Backoffice RKSpace (`17-04`):**
   - `src/app/(backoffice)/backoffice/layout.tsx`, `login/page.tsx`, demais páginas `/backoffice/**`
   - `src/components/backoffice/**`, `src/components/admin/admin-tenant-required.tsx`
5. **Admin & Site Público Orientados ao Tema do Tenant (`17-05`):**
   - `src/app/(admin)/admin/layout.tsx`, `login/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`
   - `src/components/admin/{admin-shell,admin-sidebar-nav,login-form}.tsx`
   - `src/modules/public/site-context.ts`, `src/components/public/site-shell.tsx`, `src/components/shared/theme-tokens-editor.tsx`
6. **Documentação, Testes, Build & Vercel Checklist (`17-06`):**
   - `.env.example`, `README.md`, `docs/ambientes-e-deploy-vercel.md`, `docs/PROGRESS.md`, `docs/MEMORY.md`
   - Testes Vitest e E2E Playwright atualizados e executados (`pnpm check`, `pnpm build`, `pnpm test:e2e`).
