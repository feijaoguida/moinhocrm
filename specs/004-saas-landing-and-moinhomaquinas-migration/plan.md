# Implementation Plan: SaaS Root Sales Page & `moinhomaquinas` Tenant Migration (Phase 14)

**Feature:** `004-saas-landing-and-moinhomaquinas-migration`  
**Data:** 2026-12-07  
**Especificação:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/004-saas-landing-and-moinhomaquinas-migration/spec.md)  
**Modelo de Dados:** [data-model.md](file:///home/feijao/projetos/moinhocms/specs/004-saas-landing-and-moinhomaquinas-migration/data-model.md)  
**Mapa de tarefas:** [tasks.md](file:///home/feijao/projetos/moinhocms/specs/004-saas-landing-and-moinhomaquinas-migration/tasks.md)

---

## Constitution Check

| Princípio                       | Verificação no Plano                                                                                                                                                                                                                                                                                                                          |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. Multi-tenancy estrito**    | `resolveTenantByHost` passa a retornar `null` sempre que o host for raiz da plataforma sem `pathSlug`, impedindo qualquer tenant de ocupar `/`. `createTenantDomain` bloqueia cadastro de hosts raiz da plataforma. Leads comerciais do SaaS ficam isolados na tabela dedicada `PlatformLead`, nunca misturados à tabela multi-tenant `Lead`. |
| **II. Segurança por padrão**    | `POST /api/public/saas-leads` aplica `verifyCsrfOrigin`, rate limit por IP, honeypot, Zod e consentimento LGPD obrigatório. `/api/backoffice/leads/**` e `/backoffice/leads` exigem `requirePlatformAdmin()` (`403` para não-Super-Admin) e registram `AuditLog`.                                                                             |
| **III. Page Builder tipado**    | A migração `moinho` → `moinhomaquinas` altera apenas `Tenant.slug` in-place e remove domínios raiz, preservando 100% de `Page`, `PageSection` e `PageRevision` da Moinho Máquinas.                                                                                                                                                            |
| **IV. Catálogo B2B industrial** | A página de venda do SaaS apresenta perfis de contratação sob consulta comercial, sem checkout/gateway de pagamento e sem métricas, depoimentos ou certificações inventadas.                                                                                                                                                                  |
| **V. IA assistiva**             | Não altera regras do copiloto de IA; a landing descreve fielmente o comportamento assistivo com revisão humana obrigatória.                                                                                                                                                                                                                   |
| **VI. SSR e SEO factual**       | Landing do SaaS renderizada em SSR com `generateMetadata()`, JSON-LD factual (`Organization`, `SoftwareApplication`, `FAQPage`) e separação determinística de `robots.txt` e `sitemap.xml` entre raiz SaaS e `/moinhomaquinas`.                                                                                                               |
| **VII. Stack e Next.js 16.5**   | Zero novas dependências NPM. Preserva `<Suspense>` sob `cacheComponents: true`. Migration Prisma versionada (`add_platform_leads`). Gate obrigatório: `pnpm check`, `pnpm build` e `pnpm test:e2e`.                                                                                                                                           |

---

## Decisões Arquiteturais (ADR-022)

1. **Raiz da plataforma sempre reservada ao SaaS:**
   - Hosts reconhecidos por `isRootPlatformHost` (`localhost`, `127.0.0.1`, `moinhocrm.vercel.app`, `moinhocrm-homolog.vercel.app`, `APP_ROOT_DOMAIN`) nunca resolvem um tenant quando requisitados sem prefixo `/<slug>`.
   - Clientes acessam seus sites via `/<slug>` (no host raiz), `<slug>.<APP_ROOT_DOMAIN>` (subdomínio) ou domínio próprio (`empresa.com.br`).
2. **Migração in-place de `moinho` → `moinhomaquinas`:**
   - Em vez de recriar outro tenant e perder edições já realizadas no banco de produção/homologação, o script `prisma/scripts/migrate-moinho-to-moinhomaquinas.ts` atualiza `Tenant.slug` in-place (mantendo o mesmo `Tenant.id` e todas as FKs intactas) e limpa apenas registros `Domain` de hosts raiz da plataforma.
   - `src/proxy.ts` oferece redirect permanente `308` de `/moinho` e `/moinho/**` → `/moinhomaquinas` e `/moinhomaquinas/**` caso não exista tenant `"moinho"` ativo.
3. **Isolamento de leads comerciais do SaaS (`PlatformLead`):**
   - Tabela separada de `Lead` (que é estritamente multi-tenant com `tenantId` obrigatório), gerenciada exclusivamente pelo Super Admin em `/backoffice/leads`, com fluxo direto de conversão para provisionamento de tenant em `/backoffice/tenants`.

---

## Estrutura da Fase 14 (5 Tarefas no Harness)

1. **`14-01` — Migração `moinho` → `moinhomaquinas` e Desvinculação dos Domínios Raiz (`T087`–`T090`):**
   - Script `prisma/scripts/migrate-moinho-to-moinhomaquinas.ts` + script npm `db:migrate-moinhomaquinas`.
   - Atualização idempotente do `prisma/seed.ts` (slug `moinhomaquinas`, sem domínio raiz).
   - Atualização de `src/modules/auth/service.ts` (preferência `moinhomaquinas`) e `src/modules/domains/service.ts` (bloqueio de host raiz da plataforma + remoção permitida do último domínio customizado).
   - Testes Vitest de migração e domínio.

2. **`14-02` — Separação de Roteamento da Raiz SaaS vs. Tenants, Redirect Legado e SEO (`T091`–`T094`):**
   - Guarda em `resolveTenantByHost` para retornar `null` em root host sem `pathSlug`.
   - Redirect `308` legado `/moinho/**` → `/moinhomaquinas/**` em `decideProxyRouting` / `src/proxy.ts`.
   - Ramificação limpa em `src/app/(public)/page.tsx` (Tenant vs. SaaS Root vs. Domínio não configurado) e atualização de `src/app/layout.tsx`.
   - `robots.txt` e `sitemap.xml` com suporte à raiz SaaS + testes Vitest.

3. **`14-03` — Página de Venda do SaaS na Raiz `/` (`T095`–`T098`):**
   - Módulo de conteúdo e JSON-LD factual em `src/modules/saas/landing-content.ts`.
   - Componentes SSR/acessíveis em `src/components/saas/` (Header, Hero, Features, Showcase `/moinhomaquinas`, How It Works, Plans Overview, FAQ, Footer, composição `SaasLandingPage`).
   - Revisão de responsividade, contraste WCAG AA e compatibilidade com `cacheComponents: true`.

4. **`14-04` — Captação de Leads Comerciais do SaaS (`PlatformLead`) e Inbox no `/backoffice` (`T099`–`T102`):**
   - Migration Prisma `add_platform_leads`.
   - Serviço `src/modules/saas/leads-service.ts`, rota `POST /api/public/saas-leads` e formulário `src/components/saas/saas-lead-form.tsx`.
   - APIs `/api/backoffice/leads` e `/api/backoffice/leads/[id]`, tela `/backoffice/leads` no `BackofficeShell`, indicador no dashboard e atalho de conversão para `/backoffice/tenants?fromLead=<id>` + testes Vitest.

5. **`14-05` — Atualização de Testes (Vitest + E2E), Documentação de Cutover e Gate Final (`T103`–`T105`):**
   - Atualização de `src/modules/public/public-site.test.ts`, `e2e/catalog-and-media.spec.ts`, `e2e/leads-and-lgpd.spec.ts` e `e2e/seo-redirects.spec.ts`.
   - Criação de `e2e/saas-landing-and-moinhomaquinas.spec.ts`.
   - Atualização de `docs/ambientes-e-deploy-vercel.md` e `docs/operacao-producao.md` com runbook de cutover.
   - Execução final de `pnpm check`, `pnpm build` e `pnpm test:e2e`, e atualização do Harness/Progress.
