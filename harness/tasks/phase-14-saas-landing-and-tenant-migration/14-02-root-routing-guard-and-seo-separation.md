# Task 14-02 — Separação Determinística de Roteamento na Raiz, Redirect Legado e SEO

- **Fase:** Phase 14 — SaaS Root Landing & `moinhomaquinas` Migration
- **Status:** Concluída
- **Spec:** `specs/004-saas-landing-and-moinhomaquinas-migration/spec.md` (FR-02)
- **Tasks SpecKit:** T091–T094

## Objetivo
Garantir no servidor que a raiz da plataforma (`/` em `localhost`, `moinhocrm.vercel.app`, `moinhocrm-homolog.vercel.app` e futuro `APP_ROOT_DOMAIN`) nunca resolva para um tenant e sirva SEO próprio do SaaS, mantendo `/moinhomaquinas/**`, subdomínios e domínios próprios totalmente isolados e com redirecionamento seguro `/moinho/** → /moinhomaquinas/**`.

## Entregáveis
- Guarda determinística em `src/modules/tenants/resolve-tenant.ts`: `!pathSlug && isRootPlatformHost(hostname, env)` retorna `null` imediatamente.
- Suporte a redirecionamento `308` em `src/modules/tenants/proxy-routing.ts` e `src/proxy.ts` para legado `/moinho` e `/moinho/**` → `/moinhomaquinas` e `/moinhomaquinas/**` (preservando subcaminho e query string) quando não existir tenant ativo `"moinho"` e existir `"moinhomaquinas"`.
- Atualização de `src/app/(public)/page.tsx` diferenciando os 3 cenários (tenant resolvido vs. raiz da plataforma SaaS vs. domínio externo não configurado) e atualização de `src/app/layout.tsx` para metadados neutros da plataforma SaaS.
- Atualização de `src/app/robots.txt/route.ts` e `src/app/sitemap.xml/route.ts` para servir indexação da página do SaaS na raiz da plataforma enquanto `/moinhomaquinas/robots.txt` e `/moinhomaquinas/sitemap.xml` continuam servindo o tenant `moinhomaquinas`.
- Testes Vitest cobrindo `resolve-tenant`, `proxy-routing` (incluindo redirect `/moinho`), `robots.txt` e `sitemap.xml`.

## Critérios de Aceite
- `resolveTenantByHost("localhost:3000")` e `resolveTenantByHost("moinhocrm.vercel.app")` sem `pathTenantSlug` retornam sempre `null`.
- `GET /moinhomaquinas` e `GET /moinhomaquinas/equipamentos` renderizam integralmente o site da Moinho Máquinas com `basePath: "/moinhomaquinas"`.
- `GET /moinho` e `GET /moinho/equipamentos` redirecionam com `308` para `/moinhomaquinas` e `/moinhomaquinas/equipamentos`.
- `GET /robots.txt` e `GET /sitemap.xml` na raiz servem o SaaS; `GET /moinhomaquinas/robots.txt` e `GET /moinhomaquinas/sitemap.xml` servem a Moinho Máquinas.
- `pnpm check` passa sem regressões.

