# Implementation Plan: Phase 16 — Platform Themes, SaaS Landing CMS, Plans, Error Logs & Site Importer

**Feature:** `006-platform-themes-plans-logs-and-site-importer`  
**Spec:** [spec.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/spec.md)  
**Data Model:** [data-model.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/data-model.md)  
**Tasks:** [tasks.md](file:///home/feijao/projetos/moinhocms/specs/006-platform-themes-plans-logs-and-site-importer/tasks.md)

---

## 1. Arquitetura Técnica e Módulos

### 1.1 Sistema de Temas Dinâmicos (`src/modules/themes/`)

- Manter os presets registrados em `src/modules/themes/registry.ts` (`industrial-default`, `aqua-clean`, mais novos presets base se necessários, como `corporate-slate`) e introduzir `src/modules/themes/tokens.ts`:
  - `themeTokensSchema` (Zod) validando cores hex `#RRGGBB`, preset de fonte (`FONT_PRESETS`) e preset de borda (`RADIUS_PRESETS`).
  - `buildThemeCssVars(themeKey, themeTokens)`: gera um objeto `React.CSSProperties` (`--color-primary`, `--color-action`, `--color-surface`, etc.) determinístico para aplicação via atributo `style` + `data-theme` no `PublicSiteShell`, `SaasLandingPage` e `BackofficeShell` — zero `dangerouslySetInnerHTML` de CSS.
- **Tema da Plataforma:** `src/modules/platform/service.ts` lê `PlatformSetting` (singleton `"default"`, com fallback seguro caso ainda não exista linha) e fornece `getPlatformSettings()` para `BackofficeShell`, `SaasLandingPage`, `generateMetadata()` da raiz `/` e `/backoffice/settings`.
- **Tema do Tenant:** `SiteSetting.themeKey` + `SiteSetting.themeTokens` + `SiteSetting.faviconMediaId` são carregados em `loadPublicSiteContext()` e aplicados pelo `PublicSiteShell` + `PageSectionsRenderer` (com fallback automático para os tokens do preset quando `themeTokens` for `null`).

### 1.2 Landing Page do SaaS Administrável + Planos (`src/modules/saas/` e `src/modules/plans/`)

- **`src/modules/plans/service.ts`:**
  - CRUD completo sobre `PlatformPlan` (`listPlatformPlans`, `listActivePublicPlans`, `createPlatformPlan`, `updatePlatformPlan`, `deletePlatformPlan`) com cache/revalidação imediata e seed idempotente dos 3 planos iniciais (`starter`, `professional`, `enterprise`).
  - Regra de integridade: `deletePlatformPlan` verifica `prisma.tenant.count({ where: { planKey: plan.key } })` e retorna `409 PLAN_IN_USE` se houver tenants vinculados.
- **`src/modules/saas/landing-service.ts`:**
  - `landingContentSchema` (Zod) cobrindo Hero, Features, Vitrine ao Vivo, Como Funciona, Bloco Demonstração, FAQ, Rodapé e SEO (`seoTitle`, `seoDescription`).
  - `getPublicSaasLandingData()`: lê `PlatformSetting` + planos ativos de `PlatformPlan`, mesclando com defaults de `src/modules/saas/landing-content.ts` para garantir zero quebra mesmo em banco recém-criado.
  - UI em `/backoffice/landing` (`SaasLandingEditor`) com abas por bloco, prévia/link para `/`, botão salvar e botão **"Restaurar padrão"**.

### 1.3 Logs de Erros com Reciclagem (`src/modules/error-logs/`)

- **`src/modules/error-logs/service.ts`:**
  - `sanitizeErrorMetadata()` e `sanitizeErrorMessage()` removem chaves/valores sensíveis (`password`, `token`, `authorization`, `cookie`, `secret`, `apiKey`) e truncam `stack` (ex.: máximo 4.000 caracteres).
  - `computeErrorFingerprint(source, code, message, path)`: SHA-256 curto para agrupar ocorrências repetidas em logs não resolvidos (`occurrences + 1`, `lastSeenAt = now`).
  - `recordSystemError(input)`: grava `SystemErrorLog` de forma defensiva (`try/catch` interno para nunca derrubar o fluxo principal se o banco estiver indisponível).
  - `handleRouteError()` (`src/lib/http/route-errors.ts`): registra automaticamente erros `>= 500` (e erros inesperados) com `source`, `path`, `method`, `tenantId`, `userId`.
  - `recycleErrorLogs(policy)`: executa limpeza em lote (`resolvedOnly`, `olderThanDays`, `maxRows`) dentro de limites seguros e grava `AuditLog` (`backoffice.error_logs.recycle`).
- **Rotas:**
  - `/backoffice/logs` + `/api/backoffice/logs` (`GET`), `/api/backoffice/logs/[id]` (`PATCH` resolver/reabrir), `/api/backoffice/logs/recycle` (`POST` reciclagem manual) e `/api/internal/cron/recycle-error-logs` (`POST` protegido por `CRON_SECRET`).

### 1.4 Importador de Sites no Super Admin (`src/modules/importer/`)

- **Dependência para leitura de `.zip`:** adicionar biblioteca pura TypeScript/JS sem binários nativos (ex.: `fflate`), compatível com Node 24 e Vercel Serverless, registrando a justificativa de conformidade antes da implementação.
- **Camada de Segurança do ZIP (`src/modules/importer/zip-security.ts`):**
  - Limite máximo do arquivo `.zip` (50 MB), limite máximo descomprimido total (120 MB), limite máximo de entradas (500 arquivos), rejeição de caminhos absolutos, `..` (_zip-slip_) e extensões executáveis/perigosas.
- **Cenário 1 — Motor Estruturado (`src/modules/importer/structured-importer.ts`):**
  - Lê `site.json` e valida com `sitePackageManifestSchema` + `validateSectionInput()` em cada seção.
  - Modo **`dryRun` (`POST /api/backoffice/importer/preview`)**: valida tudo sem gravar no banco nem no storage, retornando plano de importação (tenant novo vs. atualização, contagem de páginas/seções/produtos/categorias/menus/redirects/mídias e warnings).
  - Modo **`execute` (`POST /api/backoffice/importer/execute`)**:
    1. Garante ou cria o `Tenant` + roles + usuário admin inicial (se novo tenant) ou valida tenant alvo existente.
    2. Valida cada imagem de `assets/` via `validateUpload()` (magic bytes) e persiste no storage via `MediaAsset` (`PUBLIC`), construindo um mapa `relativePath -> "/api/media/<id>"`.
    3. Reescreve referências `assets/...` encontradas em `siteSettings`, `pages[].sections[].data`, `products[].images` e `categories` para as URLs/IDs reais de `MediaAsset`.
    4. Executa upsert transacional de `SiteSetting`, `Menu`/`MenuItem`, `ProductCategory`, `Product` (+ `ProductImage`), `Page` (+ `PageSection`) e `Redirect`, registrando `AuditLog`.
- **Cenário 2 — Conversor Assistido HTML (`src/modules/importer/html-converter.ts`):**
  - Lê arquivos `.html`, `js/tailwind-config.js` e `css/styles.css` do `.zip` usando parser textual/estrutural determinístico (sem DOM real com execução de script), extraindo:
    - Paleta e fontes de `tailwind-config.js` / `:root` CSS → rascunho de `themeTokens`.
    - `<header>` / `<nav>` / `<footer>` → rascunho de `menus`.
    - Seções marcadas com `data-section-type` / `id` / headings semânticos → rascunho de `pages[].sections` no formato `SECTION_CATALOG`.
    - Quando houver bloco ambíguo e um provedor de IA estiver configurado no backoffice, oferece refino assistido opcional sempre sujeito à revisão humana na tela antes do `dryRun`.
- **UI `/backoffice/importer`:**
  - Stepper claro: `1. Enviar ZIP (Cenário 1 ou 2)` → `2. Revisar manifesto / relatório` (quando Cenário 2 ou edição rápida de `site.json`) → `3. Dry-Run / Prévia` → `4. Importar e Publicar` + aba fixa **"Guia & Prompt para IA"** com download de `site-template.json` e botão copiar prompt.

---

## 2. Sequência de Implementação Planejada

1. **16-01:** Migration `add_platform_settings_plans_error_logs` (`PlatformSetting`, `PlatformPlan`, `SystemErrorLog`, `SiteSetting.themeTokens`/`faviconMediaId`), registry de `themeTokens` e `/backoffice/settings` + tema dinâmico no Backoffice, SaaS e Tenants.
2. **16-02:** CRUD de `PlatformPlan` (`/backoffice/plans`) + Editor da Landing Page SaaS (`/backoffice/landing`) + conexão dinâmica de `/` ao banco.
3. **16-03:** `SystemErrorLog`, captura centralizada sanitizada, deduplicação por `fingerprint`, tela `/backoffice/logs`, reciclagem manual e cron `/api/internal/cron/recycle-error-logs`.
4. **16-04:** Engine do Importador Cenário 1 (`site.json` + `assets/` → `MediaAsset`), segurança anti zip-slip/zip-bomb, dry-run e execução transacional (`/backoffice/importer`).
5. **16-05:** Conversor Assistido Cenário 2 (HTML/Tailwind/JS → rascunho `site.json` revisável) + documentação/template/prompt integrados na UI de `/backoffice/importer`.
6. **16-06:** Suíte completa de testes Vitest + Playwright E2E da Fase 16, atualização de documentação e gate final (`pnpm check`, `pnpm build`, `pnpm test:e2e`).

---

## 3. Estratégia de Testes

- **Vitest (unitário + integração):**
  - Validação estrita de `themeTokensSchema` (rejeita XSS/CSS injection) e geração de CSS vars.
  - CRUD de `PlatformPlan` (bloqueio `409` em plano em uso) e `PlatformSetting` + fallback da Landing Page SaaS.
  - `SystemErrorLog`: redação de segredos, deduplicação por `fingerprint`, filtros e reciclagem (`resolvedOnly`, `olderThanDays`, `maxRows`) + proteção `CRON_SECRET`.
  - Importador Cenário 1: rejeição de zip-slip (`../`), extensão proibida, magic bytes inválidos, reescrita `assets/...` → `/api/media/<id>`, dry-run sem efeitos colaterais e efetivação idempotente.
  - Importador Cenário 2: conversão de pacote HTML de exemplo gerando `site.json` válido pelo `sitePackageManifestSchema`.
- **Playwright E2E:**
  - Alterar tema e plano no `/backoffice` e verificar reflexo na raiz `/` e no `/backoffice`.
  - Editar texto da Landing Page SaaS em `/backoffice/landing` e confirmar na raiz `/`.
  - Visualizar, resolver e reciclar logs em `/backoffice/logs`.
  - Importar um `.zip` estruturado em `/backoffice/importer` (dry-run + execução) e navegar no novo tenant criado.
