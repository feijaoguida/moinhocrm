# Tarefa 04-03 — Leads/Orçamentos e UIs Administrativas

- **Fase:** Phase 04 — Catalog & Campaigns
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar captação pública de leads/orçamentos vinculada ao tenant resolvido pelo host, triagem administrativa de leads e telas admin de produtos, campanhas e leads.

## Implementação realizada
1. **Leads (`src/modules/leads/service.ts`):**
   - `submitPublicLead` valida entrada com Zod e garante que `productId` (quando informado) pertence ao mesmo tenant e está publicado.
   - `listLeads` e `updateLeadStatus` com trilha de auditoria sem vazar mensagens completas em `AuditLog`.
2. **Route Handlers:**
   - `POST /api/public/leads`: verificação CSRF, rate limit (5 req / 15 min por IP) e resolução de tenant via `Host`.
   - `GET /api/admin/leads` (`leads.read`) e `PATCH /api/admin/leads/[id]` (`leads.manage`).
3. **Admin UIs (`/admin/products`, `/admin/campaigns`, `/admin/leads`):**
   - Navegação atualizada em `AdminShell` e contadores no `/admin`; managers client-side integrados às APIs.

## Testes e validações executados
- `src/modules/leads/service.test.ts` — passou (vínculo com produto do tenant, rejeição cross-tenant e triagem).
- `pnpm check` (22 arquivos de teste, 43 testes) e `pnpm build` — aprovados sem warnings.

