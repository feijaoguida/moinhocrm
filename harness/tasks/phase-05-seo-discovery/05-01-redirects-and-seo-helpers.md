# Tarefa 05-01 — Schema de Redirects, Configurações SEO e Helpers

- **Fase:** Phase 05 — SEO & Discovery
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Estender o banco com redirecionamentos 301/308 e campos de verificação/analytics em `SiteSetting`, além de construir helpers tipados de Metadata API e serviço de SEO/redirects por tenant.

## Implementação realizada
1. **Schema e Migration (`add_seo_redirects`):**
   - Adicionados `googleSiteVerification`, `ga4MeasurementId` e `gtmContainerId` em `SiteSetting`.
   - Criado modelo `Redirect` (`tenantId`, `fromPath`, `toPath`, `statusCode`, `isActive`) com unicidade composta `(tenantId, fromPath)`.
2. **Metadata Helper (`src/modules/seo/metadata.ts`):**
   - `buildBaseOrigin` e `buildPageMetadata` gerando `metadataBase`, `canonical`, `robots`, `openGraph`, `twitter` e tag de verificação Google via Next.js Metadata API.
3. **Serviço SEO & Redirects (`src/modules/seo/service.ts`):**
   - `getTenantSiteSettings`, `updateTenantSiteSettings` (valida IDs GA4/GTM e controles independentes de crawlers).
   - `listRedirects`, `createRedirect` (bloqueia loops e destinos inseguros, aceita apenas 301/308), `deleteRedirect` e `resolveActiveRedirect`.

