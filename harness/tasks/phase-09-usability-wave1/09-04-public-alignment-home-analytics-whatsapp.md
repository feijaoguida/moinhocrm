# Tarefa 09-04 — Alinhamento Admin ↔ Site Público (Home Editável, GA4/GTM, WhatsApp Dinâmico e Slots)

- **Fase:** Phase 09 — Usability & Backend-UI Alignment (Onda 1)
- **SpecKit:** `US-04` · `T016`–`T021`
- **Status:** Pendente
- **Dependências:** `09-01`, `09-02`
- **Migração Prisma:** Sim — **Migração 1 (`add_site_contact_and_lead_lgpd`)**
- **Pacotes NPM:** Nenhum

## Objetivo
Fazer com que todas as configurações editadas no painel reflitam fielmente no site público: Home (`/`) controlada pelo Page Builder com blocos dinâmicos reais, injeção efetiva de GA4/GTM com CSP adequada, WhatsApp dinâmico vindo do banco e conexão dos slots de banner disponíveis.

## O que já existe (reutilizar)
- `src/modules/page-builder/catalog.ts` e `src/components/page-builder/section-renderer.tsx`: 14 blocos tipados.
- `src/modules/seo/service.ts`: `SiteSetting` já persiste `ga4MeasurementId` e `gtmContainerId` (validados por regex).
- `src/modules/campaigns/service.ts`: `getActiveBanners(tenantId, placement)` e `Banner.mobileImageId`.

## Arquivos previstos
- `prisma/schema.prisma` + `prisma/migrations/*_add_site_contact_and_lead_lgpd/*`
- `prisma/seed.ts`
- `src/modules/page-builder/catalog.ts`
- `src/modules/page-builder/metadata.ts`
- `src/components/admin/section-visual-form.tsx`
- `src/components/page-builder/section-renderer.tsx`
- `src/modules/public/site-context.ts`
- `src/components/public/site-shell.tsx`
- `src/components/public/quote-request-form.tsx`
- `src/components/public/analytics-scripts.tsx` *(novo)*
- `src/app/(public)/layout.tsx`
- `src/app/(public)/page.tsx`
- `src/app/(public)/equipamentos/page.tsx`
- `src/components/admin/campaigns-manager.tsx`
- `src/lib/security/headers.ts` + `src/lib/security/headers.test.ts`
- `src/modules/page-builder/catalog.test.ts`, `src/modules/public/public-site.test.ts`

## Plano técnico detalhado

### 1. Migração 1 (`add_site_contact_and_lead_lgpd`)
- Em `SiteSetting`: adicionar `whatsappNumber String?`, `logoMediaId String?`, `leadNotificationEmail String?`.
- Em `Lead` (preparando `09-06` na mesma migração para evitar migrações picadas): adicionar `originPath String?`, `consentAccepted Boolean @default(false)`, `consentAt DateTime?`, `consentVersion String?`.
- Rodar `pnpm prisma migrate dev --name add_site_contact_and_lead_lgpd` e `pnpm db:generate`.

### 2. Home 100% Editável e Blocos Dinâmicos
- Registrar novo bloco `articles_grid` em `catalog.ts`, `metadata.ts` e `section-visual-form.tsx`.
- Estender `PageSectionsRenderer` em `src/components/page-builder/section-renderer.tsx` com prop opcional `dynamicData?: { products, categories, projects, articles, whatsappHref }` para que `products_grid`, `categories_grid`, `project_cases` e `articles_grid` renderizem os cards reais vindos do PostgreSQL (com fallback limpo caso `dynamicData` não seja passado no mini-preview).
- Refatorar `src/app/(public)/page.tsx`: carregar seções visíveis da página `home` e renderizar todas via `PageSectionsRenderer` com `dynamicData` (mantendo fallback mínimo apenas se a página `home` não tiver seções cadastradas).
- Atualizar `prisma/seed.ts` de forma idempotente para criar as seções completas da Home atual no `PageSection` (quando a Home tiver apenas o Hero inicial ou estiver vazia), preservando exatamente o visual Stitch.

### 3. GA4/GTM, CSP, WhatsApp Dinâmico e Slots de Banner
- Criar `src/components/public/analytics-scripts.tsx` (renderizando scripts GA4 e/ou GTM com `next/script` `afterInteractive` somente quando os IDs corresponderem a `^G-[A-Z0-9]+$` / `^GTM-[A-Z0-9]+$`) e incluir em `src/app/(public)/layout.tsx` dentro de `<Suspense>`.
- Atualizar `CONTENT_SECURITY_POLICY` em `src/lib/security/headers.ts` (e `headers.test.ts`) para liberar `https://www.googletagmanager.com` em `script-src` e `https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com` em `connect-src` e `img-src`.
- Em `src/modules/public/site-context.ts`: calcular `whatsappHref` a partir de `settings.whatsappNumber || settings.contactPhone` (normalizado `https://wa.me/<digitos>` ou `null` se ausente). Passar `whatsappHref` para `PublicSiteShell`, `QuoteRequestForm` e `dynamicData` da Home, removendo o número `5549991458820` hardcoded.
- Renderizar banner ativo do slot `catalog-top` em `src/app/(public)/equipamentos/page.tsx` e `home-mid` na Home (entre seções ou abaixo do bloco de destaque), usando `<picture>`/`source` quando `mobileImageId` estiver preenchido.
- Adicionar seleção de `mobileImageId` via `MediaPicker` no drawer de banners de `src/components/admin/campaigns-manager.tsx`.

## Segurança e Next.js 16.5
- Sob `cacheComponents: true`, leituras de `loadPublicSiteContext()` em `src/app/(public)/layout.tsx` devem ficar dentro de `<Suspense>` dedicado para `AnalyticsScripts`.
- Nunca interpolar IDs de analytics sem validação por regex estrita.

## Testes e validação
- Atualizar `src/lib/security/headers.test.ts` e `src/modules/page-builder/catalog.test.ts` (incluindo `articles_grid`).
- Testar `whatsappHref` e renderização SSR da Home em `src/modules/public/public-site.test.ts`.
- Executar `pnpm check` e `pnpm build`.

## Critérios de aceite
- Reordenar ou ocultar qualquer bloco da página `home` no Page Builder altera a página `/` publicada.
- Configurar `ga4MeasurementId` / `gtmContainerId` injeta o script no HTML público sem violar a CSP.
- Todo botão de WhatsApp do site usa `SiteSetting.whatsappNumber` / `contactPhone`.
- Slots `home-top`, `home-mid`, `catalog-top` e `mobileImageId` funcionam ponta a ponta.

