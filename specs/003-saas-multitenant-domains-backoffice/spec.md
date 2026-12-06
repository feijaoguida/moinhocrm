# Feature Specification: SaaS Multi-Tenant Hybrid Routing, Vercel Domains & `/backoffice` (Phase 13)

**Feature Branch**: `003-saas-multitenant-domains-backoffice`  
**Created**: 2026-12-06  
**Status**: Planned / Ready for Execution  
**Reference**: `.specify/memory/constitution.md`, `harness/docs/decisions.md` (ADR-020, ADR-021)

---

## Contexto e Objetivo

Evoluir o MoinhoCMS de um CMS multi-tenant baseado exclusivamente em domínio exato (`Host` → `Domain`) para uma arquitetura SaaS completa pronta para operar em **3 ambientes** (Local, Homologação na Vercel e Produção na Vercel), suportando:

1. **Acesso híbrido por tenant** — funcionando imediatamente sob `https://moinhocrm.vercel.app/<slug>` enquanto não há domínio próprio do SaaS, migrando sem retrabalho para subdomínios (`<slug>.sistemasaas.com.br`) e domínios próprios comprados pelo cliente (`empresa1.com.br`, ex.: Registro.br).
2. **Provisionamento automático de domínios na Vercel** — via Vercel Domains REST API, com verificação de DNS guiada para o Registro.br e emissão automática de SSL pela Vercel.
3. **Portal `/backoffice` para o Super Admin (dono do SaaS)** — interface dedicada para cadastrar novos tenants, provisionar o administrador inicial de cada cliente para que ele já consiga acessar e montar seu site, gerenciar status/domínios e deixar a base preparada para evolução futura de planos e cobrança (sem implementar cobrança nesta fase).

---

## Functional Requirements

- **FR-01 (Resolução Multi-Tenant Híbrida — Domínio Próprio + Subdomínio + Path):**
  - Resolver o tenant público exclusivamente no servidor seguindo ordem determinística de prioridade:
    1. **Domínio próprio (`empresa1.com.br`):** match exato em `Domain` (`status = ACTIVE`, `verifiedAt != null`, `tenant.status = ACTIVE`).
    2. **Subdomínio do SaaS (`empresa1.sistemasaas.com.br` ou `empresa1.localhost:3000`):** quando o host termina com `.${APP_ROOT_DOMAIN}` (ou `.localhost` em dev), extrai o subdomínio e resolve por `Tenant.slug` (`status = ACTIVE`).
    3. **Path no domínio raiz da plataforma (`moinhocrm.vercel.app/empresa1/...`, `localhost:3000/empresa1/...` ou `sistemasaas.com.br/empresa1/...`):** quando o host é o domínio raiz da plataforma, extrai o primeiro segmento (`<slug>`), bloqueia slugs reservados e resolve por `Tenant.slug` (`status = ACTIVE`).
  - Implementar `src/proxy.ts` (Next.js 16) descartando obrigatoriamente qualquer header `x-tenant-*` enviado pelo cliente antes de injetar o contexto interno de roteamento.
  - Priorizar `x-forwarded-host ?? host` em `getPublicTenantContext()`.
  - Propagar `basePath` (`""` para domínio próprio/subdomínio; `"/<slug>"` para modo path) em links internos de `PublicSiteShell`, `MobileNav`, `PageSectionsRenderer`, rotas públicas, `sitemap.xml` e `robots.txt`.
  - Validar lista centralizada de **slugs reservados** (`admin`, `backoffice`, `api`, `equipamentos`, `conteudos`, `projetos`, `contato`, `preview`, `robots.txt`, `sitemap.xml`, `_next`, `favicon.ico`, `images`, `assets`, `static`) na criação/edição de tenants.

- **FR-02 (Automação de Domínios na Vercel e Fluxo de DNS para Registro.br):**
  - Criar adapter `src/lib/vercel/domains.ts` integrando a Vercel REST API (`POST /v10/projects/{id}/domains`, `GET /v9/projects/{id}/domains/{domain}/verify`, `GET /v6/domains/{domain}/config`, `DELETE /v9/projects/{id}/domains/{domain}`).
  - Suportar modo `VERCEL_DOMAINS_MODE=mock|live`:
    - `mock` (Local e Homologação): simula registro, retorno de registros DNS e verificação sem alterar o projeto real na Vercel.
    - `live` (Produção): comunica diretamente com a Vercel usando `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID` e opcionalmente `VERCEL_TEAM_ID`.
  - Alterar o ciclo de criação de domínio customizado para nascer como `PENDING` (`verifiedAt: null`), retornando instruções claras de DNS para o Registro.br (registro `A` para domínio raiz, `CNAME` para `www`/subdomínio e `TXT _vercel` quando exigido).
  - Expor endpoint `POST /api/admin/domains/[id]/verify` (e equivalente no `/backoffice`) e botão **"Verificar DNS"** na UI para consultar a Vercel e promover o domínio para `ACTIVE` + preencher `verifiedAt` automaticamente.
  - Suportar opção de redirecionamento automático `www` ↔ raiz (308) ao registrar na Vercel.

- **FR-03 (Portal `/backoffice` do Super Admin do SaaS):**
  - Criar route group dedicado `src/app/(backoffice)/backoffice/**` e APIs `/api/backoffice/**` estritamente protegidos por `requirePlatformAdmin()` (`User.isPlatformAdmin === true`), retornando `403` para usuários comuns ou `TENANT_ADMIN`.
  - **Dashboard `/backoffice`:** métricas consolidadas da plataforma (total de tenants ativos/suspensos, domínios ativos/pendentes, páginas, produtos, leads e últimos tenants criados).
  - **Gestão e Provisionamento de Tenants (`/backoffice/tenants` e `/backoffice/tenants/[id]`):**
    - Criar novo tenant informando: nome, `slug` (validado contra slugs reservados), dados do **administrador inicial do cliente** (nome, e-mail e senha temporária ou disparo de link de definição de senha via SMTP), e domínio customizado opcional (o tenant já nasce acessível imediatamente via path `/<slug>` e/ou subdomínio `<slug>.<APP_ROOT_DOMAIN>` sem exigir domínio próprio).
    - Provisionar automaticamente no `createTenant`: `SiteSetting`, roles de sistema (`TENANT_ADMIN`, `EDITOR`, `VIEWER`), `Membership` do administrador inicial, página inicial (`home`) starter opcional e registro de auditoria.
    - Ativar/suspender tenant (`ACTIVE` ↔ `SUSPENDED`), bloqueando imediatamente acesso público e login administrativo de tenants suspensos.
    - Visualizar URLs de acesso do tenant (path, subdomínio, domínio próprio), gerenciar domínios do tenant e acionar entrada controlada no `/admin` do tenant (`switch-tenant` auditado).
  - **Preparação para Planos/Cobrança (sem cobrança nesta fase):**
    - Introduzir hook/capability centralizado (ex.: `planKey` default `"starter"` e flag/policy `canTenantUseCustomDomains` no `Tenant` ou camada de policy), sem UI de cobrança, preços ou gateway de pagamento nesta fase.

- **FR-04 (Operação em 3 Ambientes — Local, Homologação e Produção na Vercel):**
  - Padronizar variáveis de ambiente em `src/lib/env/index.ts` e `.env.example`: `APP_ENV`, `APP_URL`, `APP_ROOT_DOMAIN`, `DEFAULT_TENANT_HOST`, `VERCEL_DOMAINS_MODE`, `VERCEL_API_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID`.
  - Documentar passo a passo completo em `docs/ambientes-e-deploy-vercel.md`:
    - **Local:** simulação de path (`localhost:3000/empresa1`), subdomínio nativo (`empresa1.localhost:3000`) e domínio próprio (`/etc/hosts` → `empresa1.local:3000`).
    - **Homologação (Vercel):** branch `staging` → domínio fixo `moinhocrm-homolog.vercel.app`, banco Neon branch `staging`, bucket S3/R2 de homologação, `VERCEL_DOMAINS_MODE=mock`.
    - **Produção (Vercel):** branch `main` → `moinhocrm.vercel.app` (e migração planejada para `sistemasaas.com.br` + `*.sistemasaas.com.br`), banco Neon produção, bucket S3/R2 produção, `VERCEL_DOMAINS_MODE=live`.

- **FR-05 (Qualidade, Segurança e Testes E2E):**
  - Testes unitários e de integração (Vitest) cobrindo resolução híbrida (domínio, subdomínio, path, slugs reservados, rejeição de headers `x-tenant-*` forjados), adapter Vercel (`mock` e erros), e autorização/provisionamento do `/backoffice`.
  - Spec E2E Playwright (`e2e/backoffice-and-multitenant.spec.ts`) validando: Super Admin cria novo tenant no `/backoffice` → admin inicial do tenant faz login em `/admin` → site público do tenant responde isoladamente em `/<slug>`.

---

## Fora de Escopo (Fases Futuras)

- Cobrança, gateways de pagamento (Stripe/Asaas/Pagar.me), assinaturas, faturas e limites automáticos por plano (apenas preparação estrutural de `planKey`/capability).
- Registro/compra de domínios dentro do sistema (revenda de domínio via registrar API); o cliente compra no Registro.br (ou outro registrar) e aponta o DNS guiado pelo painel.
