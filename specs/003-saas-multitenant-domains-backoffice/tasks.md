# Tasks: Phase 13 — SaaS Multi-Tenant Hybrid Routing, Vercel Domains & `/backoffice`

**Feature:** `003-saas-multitenant-domains-backoffice`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/003-saas-multitenant-domains-backoffice/spec.md)  
**Plan:** [plan.md](file:///home/feijao/projetos/moinhocms/specs/003-saas-multitenant-domains-backoffice/plan.md)

## Phase 13 — SaaS Multi-Tenant Domains & Backoffice

### 13-01 — Roteamento Multi-Tenant Híbrido (Domínio Próprio + Subdomínio + Path)

- [x] T071 [13-01] Add `APP_ENV`, `APP_ROOT_DOMAIN`, `VERCEL_DOMAINS_MODE`, `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` to `src/lib/env/index.ts`, `.env.example`, and env tests
- [x] T072 [13-01] Create `src/modules/tenants/reserved-slugs.ts` and enforce reserved-slug validation on tenant creation/normalization
- [x] T073 [13-01] Implement `src/proxy.ts` (Next.js 16) stripping external `x-tenant-*` headers and routing root-domain path prefixes (`/<slug>/**`) safely to public pages
- [x] T074 [13-01] Update `src/modules/tenants/resolve-tenant.ts` to resolve by priority (1. custom `Domain`, 2. `*.APP_ROOT_DOMAIN` / `*.localhost` subdomain, 3. verified proxy path slug) and prioritize `x-forwarded-host ?? host`
- [x] T075 [13-01] Propagate `basePath` (`""` vs `"/<slug>"`) in `loadPublicSiteContext`, `PublicSiteShell`, `MobileNav`, public routes, `sitemap.xml`, and `robots.txt` + Vitest tests

### 13-02 — Automação de Domínios via Vercel API e Guia DNS Registro.br

- [x] T076 [13-02] Create Prisma migration `add_tenant_plan_and_domain_verification` (`Tenant.planKey`, `Tenant.allowCustomDomains`, `Domain.verificationJson`, `Domain.lastCheckedAt`, `Domain.redirectToHostname`)
- [x] T077 [13-02] Implement `src/lib/vercel/domains.ts` adapter (`live` REST API + `mock` mode for Local/Homologation) with unit tests
- [x] T078 [13-02] Update `src/modules/domains/service.ts` to register/remove domains in Vercel, start custom domains as `PENDING`, and implement `verifyTenantDomain()` + `POST /api/admin/domains/[id]/verify`
- [x] T079 [13-02] Update `src/components/admin/domains-manager.tsx` to display copyable Registro.br DNS records (`A`, `CNAME`, `TXT`), verification status badge, and "Verificar DNS" action

### 13-03 — Portal `/backoffice` do Super Admin e Provisionamento de Tenants

- [x] T080 [13-03] Implement `requirePlatformAdmin()` guard and `/api/backoffice/**` route handlers (`overview`, `tenants`, `tenants/[id]`, `tenants/[id]/domains`) with strict 403 isolation + `AuditLog`
- [x] T081 [13-03] Evolve `createTenantWithBootstrap` to provision initial `TENANT_ADMIN` user (Argon2id password or SMTP reset link), starter `home` page, default roles, and optional custom domain (working immediately via `/<slug>` or subdomain)
- [x] T082 [13-03] Build `/backoffice` layout and pages (`/backoffice`, `/backoffice/tenants`, `/backoffice/tenants/[id]`) with tenant creation modal/form, status toggle (`ACTIVE`/`SUSPENDED`), access URLs display, and audited tenant admin entry
- [x] T083 [13-03] Add Vitest integration tests for `/backoffice` RBAC isolation, tenant provisioning + initial admin login, and tenant suspension enforcement

### 13-04 — Documentação dos 3 Ambientes na Vercel e Verificação E2E

- [x] T084 [13-04] Write `docs/ambientes-e-deploy-vercel.md` covering Local (`localhost:3000/<slug>`, `<slug>.localhost:3000`, `/etc/hosts`), Homologação (`staging` branch on Vercel + Neon branch + mock domains), and Produção (`main` branch on Vercel + custom domain migration)
- [x] T085 [13-04] Implement Playwright E2E spec `e2e/backoffice-and-multitenant.spec.ts` (Super Admin creates tenant → initial admin logs into `/admin` → public site resolves at `/<slug>`)
- [x] T086 [13-04] Run full `pnpm check`, `pnpm build`, and `pnpm test:e2e` and update Harness, SpecKit, and `docs/PROGRESS.md`
