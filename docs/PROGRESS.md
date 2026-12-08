# PROGRESS.md . Controle de fases e tarefas

**Status geral:** Fases 00–17 concluídas (SpecKit `001`–`007`, Harness `phase-00`..`phase-17` e ADRs `001`–`027`).
**Fase ativa:** Fase 17 — Rebrand RKSpace, Identidade Visual (SVG + Favicon), Nova Landing Page, Backoffice e Tema por Tenant (Concluída).
**Tarefa ativa:** Nenhuma tarefa pendente na Fase 17 (`17-01`..`17-06` concluídas).

## Regras de progresso
- Uma tarefa ativa por vez.
- Marcar concluída somente após implementar, testar e atualizar o harness.
- Não antecipar tarefas de fases futuras.
- Ao retomar, conferir o estado real do repositório antes de confiar neste arquivo.

## Fases

| Fase | Nome | Status | Objetivo |
|---|---|---|---|
| 00 | Foundation | Concluída | Inicializar Next.js, qualidade, ambiente e estrutura modular |
| 01 | Tenancy & Auth | Concluída | Tenant, domínios, usuários, sessões JWT, RBAC e auditoria |
| 02 | CMS Core | Concluída | Páginas, conteúdo, mídia, publicação e histórico |
| 03 | Page Builder | Concluída | Seções tipadas, editor, ordenação, preview e templates |
| 04 | Catalog & Campaigns | Concluída | Produtos, categorias, banners, promoções e leads |
| 05 | SEO & Discovery | Concluída | SEO técnico, dados estruturados e rastreabilidade para buscadores/IA |
| 06 | AI Assistant | Concluída | Geração assistida com validação, revisão e controle de uso |
| 07 | Moinho Website | Concluída | Tema Moinho, páginas públicas e conteúdo real |
| 08 | Quality & Release | Concluída | Segurança, performance, SEO, acessibilidade e publicação |
| 09 | Usability & Backend-UI Alignment (Onda 1) | Concluída | MediaPicker, Rich Text, CRUDs completos, SEO por entidade, Home dinâmica, Menus e Leads operacionais |
| 10 | Editorial Governance & Productivity (Onda 2) | Concluída | Rascunho vs. Publicado, UX Page Builder, Users/Audit/Settings RBAC, Redirects/Dependências, Dashboard, IA e Cron |
| 11 | Front↔Back Parity (Onda 3) | Concluída | Social links, Promoções no público, `/projetos/[slug]`, paridade editorial, categorias/submenus/visibilidade e paginação |
| 12 | Production Readiness (Onda 4) | Concluída | Auth self-service, `/admin/domains` + multi-tenant UI, S3/R2 + Sharp + Cron ops e E2E Playwright |
| 13 | SaaS Multi-Tenant Domains & Backoffice | Concluída | Roteamento híbrido (path/subdomínio/domínio próprio), Vercel Domains API + DNS Registro.br, `/backoffice` Super Admin e 3 ambientes (Local/Homolog/Prod) |
| 14 | SaaS Root Landing & `moinhomaquinas` Migration | Concluída | Migrar `moinho` → `moinhomaquinas`, desvincular raiz da plataforma, publicar Página de Venda do SaaS em `/`, captar `PlatformLead` no `/backoffice/leads` e atualizar testes/cutover |
| 15 | Strict Tenant Admin & Independent Backoffice | Concluída | Desacoplar Super Admin de tenants (`SessionScope`), restringir `/admin` a `/<slug>/admin` ou domínio do tenant com isolamento total de sessão/usuários, e entregar CRUD completo de tenants e usuários no `/backoffice` |
| 16 | Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer | Concluída | Temas dinâmicos (`themeTokens`) por tenant e plataforma, Landing Page SaaS editável no `/backoffice/landing`, CRUD de planos (`/backoffice/plans`), logs de erros com reciclagem (`/backoffice/logs`) e importador de sites `.zip` (`/backoffice/importer`) |
| 17 | RKSpace Rebrand, Visual Identity & Tenant-Aware Theming | Concluída | Rebrand da plataforma para **RKSpace**, criação dos SVGs/favicon da logomarca, preset `rkspace-saas` (`Sora` + `Inter`), nova Landing Page comercial, Backoffice na paleta RKSpace e `/admin` + site público respeitando o tema de cada tenant |

## Concluído
- Definição inicial do produto e do escopo.
- Harness inicial criado.
- Diagnóstico funcional e plano das Ondas 1 e 2 documentados (`docs/plano-evolucao-cms.md`, `docs/plano-execucao-ondas-1-2.md`), estrutura Spec Kit criada (`.specify/memory/constitution.md`, `specs/001-cms-usability-governance/`) e tarefas `09-01`..`10-07` registradas no Harness.
- 00-01 . Inspecionar ambiente e inicializar aplicação.
- 00-02 . Configurar tooling de qualidade.
- 00-03 . Estrutura modular e variáveis de ambiente.
- 01-01 . Configurar PostgreSQL, Prisma e schema base de tenancy e auth.
- 01-02 . Resolução de tenant/domínio e seed idempotente.
- 01-03 . Autenticação JWT/sessões, RBAC, CSRF, rate limit, auditoria e shell admin.
- 02-01 . Schema CMS Core, páginas, revisões, slugs e sanitização.
- 02-02 . Biblioteca de mídia, storage adapter desacoplado e validação por magic bytes.
- 02-03 . Menus de navegação, artigos editoriais, seed e UIs administrativas.
- 03-01 . Schema de seções, catálogo tipado de 14 blocos, templates e preview token.
- 03-02 . Serviço de Page Builder, Route Handlers protegidos e renderizadores SSR.
- 03-03 . Editor administrativo `/admin/pages/[id]` e preview seguro `/preview/[pageId]`.
- 04-01 . Schema de catálogo industrial, categorias protegidas e produtos.
- 04-02 . Banners com vigência, promoções e projetos/cases sanitizados.
- 04-03 . Captação pública de leads por host, triagem e UIs administrativas.
- 05-01 . Schema de redirects, configurações SEO/analytics e metadata helpers.
- 05-02 . JSON-LD factual, sitemap.xml dinâmico e robots.txt por tenant.
- 05-03 . Rotas e painel administrativo de SEO, crawlers e redirects (`/admin/seo`).
- 06-01 . Schema de IA, criptografia AES-256-GCM e adapters agnósticos.
- 06-02 . Prompts versionados v1.0, guardrails factuais, cota mensal e revisão.
- 06-03 . Rotas `/api/admin/ai/**` com rate limit e Copiloto `/admin/ai`.
- 07-01 . Layout público industrial, JSON-LD e página inicial `/`.
- 07-02 . Catálogo `/equipamentos`, conteúdos `/conteudos` e formulário de orçamento `/contato`.
- 07-03 . Catch-all CMS `/[slug]`, redirects 301/308 e seed neutro.
- 08-01 . Auditoria final de segurança (CSP, error boundaries), build, E2E ao vivo e documentação.
- Stitch Redesign (`docs/stitch_redesign_moinho.zip`) . Integração completa do layout Google Stitch nas 10 rotas públicas (`/`, `/empresa`, `/solucoes`, `/fabricas`, `/equipamentos`, `/equipamentos/[slug]`, `/projetos`, `/conteudos`, `/conteudos/[slug]`, `/contato`), criação de `/projetos`, atualização do `PublicSiteShell` + `MobileNav`, 14 renderizadores SSR (`src/components/page-builder/section-renderer.tsx`), tokens Tailwind v4 (`Barlow Condensed` + `Inter`, `#241F21`, `#F58321`, `#F2F3F4`), assets em `public/images/moinho/` e `prisma/seed.ts` idempotente.

- 09-01 . Biblioteca de Mídia Visual e `MediaPickerModal` unificado (grade/lista, thumbnails, drag-and-drop, altText inline, copiar URL).
- 09-02 . Rich Text Tiptap (`RichTextEditor`) + CRUD completo de Artigos, `ArticleCategory`, categorias de produto, galeria/PDFs de produtos e `duplicatePage` clonando `PageSection`.
- 09-03 . `SeoFieldsPanel` com contadores, preview SERP/social, canonical/OG image e alertas em Páginas, Page Builder, Produtos e Artigos.
- 09-04 . Migration 1 (`add_site_contact_and_lead_lgpd`), bloco `articles_grid` (15 tipos), Home 100% dinâmica via `PageSectionsRenderer`, `AnalyticsScripts` (GA4/GTM + CSP), WhatsApp dinâmico e slots de banners.
- 09-05 . Menus `header` e `footer` com drag-and-drop, `↑`/`↓`, `openInNewTab` e seletor de páginas/rotas internas.
- 09-06 . Leads com data, drawer de notas, atalhos WhatsApp/e-mail, exportação CSV com neutralização de fórmulas + `AuditLog`, honeypot, LGPD e notificação SMTP (`nodemailer`).
- 10-01 . Migration 2 (`add_page_published_revision`), separação Rascunho vs. Publicado com snapshot congelado no público, botão "Publicar alterações" e drawer "Histórico de Versões" com restauração.
- 10-02 . Ergonomia do Page Builder: `isDirty` + `beforeunload`, Undo/Redo (`Ctrl+Z`/`Ctrl+Shift+Z`), viewport (`Desktop`/`Tablet`/`Mobile`) e restrição da aba JSON a `settings.manage`.
- 10-03 . Gestão de Usuários (`/admin/users` com proteção do último `TENANT_ADMIN`), Auditoria (`/admin/audit`), Configurações Gerais (`/admin/settings`) e Sidebar filtrada por RBAC.
- 10-04 . Redirect 301 automático em troca de slug, prevenção de ciclos indiretos, `resolveActiveRedirect` em `/[slug]`, `/equipamentos/[slug]` e `/conteudos/[slug]`, e alertas de uso antes de excluir mídia/página.
- 10-05 . Dashboard operacional com Pendências Operacionais, Atividades Recentes e filtros RBAC.
- 10-06 . Copiloto IA legível por campo com botão copiar e `AiAssistButton` contextual integrado ao `SeoFieldsPanel`.
- 10-07 . Agendamento (`SCHEDULED` + `scheduledFor`) em páginas/artigos, `publishDueScheduledContent` idempotente e endpoint `/api/internal/cron/publish-scheduled` com `CRON_SECRET` (`timingSafeEqual`).
- Relatório pós-Ondas 1 e 2 com auditoria Front ↔ Back documentado em `docs/relatorio-pos-ondas-1-2.md`.
- 11-01 . Redes sociais no rodapé de todas as páginas públicas (`shellPropsFromContext`), promoções ativas em `/equipamentos` e detalhe `/projetos/[slug]` com SEO, JSON-LD, `resolveActiveRedirect` e `sitemap.xml`.
- 11-02 . Paridade editorial Front → Back: `scheduledFor` pré-preenchido em artigos, `AiAssistButton` em Produtos (`product_description`) e Artigos (`article_draft`), checkbox `createRedirectOnSlugChange` em Páginas, Page Builder, Produtos e Artigos.
- 11-03 . Exposição total do schema: `ProductCategory` completa (`parentId`, `position`, `description`, `seoTitle`, `seoDescription`), submenus de 2 níveis (`MenuItem.parentId`) no Admin e Header/MobileNav público, e visibilidade `PUBLIC`/`PRIVATE` de mídias.
- 11-04 . Paginação real cursor-based (`cursor`, `limit`, `nextCursor`) em Páginas, Produtos, Artigos, Mídia, Leads e Auditoria + "Carregar mais" no Admin.
- 12-01 . Auth Self-Service: migration `PasswordResetToken`, `/admin/account` (alterar senha), `/admin/forgot-password` e `/admin/reset-password` via SMTP + testes de integração.
- 12-02 . Gestão de Domínios (`/admin/domains` com proteção do último domínio ativo), troca de tenant (`POST /api/auth/switch-tenant`) e painel Platform Admin (`/admin/tenants`) + testes de integração.
- 12-03 . Storage S3/R2 (`src/lib/storage/s3.ts`), otimização/EXIF stripping com `sharp` (`src/modules/media/optimize.ts`) e guia de produção/cron (`docs/operacao-producao.md`).
- 12-04 . Suíte E2E Playwright (`playwright.config.ts`, `pnpm test:e2e`, 5 specs em `e2e/`).
- 13-01 . Roteamento multi-tenant híbrido (`src/proxy.ts`, slugs reservados, domínio próprio + subdomínio + path `/<slug>` e propagação de `basePath`).
- 13-02 . Migration `add_tenant_plan_and_domain_verification`, adapter Vercel Domains API (`live`/`mock`), `POST /api/admin/domains/[id]/verify` e guia DNS Registro.br em `/admin/domains`.
- 13-03 . Portal `/backoffice` do Super Admin (`requirePlatformAdmin`, `/api/backoffice/**`, provisionamento de tenant com admin inicial + starter home, suspensão com revogação de sessões).
- 13-04 . Documentação dos 3 ambientes (`docs/ambientes-e-deploy-vercel.md`), spec E2E `e2e/backoffice-and-multitenant.spec.ts` e verificação completa.
- Planejamento da Fase 14 documentado em `docs/plano-acao-saas-landing-e-moinhomaquinas.md`, SpecKit `specs/004-saas-landing-and-moinhomaquinas-migration/` (`spec.md`, `plan.md`, `data-model.md`, `tasks.md`), Harness `harness/tasks/phase-14-saas-landing-and-tenant-migration/` (`14-01`..`14-05`) e `ADR-022`.
- 14-01 . Script idempotente `pnpm db:migrate-moinhomaquinas` (`src/modules/tenants/migrate-moinho-slug.ts`, `prisma/scripts/migrate-moinho-to-moinhomaquinas.ts`), `prisma/seed.ts` unificado em `moinhomaquinas` sem domínio raiz, preferência de login em `auth/service.ts` e trava `PLATFORM_ROOT_HOST_RESERVED` em `domains/service.ts`.
- 14-02 . Guarda determinística de raiz em `resolve-tenant.ts`, redirect `308` legado `/moinho/**` → `/moinhomaquinas/**` em `proxy-routing.ts`/`src/proxy.ts`, ramificação em `src/app/(public)/page.tsx`, `layout.tsx` neutro e SEO próprio do SaaS em `robots.txt`/`sitemap.xml`.
- 14-03 . Página de venda do SaaS **MoinhoCMS** na raiz (`/`) com módulos SSR em `src/components/saas/*`, vitrine navegável para `/moinhomaquinas`, planos sob consulta, FAQ e JSON-LD factual (`Organization`, `SoftwareApplication`, `FAQPage`).
- 14-04 . Migration `20261207100000_add_platform_leads` (`PlatformLead`), serviço `src/modules/saas/leads-service.ts`, `POST /api/public/saas-leads` (CSRF, rate limit, honeypot, LGPD, SMTP), `SaasLeadForm`, APIs `/api/backoffice/leads/**`, inbox `/backoffice/leads` e conversão pré-preenchida em `/backoffice/tenants?fromLead=<id>`.
- 14-05 . Atualização dos testes Vitest e Playwright para `/moinhomaquinas`, nova spec `e2e/saas-landing-and-moinhomaquinas.spec.ts`, runbook de cutover em `docs/ambientes-e-deploy-vercel.md` e `docs/operacao-producao.md`, e gate final (`pnpm check`, `pnpm build`, `pnpm test:e2e`) 100% verde.
- Planejamento da Fase 15 documentado em `docs/plano-acao-isolamento-admin-e-governanca-backoffice.md`, SpecKit `specs/005-strict-tenant-admin-and-backoffice-governance/` (`spec.md`, `plan.md`, `data-model.md`, `tasks.md`), Harness `harness/tasks/phase-15-strict-tenant-admin-and-backoffice-governance/` (`15-01`..`15-05`) e `ADR-023`.
- 15-01 . Migration `20261207110000_add_session_scope` (`SessionScope`), `PlatformAuthContext`, `POST /api/backoffice/auth/login`, script `pnpm db:detach-superadmin-memberships`, remoção de vínculo automático de Super Admin no `seed.ts`/`provisionTenantFromBackoffice()` e resiliência em `getBackofficeOverview()`.
- 15-02 . Reescrita de `/<slug>/admin/**` + `/<slug>/api/admin/**` + `/<slug>/api/auth/**` em `proxy-routing.ts`, bloqueio neutro em `/admin` raiz (`AdminTenantRequired`), `loginWithPassword` e `getCurrentAuthContext` estritamente presos a `requestTenant.tenantId` e testes Vitest de isolamento cross-tenant.
- 15-03 . Propagação completa de `basePath` (`adminFetch`, `withAdminPath`, páginas e todos os managers do `/admin`), remoção de `/admin/tenants` / `switch-tenant` / logo hardcoded, banner de modo suporte no `AdminShell` e endurecimento de `users/service.ts` contra `isPlatformAdmin` e vazamento entre domínios.
- 15-04 . CRUD completo no `/backoffice/tenants/[id]`: edição de `slug`/`locale`/`timezone` (`PATCH`), exclusão permanente segura com `confirmSlug` (`DELETE`), CRUD completo de usuários do tenant (`/api/backoffice/tenants/[id]/users/**`) e Modo Suporte via `PLATFORM_IMPERSONATION` + `/api/backoffice/impersonation/exit`.
- 15-05 . Atualização das specs Playwright existentes para `/<slug>/admin/login`, nova suíte `e2e/strict-tenant-admin-isolation.spec.ts`, documentação operacional e gate final (`pnpm format`, `pnpm check`, `pnpm build`, `pnpm test:e2e`) 100% verde.
- Planejamento da Fase 16 documentado em `docs/plano-acao-fase-16-temas-planos-logs-importador.md`, `docs/importador-sites-especificacao.md`, `docs/prompt-ia-geracao-sites-moinhocms.md`, SpecKit `specs/006-platform-themes-plans-logs-and-site-importer/` (`spec.md`, `plan.md`, `data-model.md`, `tasks.md`), Harness `harness/tasks/phase-16-platform-themes-plans-logs-and-importer/` (`16-01`..`16-06`) e `ADR-024`–`ADR-026`.
- 16-01 . Migration `20261207163000_add_platform_settings_plans_error_logs`, `src/modules/themes/tokens.ts` (`themeTokensSchema`, `FONT_PRESETS`, `RADIUS_PRESETS`, `buildThemeCssVars`), `ThemeTokensEditor`, `src/modules/platform/service.ts`, `/api/backoffice/settings`, `/backoffice/settings`, aplicação global em `BackofficeShell`/`SaasLandingPage` e por tenant em `PublicSiteShell`/`PageSectionsRenderer`, `/admin/settings` e `/backoffice/tenants/[id]`.
- 16-02 . Serviço `src/modules/plans/service.ts` (guarda `409 PLAN_IN_USE`), `/api/backoffice/plans/**`, `/backoffice/plans`, seed idempotente no `seed.ts`, seletores dinâmicos em `/backoffice/tenants/**`, serviço `src/modules/saas/landing-service.ts`, `/api/backoffice/landing`, `/backoffice/landing` (`SaasLandingEditor`) e consumo dinâmico na raiz `/`.
- 16-03 . `src/modules/error-logs/service.ts` (redação de segredos, deduplicação 24h por `fingerprint`, resolução/reabertura, reciclagem manual e por política), hooks em `handleRouteError`, `proxy.ts`, SMTP e importador, rotas `/api/backoffice/logs/**`, `/api/internal/cron/recycle-error-logs` (`CRON_SECRET`) e `/backoffice/logs`.
- 16-04 . Dependência `fflate`, `src/modules/importer/zip-security.ts` (anti *zip-slip*/*zip-bomb*), `sitePackageManifestSchema` + `SITE_PACKAGE_TEMPLATE`, `structured-importer.ts` (Dry-Run + upload `MediaAsset` + reescrita `/api/media/<id>` + transação completa) e `/api/backoffice/importer/{preview,execute}`.
- 16-05 . Conversor estático seguro `src/modules/importer/html-converter.ts`, `/api/backoffice/importer/convert-html`, UI `/backoffice/importer` (`BackofficeSiteImporter` com Cenário 1, Cenário 2 + revisão humana JSON e aba **"Guia do ZIP & Prompt para IA"** com download `site-template.json` e cópia de prompt).
- 16-06 . Suíte E2E `e2e/platform-themes-plans-logs-importer.spec.ts`, atualização de `docs/*`, `specs/006-*` e `harness/tasks/phase-16-*`, e gate completo (`pnpm check`, `pnpm build`, `pnpm test:e2e`).
- Planejamento da Fase 17 documentado em SpecKit `specs/007-rkspace-rebrand-visual-identity-and-tenant-theming/` (`spec.md`, `plan.md`, `tasks.md`), Harness `harness/tasks/phase-17-rkspace-rebrand-visual-identity/` (`17-01`..`17-06`) e `ADR-027`.
- 17-01 . Logomarca SVG vetorial (`public/brand/rkspace-{mark,icon,logo,logo-dark}.svg`), `src/app/icon.svg`, `src/app/favicon.ico`, `<RkSpaceLogo />`, fonte `Sora` em `layout.tsx`, preset `rkspace-saas` + `rkspace-geometric` em `src/modules/themes/{registry,tokens}.ts`.
- 17-02 . Rebrand completo de `MoinhoCMS`/`moinhocrm` para `RKSpace`/`rkspace` (`package.json`, `app-info.ts`, `saas/seo.ts`, `platform/service.ts`, `jwt.ts`, `cookies.ts`, `preview-token.ts`, `smtp.ts`), schema e migration `20261207180000_rebrand_platform_rkspace`, preservando integralmente `moinhomaquinas` e `jcbebedouros`.
- 17-03 . Redesign e nova copy da Landing Page RKSpace (`/`) com paleta Midnight `#11182E` / Electric Blue `#2563EB` / Indigo `#6657E8` / Cyan `#22C6D8` / Cloud `#F5F7FB`, 7 pilares, 4 passos, preview de workspace e vitrine multi-tenant.
- 17-04 . Migração visual completa de `/backoffice/**`, `/backoffice/login` e `AdminTenantRequired` para a paleta RKSpace com `--platform-*`.
- 17-05 . Injeção dinâmica de CSS tokens por tenant no `AdminLayout` (`<Suspense>`), `AdminShell`, `AdminSidebarNav`, `AdminLoginPage`, `ForgotPasswordPage`, `ResetPasswordPage`, `LoginForm` e `PublicSiteShell`, garantindo que cada tenant siga seu próprio esquema de cores.
- 17-06 . Atualização dos testes Vitest e Playwright E2E, guia de cutover Vercel em `docs/ambientes-e-deploy-vercel.md` e aprovação completa no gate (`pnpm check`, `pnpm build`, `pnpm test:e2e`).
- Planejamento da Fase 18 documentado em SpecKit `specs/008-security-hardening-and-rkspace-cleanup/` (`spec.md`, `plan.md`, `tasks.md`) e Harness `harness/tasks/phase-18-security-hardening-and-rkspace-cleanup/` (`18-01`..`18-06`).
- 18-01 . Proteção anti-zip-bomb pré-descompressão (`unzipSync` `filter`) em `src/modules/importer/zip-security.ts` + testes em `src/modules/importer/zip-security.test.ts`.
- 18-02 . Hardening do rate limiter (`MAX_TRACKED_KEYS = 10_000`, `prune`, `getClientIp` com prioridade de borda) e rate limiting em `/api/auth/{reset-password,change-password,refresh}`.
- 18-03 . Mitigação de timing oracle no login (Argon2id dummy), origem segura em `/api/auth/forgot-password` (`resolveEffectiveAppUrl`), e remoção de sobrescrita de `passwordHash` no `update` dos seeds (mantendo fallback `MC123456`).
- 18-04 . Substituição do sanitizador regex por `sanitize-html` (`src/lib/security/sanitize.ts`) e restrição `http(s)://` em `socialLinks` (`src/modules/seo/service.ts`).
- 18-05 . Header `Strict-Transport-Security` em produção (`src/lib/security/headers.ts`) e `ContentType` + `ServerSideEncryption: "AES256"` em `S3StorageAdapter.put()`.
- 18-06 . Migração do Super Admin padrão para `admin@rkspace.local` (com renomeação automática de `admin@moinho.local` no `seed.ts`) e remoção dos últimos rótulos `Moinho CMS` da plataforma, mantendo `moinhomaquinas` intacto.

## Em andamento
- Nenhuma tarefa em execução.

## Próximas tarefas
- Executar em Homologação e Produção na Vercel + Neon os runbooks das Fases 14–16 (`npx prisma migrate deploy`, `pnpm db:seed`, `pnpm db:seed-jcbebedouros`) e agendar o cron `/api/internal/cron/recycle-error-logs`.
- Evolução futura (fora do escopo atual): cobrança/planos pagos com gateway de pagamento sobre `Tenant.planKey` e `Tenant.allowCustomDomains`.
- Validar e substituir os textos, especificações e imagens do protótipo Google Stitch pelos dados definitivos da Moinho Máquinas via painel `/admin`, quando confirmados pela engenharia/negócio.

## Bloqueios e pendências de negócio
- Confirmação final pela equipe da Moinho Máquinas dos textos institucionais, modelos/capacidades, métricas e fotografias definitivas (atualmente usando o conteúdo de protótipo extraído de `docs/stitch_redesign_moinho.zip`).
- Definição posterior do provedor e orçamento de IA.
- Definição posterior do storage de produção e hospedagem.
