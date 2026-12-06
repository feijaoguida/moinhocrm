# Tarefa 04-02 — Banners, Promoções e Projetos/Cases

- **Fase:** Phase 04 — Catalog & Campaigns
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar gestão de banners, campanhas promocionais e projetos/cases reais com controle de vigência por período e sanitização server-side.

## Implementação realizada
1. **Serviço (`src/modules/campaigns/service.ts`):**
   - `listBanners`, `createBanner`, `updateBanner`, `getActiveBanners` (filtra `PUBLISHED` e janela `startsAt`/`endsAt`).
   - `listPromotions`, `createPromotion`, `getActivePromotions` (sem inventar preço ou desconto).
   - `listProjectCases`, `createProjectCase`, `getPublishedProjectCases` (sanitização HTML em `bodyHtml`).
2. **Rotas Admin:**
   - `/api/admin/banners`, `/api/admin/banners/[id]`, `/api/admin/promotions` (`campaigns.manage`) e `/api/admin/projects` (`articles.manage`).

## Testes e validações executados
- `src/modules/campaigns/service.test.ts` — passou (janela de vigência de banners/promoções, sanitização de cases e isolamento por tenant).

