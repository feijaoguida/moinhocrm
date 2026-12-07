# Implementation Plan: SaaS Multi-Tenant Hybrid Routing, Vercel Domains & `/backoffice` (Phase 13)

**Feature:** `003-saas-multitenant-domains-backoffice`  
**Data:** 2026-12-06  
**Especificação:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/003-saas-multitenant-domains-backoffice/spec.md)  
**Mapa de tarefas:** [tasks.md](file:///home/feijao/projetos/moinhocms/specs/003-saas-multitenant-domains-backoffice/tasks.md)

---

## Constitution Check

| Princípio                       | Verificação no Plano                                                                                                                                                                                                                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **I. Multi-tenancy estrito**    | Resolução pública continua 100% server-side. `src/proxy.ts` descarta qualquer header `x-tenant-*` vindo do cliente antes de injetar o contexto derivado de `Host` (domínio próprio/subdomínio) ou do 1º segmento de path no domínio raiz (ADR-020). Todas as queries permanecem isoladas por `tenantId`. |
| **II. Segurança por padrão**    | `/backoffice` e `/api/backoffice/**` validam `isPlatformAdmin === true` no servidor (`requirePlatformAdmin`), com CSRF (`verifyCsrfOrigin`), Argon2id na criação do admin inicial, rate limit e `AuditLog`. Credenciais da Vercel ficam apenas em variáveis server-side.                                 |
| **III. Page Builder tipado**    | Página inicial starter criada no bootstrap de novos tenants usa apenas blocos tipados de `SECTION_CATALOG`.                                                                                                                                                                                              |
| **IV. Catálogo B2B industrial** | Nenhuma feature de varejo/checkout introduzida; sem cobrança/preço de planos nesta fase.                                                                                                                                                                                                                 |
| **V. IA assistiva**             | Não altera regras de IA; cada novo tenant nasce com configuração de IA isolada e desabilitada até configurar provedor.                                                                                                                                                                                   |
| **VI. SSR e SEO factual**       | `basePath` garante URLs canônicas, links internos, `sitemap.xml` e `robots.txt` corretos tanto no modo path (`/empresa1`) quanto em subdomínio (`empresa1.sistemasaas.com.br`) e domínio próprio (`empresa1.com.br`).                                                                                    |
| **VII. Stack e Next.js 16.5**   | Zero dependências NPM obrigatórias (Vercel API via `fetch` nativo). Usa `src/proxy.ts` (convenção do Next.js 16) e `<Suspense>` em páginas dinâmicas sob `cacheComponents: true`. Gate obrigatório: `pnpm check`, `pnpm build` e `pnpm test:e2e`.                                                        |

---

## Variáveis de Ambiente Planejadas

Adições opcionais em `src/lib/env/index.ts` e `.env.example`:

- `APP_ENV`: `"local" | "staging" | "production"` (default `"local"`)
- `APP_ROOT_DOMAIN`: domínio raiz da plataforma SaaS (ex.: `localhost`, `moinhocrm-homolog.vercel.app`, `moinhocrm.vercel.app`, futuro `sistemasaas.com.br`)
- `VERCEL_DOMAINS_MODE`: `"mock" | "live"` (default `"mock"`)
- `VERCEL_API_TOKEN`: token server-side da Vercel (obrigatório quando `VERCEL_DOMAINS_MODE=live`)
- `VERCEL_PROJECT_ID`: ID do projeto na Vercel (obrigatório quando `VERCEL_DOMAINS_MODE=live`)
- `VERCEL_TEAM_ID`: ID do time na Vercel (opcional)

---

## Alterações de Banco de Dados (Prisma)

Migration retrocompatível `add_tenant_plan_and_domain_verification`:

- Em `Tenant`:
  - `planKey String @default("starter")` (hook futuro para planos/cobrança, sem UI de billing agora)
  - `allowCustomDomains Boolean @default(true)` (capability futura por plano)
- Em `Domain`:
  - `verificationJson Json?` (armazena o retorno sanitizado de registros DNS esperados pela Vercel — `A`, `CNAME`, `TXT` — para exibição imediata no painel sem chamadas redundantes)
  - `lastCheckedAt DateTime?` (timestamp da última verificação de DNS)
  - `redirectToHostname String?` (opcional, para redirecionamento `www` ↔ raiz)

---

## Estrutura da Fase 13 (4 Tarefas no Harness)

1. **`13-01` — Roteamento Multi-Tenant Híbrido (`proxy.ts`, Subdomínio, Path e `basePath`):**
   - `APP_ROOT_DOMAIN` e `APP_ENV` em `src/lib/env/index.ts`.
   - Lista de slugs reservados (`src/modules/tenants/reserved-slugs.ts`).
   - `src/proxy.ts` descartando `x-tenant-*` externos e fazendo rewrite do modo path (`/<slug>/**` no domínio raiz) + resolução em `resolve-tenant.ts` (domínio próprio → subdomínio → path).
   - Propagação de `basePath` em `loadPublicSiteContext`, `PublicSiteShell`, `MobileNav`, páginas públicas, `sitemap.xml` e `robots.txt`.
   - Testes Vitest de resolução híbrida e proteção contra spoofing.

2. **`13-02` — Automação de Domínios via Vercel API e Guia DNS Registro.br:**
   - Migration Prisma (`Tenant.planKey`, `Tenant.allowCustomDomains`, `Domain.verificationJson`, `Domain.lastCheckedAt`, `Domain.redirectToHostname`).
   - Adapter `src/lib/vercel/domains.ts` (`live` via Vercel REST API + `mock` para Local/Homologação).
   - Atualização de `src/modules/domains/service.ts` para criar domínios customizados em `PENDING`, registrar/remover na Vercel e implementar `verifyTenantDomain()`.
   - Endpoint `POST /api/admin/domains/[id]/verify` e atualização de `domains-manager.tsx` com painel de instruções DNS copiáveis para Registro.br (`A`, `CNAME`, `TXT`) e botão "Verificar DNS".
   - Testes Vitest do adapter e do ciclo `PENDING → ACTIVE`.

3. **`13-03` — Portal `/backoffice` do Super Admin e Provisionamento Completo de Tenants:**
   - Guard server-side `requirePlatformAdmin()` em `src/modules/auth/service.ts`.
   - Shell dedicado `src/app/(backoffice)/backoffice/layout.tsx` + navegação (`/backoffice`, `/backoffice/tenants`, `/backoffice/domains`).
   - APIs `/api/backoffice/overview`, `/api/backoffice/tenants`, `/api/backoffice/tenants/[id]` (GET/PATCH status `ACTIVE`/`SUSPENDED`), `/api/backoffice/tenants/[id]/domains`.
   - Evolução de `createTenantWithBootstrap` para criar o **administrador inicial do tenant** (nome, e-mail, senha inicial com Argon2id ou disparo de reset via SMTP), página inicial starter e acesso imediato por `/<slug>` sem exigir domínio customizado obrigatório.
   - Ação auditada "Acessar Admin do Tenant" (`switch-tenant` ou membership de suporte) + testes de integração RBAC/isolamento.

4. **`13-04` — Guia de 3 Ambientes (Local, Homologação e Produção na Vercel) e Suíte E2E:**
   - Criar `docs/ambientes-e-deploy-vercel.md` detalhando Local, Homologação (`staging` → `moinhocrm-homolog.vercel.app`) e Produção (`main` → `moinhocrm.vercel.app` e migração futura para `sistemasaas.com.br` + `*.sistemasaas.com.br`).
   - Atualizar `.env.example` e `docs/operacao-producao.md`.
   - Criar `e2e/backoffice-and-multitenant.spec.ts` (Playwright) cobrindo o fluxo ponta a ponta: Super Admin cria tenant → Admin do tenant loga em `/admin` → site do tenant responde em `/<slug>`.
   - Rodar verificação completa (`pnpm check`, `pnpm build`, `pnpm test:e2e`) e atualizar Harness/Progress.
