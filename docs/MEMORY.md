# MEMORY.md . Memória técnica durável

## Ambiente verificado
- **OS:** Linux
- **Node.js:** `v24.14.0`
- **Gerenciador de pacotes:** `pnpm` `12.5.1` (`packageManager: "pnpm@12.5.1"`)
- **Git:** `2.43.0` (repositório inicializado na raiz em `00-01`)
- **Docker:** `29.4.0` e `docker compose` `v5.1.3` disponíveis; `psql` não está instalado no host.
- **PostgreSQL local:** container `moinhocms-postgres` (`postgres:16-alpine`) em `docker-compose.yml` exposto na porta **`5438`** (portas `5432`–`5437` ocupadas por outros containers).

## Stack instalada (Fases 00–02)
- **Next.js:** `16.5.0` (App Router, `src/` directory, alias `@/*`)
- **React / React DOM:** `19.3.1`
- **TypeScript:** `5.9.3` (`strict: true`), `@types/node` `24.19.4`
- **Tailwind CSS:** `4.3.3` com `@tailwindcss/turbopack` `4.3.3`
- **Banco e ORM:** PostgreSQL 16 + `prisma` / `@prisma/client` `6.19.3` (`src/lib/prisma/index.ts`), `tsx` `4.23.15`
- **Segurança e validação:** `zod` `4.6.7`, `jose` `6.2.19`, `crypto.argon2Sync` nativo do Node 24
- **Qualidade e testes:** ESLint `10.16.0`, Prettier `3.10.2`, Vitest `5.1.2` (`vitest.config.ts`, ambiente `node`, alias `@` -> `./src`)

## Padrões arquiteturais estabelecidos (Fases 00–02)
- `next.config.ts` habilita `cacheComponents: true`, `partialPrefetching: true`, `reactCompiler: true` e aplica `BASE_SECURITY_HEADERS` (`src/lib/security/headers.ts`).
- Sob `cacheComponents: true`, rotas Server Component que leem `cookies()`, `headers()`, `params` ou `searchParams` devem fazer o `await` DENTRO de um boundary `<Suspense>` (não no componente externo da página e sem usar `export const dynamic = "force-dynamic"`).
- Client Components não devem importar módulos que transitivamente dependem de `next/headers`; manter metadados client-safe (como `src/modules/page-builder/metadata.ts`) e erros puros (`src/lib/http/errors.ts`) desacoplados da camada server-only.
- Ao mover/renomear rotas do App Router, executar `pnpm exec next typegen` antes de `pnpm typecheck`.
- **Tenancy:** `resolveTenantByHost` (`src/modules/tenants/resolve-tenant.ts`) normaliza o `Host` e exige domínio `ACTIVE` com `verifiedAt != null` em tenant `ACTIVE`. Nunca confiar em `x-tenant-id`.
- **Auth & RBAC:** Cookies `HttpOnly` (`moinhocms_access` 15m JWT HS256; `moinhocms_refresh` 7d rotativo com SHA-256). Policies centralizadas em `src/server/policies/rbac.ts` (`requireAuth`, `requirePermission`, `assertTenantScope`) e mapeamento HTTP em `src/lib/http/route-errors.ts`.
- **CMS Core:** `Page` + `PageRevision` (`src/modules/pages/service.ts`), `Article` + `ArticleCategory` com `sanitizeRichHtml` (`src/lib/security/sanitize.ts`), `Menu`/`MenuItem` (`src/modules/menus/service.ts`), `SiteSetting`, e `MediaAsset` com `LocalDiskStorageAdapter` em `.storage/` (`src/lib/storage/local-disk.ts`) + validação de magic bytes (`src/modules/media/validation.ts`, SVG bloqueado).
- **Page Builder:** `PageSection` (`add_page_builder`), catálogo de 14 seções tipadas (`src/modules/page-builder/catalog.ts`), templates controlados (`src/modules/page-builder/templates.ts`), renderizador SSR (`src/components/page-builder/section-renderer.tsx`), editor `/admin/pages/[id]` e preview não indexável `/preview/[pageId]?token=...` (`10m` JWT HS256).
- **Catalog, Campaigns & Leads:** `ProductCategory`, `Product`, `ProductImage`, `ProductDocument`, `Banner`, `Promotion`, `ProjectCase`, `Lead` (`add_catalog_campaigns`), serviços em `src/modules/{products,campaigns,leads}/service.ts`, UIs `/admin/{products,campaigns,leads}` e endpoint público `POST /api/public/leads` com rate limit e tenant resolvido via `Host`.
- **SEO & Discovery:** `Redirect` e campos Search Console/GA4/GTM (`add_seo_redirects`), helpers `src/modules/seo/{metadata,json-ld,robots,sitemap,service}.ts`, rotas dinâmicas `/robots.txt` e `/sitemap.xml` por tenant (controle independente `OAI-SearchBot` vs `GPTBot`) e UI `/admin/seo`.
- **AI Assistant:** `AIProviderConfig` + `AIGeneration` (`add_ai_assistant`), AES-256-GCM em `src/lib/security/crypto.ts`, adapters `editorial_assist` / `openai_compatible` (`src/modules/ai/providers.ts`), cota mensal, `PENDING_REVIEW` obrigatório e UI `/admin/ai`.
- **Site Público Moinho & Redesign Stitch:** `PublicSiteShell` (`src/components/public/site-shell.tsx`), `MobileNav` (`src/components/public/mobile-nav.tsx`), `QuoteRequestForm`, tokens Tailwind v4 `@theme inline` em `src/app/globals.css`, fontes `Barlow_Condensed` (`--font-barlow-condensed`) e `Inter` (`--font-inter`) em `src/app/layout.tsx`, assets locais em `public/images/moinho/` extraídos de `docs/stitch_redesign_moinho.zip` e páginas SSR `/`, `/equipamentos`, `/equipamentos/[slug]`, `/projetos`, `/conteudos`, `/conteudos/[slug]`, `/contato` e `/[slug]` (`/empresa`, `/solucoes`, `/fabricas`) com JSON-LD factual e redirects.
- **Quality & Release (Fase 08):** `BASE_SECURITY_HEADERS` com `Content-Security-Policy` (`src/lib/security/headers.ts`), páginas globais `src/app/not-found.tsx` e `src/app/error.tsx`, suite de 28 arquivos / 52 testes e verificação runtime ao vivo (`next start`) validada.
- **Seed:** `pnpm db:seed` é idempotente (Super Admin `admin@rkspace.local` / `MC123456`, tenant `moinhomaquinas`, papéis, `SiteSetting`, menu `header`, páginas Stitch, categorias, equipamentos, `ProjectCase` e `Article`). Em reexecuções, o seed não sobrescreve senhas já alteradas.

## Scripts disponíveis (`package.json`)
- `pnpm dev`, `pnpm build`, `pnpm start`
- `pnpm lint`, `pnpm typecheck`, `pnpm format`, `pnpm format:check`, `pnpm test`, `pnpm test:watch`, `pnpm check`
- `pnpm db:generate`, `pnpm db:migrate`, `pnpm db:seed`

## Spec Kit e Harness (Fases 09–15)
- **Constituição Spec Kit:** `.specify/memory/constitution.md`
- **Especificações Spec Kit:** `specs/001-cms-usability-governance/`, `specs/002-cms-parity-production/`, `specs/003-saas-multitenant-domains-backoffice/`, `specs/004-saas-landing-and-moinhomaquinas-migration/` e `specs/005-strict-tenant-admin-and-backoffice-governance/`.
- **Harness de execução:** `harness/tasks/phase-09-*` até `harness/tasks/phase-15-strict-tenant-admin-and-backoffice-governance/` e ADRs `016`–`023` em `harness/docs/decisions.md`.
- **Raiz SaaS vs. Tenant `moinhomaquinas` (Fase 14 / ADR-022):**
  - Hosts raiz da plataforma (`localhost`, `127.0.0.1`, `*.vercel.app`, `APP_ROOT_DOMAIN`) nunca resolvem um tenant sem prefixo `/<slug>` (`resolveTenantByHost` retorna `null` e `createTenantDomain` rejeita com `PLATFORM_ROOT_HOST_RESERVED`).
  - A raiz `/` serve a **Página de Venda do MoinhoCMS** (`src/components/saas/*`, `src/modules/saas/{seo,landing-content,leads-service}.ts`) com `robots.txt`/`sitemap.xml` próprios e captação comercial isolada em `PlatformLead` (`POST /api/public/saas-leads`, triagem em `/backoffice/leads` e conversão pré-preenchida em `/backoffice/tenants?fromLead=<id>`).
  - O site da Moinho Máquinas opera sob `slug: "moinhomaquinas"` (`/moinhomaquinas`, `moinhomaquinas.localhost:3000`, `moinhocrm.vercel.app/moinhomaquinas` e futuro domínio próprio), com redirect permanente `308` de `/moinho/**` → `/moinhomaquinas/**` em `src/proxy.ts` e script idempotente `pnpm db:migrate-moinhomaquinas`.
  - Sob `cacheComponents: true` + `partialPrefetching: true`, evitar `new Date()` síncrono em Server Components da raiz `/` (como rodapé) para não disparar aviso de prerender no Next.js 16.5.
- **Isolamento Estrito `/<slug>/admin` e Governança Independente `/backoffice` (Fase 15 / ADR-023):**
  - `SessionScope` (`PLATFORM`, `TENANT`, `PLATFORM_IMPERSONATION`) separa sessões globais de plataforma (`PlatformAuthContext`) de sessões de cliente (`AuthContext`). O Super Admin (`admin@rkspace.local`) opera com **0 memberships** em tenants e autentica-se em `/backoffice/login` (`POST /api/backoffice/auth/login`); `pnpm db:detach-superadmin-memberships` limpa vínculos residuais de ambientes legados.
  - `/admin/**`, `/api/admin/**` e `/api/auth/login` só funcionam com tenant resolvido via `/<slug>/admin`, subdomínio ou domínio próprio (`proxy-routing.ts` + `requireAdminPageContext` + `loginWithPassword`). Sessões/cookies de outro tenant recebem `403 TENANT_MISMATCH` na API e redirecionamento na UI; `/admin` na raiz mostra tela neutra (`AdminTenantRequired`).
  - `/admin` teve `/admin/tenants`, `switch-tenant`, `"Backoffice SaaS"` e logo hardcoded removidos, propaga `basePath` em todas as telas e chamadas `adminFetch()`, e filtra `isPlatformAdmin: false` em `src/modules/users/service.ts`.
  - `/backoffice/tenants/[id]` centraliza CRUD completo de tenant (edição de `slug`/`locale`/`timezone` + `DELETE` com `confirmSlug`), CRUD completo de usuários do tenant (`/api/backoffice/tenants/[id]/users/**`) e Modo Suporte via `PLATFORM_IMPERSONATION` + `POST /api/backoffice/impersonation/exit`.
- **Temas Dinâmicos, Planos SaaS, Landing CMS, Logs e Importador `.zip` (Fase 16 / ADR-024..026):**
  - Migration `20261207163000_add_platform_settings_plans_error_logs` introduziu `PlatformSetting` (id `"default"`), `PlatformPlan`, `enum ErrorLogLevel`, `SystemErrorLog`, `SiteSetting.themeTokens` e `SiteSetting.faviconMediaId`.
  - `src/modules/themes/tokens.ts` valida estritamente hex `#RRGGBB` + allowlist de fontes/raios e gera CSS vars `--theme-*` / `--platform-*` aplicadas isoladamente por tenant (`PublicSiteShell` + `PageSectionsRenderer`) e globalmente (`BackofficeShell` + `SaasLandingPage`).
  - `/backoffice/plans` gerencia `PlatformPlan` (`409 PLAN_IN_USE` ao tentar remover plano em uso); `/backoffice/landing` edita/restaura `landingContentJson` lido dinamicamente em `/` junto aos planos ativos.
  - `src/modules/error-logs/service.ts` captura falhas sanitizadas (redação de segredos, deduplicação 24h por `fingerprint`) via `handleRouteError()`, `proxy.ts`, SMTP e importador, com reciclagem manual em `/backoffice/logs` e automática em `/api/internal/cron/recycle-error-logs` (`CRON_SECRET`).
  - `src/modules/importer/` (`fflate`) valida `.zip` contra *zip-slip*/*zip-bomb*, faz Dry-Run obrigatório e importa pacotes `site.json` + `assets/` (`MediaAsset` + `/api/media/<id>`) ou converte HTML estático sem execução de scripts no `/backoffice/importer`.
- **Rebrand RKSpace, Identidade Visual e `/admin` Tematizado por Tenant (Fase 17 / ADR-027):**
  - Plataforma renomeada de `MoinhoCMS`/`moinhocrm` para **RKSpace** (`APP_NAME = "RKSpace"`, `APP_SLUG = "rkspace"`, cookies `rkspace_access`/`rkspace_refresh` com limpeza de legados e JWT `rkspace` com verificação retrocompatível).
  - Assets SVG oficiais em `public/brand/rkspace-{mark,icon,logo,logo-dark}.svg`, `src/app/icon.svg`, `src/app/favicon.ico` e componente `src/components/shared/rkspace-logo.tsx`; rota `/brand/**` reservada em `RESERVED_TENANT_SLUGS` e `withBasePath()`.
  - Preset `rkspace-saas` + fonte `rkspace-geometric` (`Sora` + `Inter`) como padrão global de `PlatformSetting` (`20261207180000_rebrand_platform_rkspace`), aplicado à Landing Page `/` e a todo o `/backoffice/**`.
  - `AdminLayout` (`AdminThemeStyleInjector` em `<Suspense>`), `AdminShell`, `AdminSidebarNav`, `AdminLoginPage`, `ForgotPasswordPage`, `ResetPasswordPage` e `LoginForm` aplicam dinamicamente os tokens `--theme-*` do tenant resolvido (`industrial-default` em `moinhomaquinas`, `aqua-clean` em `jcbebedouros`, etc.).
- **Hardening Pré-Produção e Limpeza Final RKSpace (Fase 18):**
  - `extractSafeZipEntries` (`src/modules/importer/zip-security.ts`) filtra entradas via `unzipSync({ filter })` antes de inflar em RAM; `createInMemoryRateLimiter` limita chaves (`MAX_TRACKED_KEYS = 10_000`) com `prune`, `getClientIp` prioriza headers de borda confiáveis, e `/api/auth/{reset-password,change-password,refresh}` possuem rate limiting dedicado.
  - `loginPlatformAdmin`/`loginWithPassword` executam Argon2id dummy contra timing oracle; `/api/auth/forgot-password` usa `resolveEffectiveAppUrl`; `sanitizeRichHtml` usa parser DOM `sanitize-html`; `BASE_SECURITY_HEADERS` inclui HSTS em produção; `S3StorageAdapter.put` envia `ContentType` e `ServerSideEncryption: "AES256"`.
