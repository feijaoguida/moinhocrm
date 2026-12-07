# Task 13-01 — Roteamento Multi-Tenant Híbrido (Domínio Próprio + Subdomínio + Path)

- **Fase:** Phase 13 — SaaS Multi-Tenant Domains & Backoffice
- **Status:** Concluída
- **Spec:** `specs/003-saas-multitenant-domains-backoffice/spec.md` (FR-01)
- **Tasks SpecKit:** T071–T075

## Objetivo
Permitir que cada tenant seja acessado simultaneamente por path no domínio raiz (`https://moinhocrm.vercel.app/<slug>` ou `http://localhost:3000/<slug>`), por subdomínio do SaaS (`<slug>.sistemasaas.com.br` ou `<slug>.localhost:3000`) e por domínio próprio (`empresa1.com.br`), preservando isolamento estrito no servidor.

## Entregáveis
- Variáveis `APP_ENV`, `APP_ROOT_DOMAIN`, `VERCEL_DOMAINS_MODE`, `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` em `src/lib/env/index.ts` e `.env.example`.
- Lista centralizada de slugs reservados (`src/modules/tenants/reserved-slugs.ts`) aplicada na criação/validação de tenants.
- `src/proxy.ts` (Next.js 16) descartando qualquer header `x-tenant-*` vindo do cliente e reescrevendo requisições de path `/<slug>/**` no domínio raiz para o site público.
- `src/modules/tenants/resolve-tenant.ts` resolvendo por prioridade (domínio próprio → subdomínio → path) e priorizando `x-forwarded-host ?? host`.
- Propagação de `basePath` (`""` vs `"/<slug>"`) nos links públicos, `PublicSiteShell`, `MobileNav`, `sitemap.xml` e `robots.txt`.
- Testes Vitest cobrindo os 3 modos de resolução, slugs reservados e bloqueio de header spoofing.
