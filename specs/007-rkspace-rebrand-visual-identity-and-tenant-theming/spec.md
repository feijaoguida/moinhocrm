# Feature Specification: Rebrand para RKSpace, Nova Identidade Visual (SVG + Favicon), Landing Page, Backoffice e Tema por Tenant (Phase 17)

**Feature Branch**: `007-rkspace-rebrand-visual-identity-and-tenant-theming`  
**Created**: 2026-12-07  
**Status**: Implemented  
**Reference**: `.specify/memory/constitution.md`, `harness/docs/decisions.md` (ADR-024, ADR-027)

---

## Contexto e Diretriz Estratégica

O sistema SaaS multi-tenant anteriormente identificado como `MoinhoCMS` / `moinhocrm` passa a se chamar **RKSpace** — uma plataforma de criação, publicação e gestão de websites e presença digital para empresas (pequenas, médias e grandes).

A mudança consolida uma separação clara entre:

1. **A Plataforma SaaS (`RKSpace`):** landing page institucional/comercial na raiz (`/`), portal administrativo global (`/backoffice/**`), metadados, cookies, tokens JWT e configurações padrão em `PlatformSetting`.
2. **Os Tenants Clientes (`moinhomaquinas`, `jcbebedouros`, etc.):** preservam integralmente sua própria identidade, slugs, conteúdos e **esquema de cores próprio** (`SiteSetting.themeKey` + `SiteSetting.themeTokens`) tanto no site público quanto no painel `/admin` de cada tenant.

---

## Identidade Visual Oficial RKSpace

- **Paleta Principal:**
  - **Midnight (Cor Institucional / Dark Surface):** `#11182E` (`primaryContainer`: `#1B2547`)
  - **Electric Blue (Cor Principal / CTA):** `#2563EB` (`onAction`: `#FFFFFF`)
  - **Indigo (Cor Secundária / Accent):** `#6657E8` (`onAccent`: `#FFFFFF`)
  - **Cyan (Destaques / Micro-accents):** `#22C6D8`
  - **Cloud (Fundo Claro):** `#F5F7FB`
  - **White (Superfícies / Cards):** `#FFFFFF`
  - **Gradiente Institucional:** `linear-gradient(135deg, #2563EB 0%, #6657E8 100%)`
- **Tipografia:**
  - **Títulos / Display:** `Sora` (`next/font/google`), moderna e geométrica.
  - **Textos e Painel Administrativo:** `Inter` (`next/font/google`).
- **Direção Conceitual:** Clean enterprise SaaS; proibido usar ícones/metáforas de planetas, foguetes ou estrelas ("Space" significa espaço digital da empresa).
- **Logomarca & Favicon:** Monograma geométrico entrelaçado `R + K` em gradiente ciano/azul-elétrico/índigo contendo janela 2×2 (4 quadrados arredondados em ciano/azul) no vão superior esquerdo do `R`, acompanhado do wordmark `RKSpace` (`#11182E` no tema claro, `#FFFFFF` no tema escuro).

---

## Functional Requirements

- **FR-01 — Assets Vetoriais (SVG) e Favicon RKSpace:**
  - Criar `public/brand/rkspace-mark.svg`, `public/brand/rkspace-icon.svg`, `public/brand/rkspace-logo.svg` e `public/brand/rkspace-logo-dark.svg` fiéis à logomarca fornecida.
  - Configurar `src/app/icon.svg` e regenerar `src/app/favicon.ico` para o ícone oficial da RKSpace.
  - Disponibilizar `<RkSpaceLogo />` / `<RkSpaceMark />` (`src/components/shared/rkspace-logo.tsx`) e garantir que `/brand/**` seja rota reservada e nunca prefixada com `basePath` de tenant.

- **FR-02 — Novo Preset de Tema `rkspace-saas` e Tipografia `Sora`:**
  - Carregar `Sora` via `next/font/google` em `src/app/layout.tsx` mantendo as fontes existentes dos tenants (`Barlow_Condensed`, `Wix_Madefor_Display`, `Instrument_Sans`, `Red_Hat_Mono`).
  - Registrar `"rkspace-saas"` em `THEME_KEYS`/`THEME_DEFINITIONS` (`src/modules/themes/registry.ts`) e `DEFAULT_THEME_TOKENS["rkspace-saas"]` + `FONT_PRESETS` (`"rkspace-geometric"`) em `src/modules/themes/tokens.ts`.
  - Incluir `--theme-cyan` e `--theme-gradient` em `buildThemeCssVars()`.

- **FR-03 — Rebrand da Plataforma (`moinhocms` / `moinhocrm` → `RKSpace`):**
  - Atualizar identificadores de plataforma em `package.json`, `src/lib/app-info.ts`, `src/modules/saas/seo.ts`, `src/modules/platform/service.ts`, `src/modules/saas/leads-service.ts`, `src/modules/leads/service.ts`, `src/lib/mail/smtp.ts`, `src/lib/security/jwt.ts` (retrocompatível na leitura), `src/modules/page-builder/preview-token.ts`, `src/lib/security/cookies.ts` (limpando também cookies antigos no logout), layouts de `/admin` e `/backoffice`, e labels do Backoffice.
  - Criar migration Prisma idempotente atualizando defaults de `PlatformSetting` (`brandName = 'RKSpace'`, `themeKey = 'rkspace-saas'`) e migrando o registro `"default"` caso ainda esteja com valores de fábrica antigos.
  - **Preservar integralmente** o tenant `moinhomaquinas` ("Moinho Máquinas"), o redirect `/moinho → /moinhomaquinas`, `public/images/moinho/*`, `jcbebedouros` e seus dados.

- **FR-04 — Redesign e Nova Copy da Landing Page RKSpace (`/`):**
  - Atualizar copy padrão em `src/modules/saas/landing-content.ts` e `src/modules/saas/landing-service.ts` alinhada à especificação RKSpace:
    - Hero: _"Criação e gestão de websites"_, _"Seu site profissional. Com autonomia para evoluir."_, CTAs _"Solicitar demonstração"_ e _"Ver demo ao vivo"_, preview visual de workspace `app.rkspace.com.br`.
    - Faixa institucional _"Mais que um site. Uma plataforma para o seu negócio."_ / _"Crie. Gerencie. Evolua."_.
    - 7 pilares em _"Sua empresa no controle"_ (`01` Criação de websites a `07` Infraestrutura e gestão).
    - Seção _"Para diferentes tipos de negócio"_ + _"Seu espaço digital, sua identidade"_ + _"Tecnologia para trabalhar a favor da sua empresa"_.
    - Vitrine ao vivo destacando tenants reais independentes (`/moinhomaquinas`, `/jcbebedouros`) e organização de domínios (`rkspace.com.br`, `cliente.rkspace.com.br`, `suaempresa.com.br`).
    - 4 etapas em _"Como funciona"_ (`01 Criamos seu ambiente`, `02 Personalize seu website`, `03 Publique e compartilhe`, `04 Continue evoluindo`).
    - Planos dinâmicos (`PlatformPlan`), formulário LGPD de demonstração e FAQ sem promessas externas de SEO garantido.

- **FR-05 — Esquema de Cores RKSpace no Backoffice (`/backoffice/**`):**
  - Remover todos os hex legados (`#F58321`, `#A34C00`, `#241F21`, `#181416`, `#2E282A`) de `BackofficeShell`, `/backoffice/login`, páginas e managers do Backoffice, aplicando `--platform-*` com fallback na paleta RKSpace (`#11182E`, `#2563EB`, `#6657E8`, `#22C6D8`, `#F5F7FB`, `#FFFFFF`) e exibir `<RkSpaceLogo />`.

- **FR-06 — Esquema de Cores Dinâmico por Tenant (`/admin` e Site Público):**
  - `AdminLayout` (`src/app/(admin)/admin/layout.tsx`) injeta as CSS variables do tenant resolvido (ou da plataforma RKSpace quando em `/admin` sem tenant) dentro de `<Suspense>` compatível com `cacheComponents: true`.
  - `AdminShell`, `AdminSidebarNav`, `AdminLoginPage`, `LoginForm`, `ForgotPasswordPage` e `ResetPasswordPage` consomem `var(--theme-*)` para refletir o tema de cada tenant (`/moinhomaquinas/admin` em Grafite & Laranja; `/jcbebedouros/admin` em Aqua Clean; novos tenants conforme seus tokens).
  - `AdminTenantRequired` na raiz `/admin` utiliza o esquema de cores RKSpace.
  - `PublicSiteShell` e `src/app/(public)/page.tsx` eliminam os poucos hex laranja/grafite residuais, preservando exatamente a aparência dos tenants existentes.
