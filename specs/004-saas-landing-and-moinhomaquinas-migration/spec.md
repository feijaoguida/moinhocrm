# Feature Specification: SaaS Root Sales Page & `moinhomaquinas` Tenant Migration (Phase 14)

**Feature Branch**: `004-saas-landing-and-moinhomaquinas-migration`  
**Created**: 2026-12-07  
**Status**: Completed  
**Reference**: `.specify/memory/constitution.md`, `harness/docs/decisions.md` (ADR-020, ADR-021, ADR-022), `docs/plano-acao-saas-landing-e-moinhomaquinas.md`

---

## Contexto e Objetivo

Na Fase 13, o MoinhoCMS passou a suportar roteamento multi-tenant híbrido (`/<slug>`, `<slug>.<APP_ROOT_DOMAIN>` e domínio próprio via Vercel Domains API) e ganhou o portal `/backoffice` do Super Admin. Contudo, o conteúdo da **Moinho Máquinas** permanece vinculado diretamente à raiz (`http://localhost:3000/` e `https://moinhocrm.vercel.app/`) sob o slug `"moinho"`.

Esta especificação define a separação definitiva entre a **Plataforma SaaS** (raiz) e o **Tenant Moinho Máquinas** (`moinhomaquinas`):

1. **Transportar sem perda de dados** o site e todo o banco de conteúdo da Moinho Máquinas para o slug `moinhomaquinas`, operando em `http://localhost:3000/moinhomaquinas`, `http://moinhomaquinas.localhost:3000`, `https://moinhocrm.vercel.app/moinhomaquinas` e, futuramente, em domínio próprio (`moinhomaquinas.com.br`).
2. **Desvincular a raiz da plataforma** de qualquer tenant, impedindo o sequestro da raiz por registros em `Domain`.
3. **Publicar a Página de Venda do SaaS** na raiz (`/`) com SSR, SEO técnico próprio, demonstração interativa apontando para `/moinhomaquinas` e formulário comercial isolado (`PlatformLead`) gerenciado no `/backoffice`.

---

## Functional Requirements

- **FR-01 (Migração Segura `moinho` → `moinhomaquinas` e Desvinculação da Raiz):**
  - Fornecer script idempotente (`prisma/scripts/migrate-moinho-to-moinhomaquinas.ts` + `pnpm db:migrate-moinhomaquinas`) que renomeia **in-place** o tenant `slug: "moinho"` para `slug: "moinhomaquinas"`, preservando 100% de `Page`, `PageSection`, `PageRevision`, `Product`, `ProductCategory`, `Article`, `MediaAsset`, `Menu`, `Lead`, `Redirect`, `SiteSetting`, `Membership`, `AIProviderConfig` e `AuditLog`.
  - Limpar da tabela `Domain` vínculos com hosts raiz da plataforma (`localhost`, `127.0.0.1`, `*.vercel.app` do projeto e `APP_ROOT_DOMAIN`), preservando domínios customizados reais.
  - Atualizar `prisma/seed.ts` para criar/manter o tenant com `slug: "moinhomaquinas"` (reconciliando caso ainda encontre `"moinho"`) **sem** associar `localhost` ou `moinhocrm.vercel.app` na tabela `Domain`.
  - Atualizar `src/modules/auth/service.ts` para preferir `"moinhomaquinas"` no fallback inicial de membership do login.
  - Em `src/modules/domains/service.ts`:
    - Bloquear em `createTenantDomain` o cadastro de hosts raiz da plataforma (`isRootPlatformHost`, `localhost`, `127.0.0.1`, `*.vercel.app`), retornando `400` (`PLATFORM_ROOT_HOST_RESERVED`).
    - Permitir a remoção/desativação do último domínio customizado de um tenant (`updateTenantDomain` / `deleteTenantDomain`), pois na arquitetura híbrida o tenant permanece acessível via `/<slug>` e subdomínio.

- **FR-02 (Separação Determinística de Roteamento na Raiz, Redirect Legado e SEO):**
  - Em `src/modules/tenants/resolve-tenant.ts`: quando `!pathSlug && isRootPlatformHost(hostname, env)`, retornar `null` imediatamente — a raiz da plataforma nunca resolve para um tenant.
  - Em `src/modules/tenants/proxy-routing.ts` e `src/proxy.ts`: redirecionar com status `308` requisições em `/moinho` e `/moinho/**` no host raiz para `/moinhomaquinas` e `/moinhomaquinas/**` (preservando query string) quando não existir tenant ativo com slug `"moinho"` e existir `"moinhomaquinas"`.
  - Em `src/app/(public)/page.tsx`:
    - Tenant resolvido → renderiza o site público do tenant (`PublicSiteShell` + `PageSectionsRenderer`).
    - Sem tenant + `isRootPlatformHost` → renderiza a **Página de Venda do SaaS** com metadados próprios da plataforma.
    - Sem tenant + domínio externo desconhecido → renderiza estado neutro `"Site não configurado para este domínio"`.
  - Atualizar `src/app/layout.tsx` para metadados neutros da plataforma SaaS.
  - Atualizar `src/app/robots.txt/route.ts` e `src/app/sitemap.xml/route.ts` para servir `robots.txt` e `sitemap.xml` indexáveis do SaaS na raiz da plataforma (bloqueando `/admin`, `/backoffice`, `/api`, `/preview`), mantendo isolamento completo para `/moinhomaquinas/robots.txt`, `/moinhomaquinas/sitemap.xml`, subdomínios e domínios próprios.

- **FR-03 (Página de Venda do SaaS na Raiz `/`):**
  - Implementar landing page comercial SSR-first e responsiva em `src/components/saas/` alimentada por `src/modules/saas/landing-content.ts`:
    - **Header** com navegação por âncoras, link para demonstração ao vivo (`/moinhomaquinas`), acesso ao painel (`/admin/login`) e CTA principal.
    - **Hero** apresentando a proposta de valor do SaaS CMS Multi-Tenant B2B/Industrial com CTAs para demonstração e vitrine ao vivo (`/moinhomaquinas`).
    - **Recursos Reais** refletindo exclusivamente funcionalidades existentes no sistema (Page Builder 15 blocos + rascunho/publicado, Catálogo B2B sob consulta com PDFs, Copiloto IA com revisão humana, SEO + JSON-LD + bots de IA, Leads com LGPD/SMTP/CSV, Domínio próprio + Registro.br + SSL Vercel).
    - **Vitrine ao Vivo** com atalhos navegáveis para `/moinhomaquinas`, `/moinhomaquinas/equipamentos` e `/moinhomaquinas/projetos`, ilustrando os 3 modos de acesso (path, subdomínio e domínio próprio).
    - **Como Funciona** (3 passos de onboarding).
    - **Planos / Formatos de Contratação sob Consulta** (`Starter`, `Profissional`, `Enterprise`) alinhados a `Tenant.planKey` e `Tenant.allowCustomDomains`, sem checkout nem preços fictícios.
    - **FAQ** objetivo sobre domínio próprio, SSL, isolamento multi-tenant, LGPD, SEO e edição sem código.
    - **Footer** com links institucionais, `/moinhomaquinas`, `/admin/login` e `/backoffice/login`.
  - Incluir dados estruturados JSON-LD factuais (`Organization`, `SoftwareApplication`, `FAQPage`), sem avaliações ou números inventados.

- **FR-04 (Captação de Leads Comerciais do SaaS `PlatformLead` e Gestão no `/backoffice`):**
  - Criar migration Prisma `add_platform_leads` adicionando a tabela `PlatformLead` desacoplada de `Tenant` (com referência opcional `convertedTenantId` para rastrear conversão).
  - Expor `POST /api/public/saas-leads` com validação Zod, consentimento LGPD obrigatório, `verifyCsrfOrigin`, rate limit in-memory por IP, campo honeypot anti-spam e notificação SMTP opcional com degradação graciosa.
  - Criar `SaasLeadForm` integrado à seção `#demonstracao` da página de venda do SaaS.
  - Expor `GET /api/backoffice/leads` e `PATCH /api/backoffice/leads/[id]` protegidos por `requirePlatformAdmin()`, com `AuditLog`, nova tela `/backoffice/leads` no `BackofficeShell`, filtro por status, edição de notas/status, contador no dashboard `/backoffice` e atalho **"Provisionar Tenant"** pré-preenchendo `/backoffice/tenants`.

- **FR-05 (Testes Automatizados, E2E Playwright e Documentação de Cutover):**
  - Atualizar `src/modules/public/public-site.test.ts` e specs E2E (`e2e/catalog-and-media.spec.ts`, `e2e/leads-and-lgpd.spec.ts`, `e2e/seo-redirects.spec.ts`) para refletir `/moinhomaquinas/**`.
  - Criar `e2e/saas-landing-and-moinhomaquinas.spec.ts` cobrindo `/` (SaaS), `/moinhomaquinas` (site Moinho preservando `basePath`), redirect `/moinho` → `/moinhomaquinas`, envio de lead comercial do SaaS e visualização em `/backoffice/leads`.
  - Atualizar `docs/ambientes-e-deploy-vercel.md` e `docs/operacao-producao.md` com o runbook de migração em Homologação e Produção.

---

## Non-Functional Requirements & Guardrails

- **Isolamento estrito:** nenhum dado ou lead de cliente tenant pode ser exposto na raiz do SaaS, e nenhum lead do SaaS pode ser gravado na tabela `Lead` de um tenant.
- **Zero dependência NPM nova obrigatória:** reutilizar Tailwind v4, Zod, Prisma, Nodemailer e fontes já configuradas.
- **Compatibilidade Next.js 16.5 (`cacheComponents: true`):** toda leitura de `headers()`/`cookies()`/`searchParams` deve ocorrer sob `<Suspense>` explícito (sem `export const dynamic = "force-dynamic"`).
- **Veracidade comercial:** proibido inventar métricas de clientes, avaliações, logotipos de terceiros ou preços/checkouts fictícios na página de venda do SaaS.

---

## Fora de Escopo (Fases Futuras)

- Checkout self-service com gateway de pagamento (Stripe/Asaas/Pagar.me), cobrança recorrente e criação 100% autônoma de tenant pelo visitante sem triagem comercial.
- CMS visual dedicado para editar a própria página de venda do SaaS pelo `/backoffice` (nesta fase o conteúdo comercial reside tipado em código para máxima performance e controle de conversão).
