# Task 13-02 — Automação de Domínios via Vercel API e Guia DNS Registro.br

- **Fase:** Phase 13 — SaaS Multi-Tenant Domains & Backoffice
- **Status:** Concluída
- **Spec:** `specs/003-saas-multitenant-domains-backoffice/spec.md` (FR-02)
- **Tasks SpecKit:** T076–T079

## Objetivo
Automatizar o cadastro, verificação de DNS e remoção de domínios customizados na Vercel diretamente pelo painel administrativo, exibindo instruções copiáveis para clientes que comprarem domínio no Registro.br.

## Entregáveis
- Migration Prisma `add_tenant_plan_and_domain_verification` (`Tenant.planKey`, `Tenant.allowCustomDomains`, `Domain.verificationJson`, `Domain.lastCheckedAt`, `Domain.redirectToHostname`).
- Adapter `src/lib/vercel/domains.ts` suportando `VERCEL_DOMAINS_MODE=live` (Vercel REST API) e `mock` (Local e Homologação) com testes unitários.
- Evolução de `src/modules/domains/service.ts` para cadastrar domínios em `PENDING`, sincronizar criação/remoção com a Vercel, suportar redirect opcional `www` ↔ raiz e implementar `verifyTenantDomain()`.
- Endpoint `POST /api/admin/domains/[id]/verify` com verificação de permissões, CSRF e `AuditLog`.
- Atualização de `src/components/admin/domains-manager.tsx` com card de instruções DNS para Registro.br (`A`, `CNAME`, `TXT _vercel`), badge de status (`PENDING` / `ACTIVE`) e botão "Verificar DNS".
