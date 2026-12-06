# Tarefa 07-01 — Layout Público Industrial, JSON-LD e Home

- **Fase:** Phase 07 — Moinho Website
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar o shell público industrial com navegação por tenant, rodapé com status neutro para dados pendentes, emissão segura de JSON-LD e página inicial conectada ao Page Builder e catálogo publicado.

## Implementação realizada
1. **Contexto e JSON-LD (`src/modules/public/site-context.ts`, `src/components/seo/json-ld-script.tsx`):**
   - `loadPublicSiteContext` resolve tenant via host e carrega `SiteSetting` + menu `header`.
   - `JsonLdScript` serializa dados estruturados escapando `<`.
2. **Shell Público (`src/components/public/site-shell.tsx`):**
   - Header industrial com tema escuro/âmbar, menu dinâmico do tenant, emissão de `Organization` e `WebSite` JSON-LD e rodapé que sinaliza campos pendentes sem inventar dados de negócio.
3. **Home (`src/app/(public)/page.tsx`):**
   - Renderiza banner ativo (se existir), seções publicadas da página `home` e grade de equipamentos publicados, com `generateMetadata` e `<Suspense>`.

