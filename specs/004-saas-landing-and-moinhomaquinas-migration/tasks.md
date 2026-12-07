# Tasks: Phase 14 — SaaS Root Sales Page & `moinhomaquinas` Tenant Migration

**Feature:** `004-saas-landing-and-moinhomaquinas-migration`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/004-saas-landing-and-moinhomaquinas-migration/spec.md)  
**Plan:** [plan.md](file:///home/feijao/projetos/moinhocms/specs/004-saas-landing-and-moinhomaquinas-migration/plan.md)  
**Data Model:** [data-model.md](file:///home/feijao/projetos/moinhocms/specs/004-saas-landing-and-moinhomaquinas-migration/data-model.md)

## Phase 14 — SaaS Root Landing & `moinhomaquinas` Migration

### 14-01 — Migração In-Place `moinho` → `moinhomaquinas` e Desvinculação dos Domínios Raiz

- [x] T087 [14-01] Create idempotent migration script `prisma/scripts/migrate-moinho-to-moinhomaquinas.ts` (and `db:migrate-moinhomaquinas` in `package.json`) that renames `slug: "moinho"` → `"moinhomaquinas"` in-place, removes platform root hostnames from `Domain`, preserves custom domains, and records `AuditLog`
- [x] T088 [14-01] Update `prisma/seed.ts` to reconcile `moinho` → `moinhomaquinas` safely and stop binding platform root hosts (`localhost`, `moinhocrm.vercel.app`) to the `moinhomaquinas` tenant in `Domain`
- [x] T089 [14-01] Update `src/modules/auth/service.ts` (prefer `"moinhomaquinas"` fallback membership) and `src/modules/domains/service.ts` (block platform root hosts in `createTenantDomain` with `PLATFORM_ROOT_HOST_RESERVED` and allow removing the last custom domain in hybrid routing mode)
- [x] T090 [14-01] Add Vitest tests validating platform root host rejection in `createTenantDomain`, safe removal of the last custom domain, and idempotent migration helper behavior

### 14-02 — Separação Determinística de Roteamento na Raiz, Redirect Legado e SEO

- [x] T091 [14-02] Enforce deterministic guard in `src/modules/tenants/resolve-tenant.ts` so `!pathSlug && isRootPlatformHost(hostname, env)` always returns `null` (root host never resolves to a tenant)
- [x] T092 [14-02] Add `308` legacy redirect support in `src/modules/tenants/proxy-routing.ts` and `src/proxy.ts` for `/moinho` and `/moinho/**` → `/moinhomaquinas` and `/moinhomaquinas/**` when `"moinho"` does not exist and `"moinhomaquinas"` is active
- [x] T093 [14-02] Update `src/app/(public)/page.tsx` to branch cleanly between resolved tenant site, SaaS platform landing page (on root host), and neutral unconfigured domain fallback; update `src/app/layout.tsx` default metadata to neutral SaaS platform branding
- [x] T094 [14-02] Update `src/app/robots.txt/route.ts` and `src/app/sitemap.xml/route.ts` to serve indexable SaaS SEO endpoints on the platform root host while keeping tenant isolation for `/moinhomaquinas/robots.txt` and `/moinhomaquinas/sitemap.xml` + Vitest tests

### 14-03 — Página de Venda do SaaS na Raiz (`/`)

- [x] T095 [14-03] Create `src/modules/saas/landing-content.ts` with factual SaaS copy, feature pillars, onboarding steps, consultation plan profiles, FAQ, and factual JSON-LD (`Organization`, `SoftwareApplication`, `FAQPage`)
- [x] T096 [14-03] Build modular SSR components under `src/components/saas/` (`saas-header.tsx`, `saas-hero.tsx`, `saas-features.tsx`, `saas-showcase.tsx`, `saas-how-it-works.tsx`, `saas-plans-overview.tsx`, `saas-faq.tsx`, `saas-footer.tsx`) with live showcase links to `/moinhomaquinas`
- [x] T097 [14-03] Compose `src/components/saas/saas-landing-page.tsx` integrating all sections, commercial form anchor (`#demonstracao`), and JSON-LD scripts compatible with `cacheComponents: true`
- [x] T098 [14-03] Verify mobile/tablet/desktop responsiveness, WCAG AA contrast, semantic landmarks, and zero new NPM dependencies

### 14-04 — Captação de Leads Comerciais do SaaS (`PlatformLead`) e Inbox no `/backoffice`

- [x] T099 [14-04] Create Prisma migration `add_platform_leads` adding `PlatformLead` model and optional `convertedTenantId` relation to `Tenant`
- [x] T100 [14-04] Implement `src/modules/saas/leads-service.ts` (Zod validation, LGPD consent, optional SMTP notification) and `POST /api/public/saas-leads` with `verifyCsrfOrigin`, rate limit, and honeypot protection
- [x] T101 [14-04] Build `src/components/saas/saas-lead-form.tsx` and wire it into `SaasLandingPage` (with optional plan pre-selection from `saas-plans-overview.tsx`)
- [x] T102 [14-04] Implement `/api/backoffice/leads` (`GET`), `/api/backoffice/leads/[id]` (`PATCH`), `BackofficeShell` link, `/backoffice/leads` UI with status/notes triage and "Provisionar Tenant" pre-fill shortcut to `/backoffice/tenants`, overview metric, and Vitest RBAC/integration tests

### 14-05 — Atualização de Testes (Vitest + E2E), Runbook de Cutover e Gate Final

- [x] T103 [14-05] Update existing tests for `/moinhomaquinas` migration (`src/modules/public/public-site.test.ts`, `e2e/catalog-and-media.spec.ts`, `e2e/leads-and-lgpd.spec.ts`, `e2e/seo-redirects.spec.ts`)
- [x] T104 [14-05] Create Playwright E2E spec `e2e/saas-landing-and-moinhomaquinas.spec.ts` validating `/` SaaS landing page, `/moinhomaquinas` full navigation with `basePath`, `/moinho` → `/moinhomaquinas` redirect, and SaaS lead submission → `/backoffice/leads`
- [x] T105 [14-05] Update `docs/ambientes-e-deploy-vercel.md` and `docs/operacao-producao.md` with the Staging/Production cutover runbook, execute full `pnpm check`, `pnpm build`, and `pnpm test:e2e`, and finalize Harness, SpecKit, and `docs/PROGRESS.md`
