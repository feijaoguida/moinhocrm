# Task 13-04 — Documentação dos 3 Ambientes na Vercel e Verificação E2E

- **Fase:** Phase 13 — SaaS Multi-Tenant Domains & Backoffice
- **Status:** Concluída
- **Spec:** `specs/003-saas-multitenant-domains-backoffice/spec.md` (FR-04, FR-05)
- **Tasks SpecKit:** T084–T086

## Objetivo
Documentar a operação completa em Local, Homologação na Vercel e Produção na Vercel e validar ponta a ponta o fluxo de provisionamento no `/backoffice` e acesso multi-tenant híbrido via Playwright.

## Entregáveis
- Guia `docs/ambientes-e-deploy-vercel.md` detalhando:
  - **Local:** `localhost:3000/<slug>`, `<slug>.localhost:3000` e `/etc/hosts` para simular domínio próprio.
  - **Homologação (Vercel):** branch `staging` → `moinhocrm-homolog.vercel.app`, Neon branch `staging`, S3/R2 de homologação e `VERCEL_DOMAINS_MODE=mock`.
  - **Produção (Vercel):** branch `main` → `moinhocrm.vercel.app`, checklist de migração futura para `sistemasaas.com.br` + `*.sistemasaas.com.br` e `VERCEL_DOMAINS_MODE=live`.
- Spec Playwright `e2e/backoffice-and-multitenant.spec.ts` cobrindo: Super Admin cria tenant no `/backoffice` → admin inicial do tenant loga em `/admin` → site público do tenant responde em `/<slug>`.
- Execução completa de `pnpm check`, `pnpm build` e `pnpm test:e2e`, com atualização final do Harness, SpecKit e `docs/PROGRESS.md`.
