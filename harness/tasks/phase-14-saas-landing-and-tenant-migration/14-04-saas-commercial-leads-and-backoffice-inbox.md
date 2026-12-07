# Task 14-04 — Captação de Leads Comerciais do SaaS (`PlatformLead`) e Inbox no `/backoffice`

- **Fase:** Phase 14 — SaaS Root Landing & `moinhomaquinas` Migration
- **Status:** Concluída
- **Spec:** `specs/004-saas-landing-and-moinhomaquinas-migration/spec.md` (FR-04)
- **Tasks SpecKit:** T099–T102

## Objetivo
Viabilizar captação comercial funcional na página de venda do SaaS com isolamento estrito em relação aos leads de clientes tenants, salvando em `PlatformLead` e oferecendo triagem e conversão direta para provisionamento de tenant no `/backoffice`.

## Entregáveis
- Migration Prisma `add_platform_leads` adicionando `PlatformLead` e relação opcional `convertedTenantId` em `Tenant` (`onDelete: SetNull`).
- Serviço `src/modules/saas/leads-service.ts` (validação Zod, consentimento LGPD obrigatório, gravação em `PlatformLead` e notificação SMTP opcional com degradação graciosa).
- Endpoint público `POST /api/public/saas-leads` protegido por `verifyCsrfOrigin`, rate limit por IP e honeypot anti-spam.
- Formulário client-side `src/components/saas/saas-lead-form.tsx` integrado à seção `#demonstracao` da `SaasLandingPage` (com suporte a pré-seleção do perfil de plano).
- APIs `/api/backoffice/leads` (`GET`) e `/api/backoffice/leads/[id]` (`PATCH`) protegidas por `requirePlatformAdmin()` + `verifyCsrfOrigin` + `AuditLog`.
- Tela `/backoffice/leads` (com link no `BackofficeShell`), filtro por status, edição de status/notas, indicador de leads SaaS em `/backoffice` e atalho **"Provisionar Tenant"** que pré-preenche `/backoffice/tenants?fromLead=<id>`.
- Testes Vitest validando submissão pública (LGPD, honeypot, validação) e isolamento `403` para não-Super-Admin em `/api/backoffice/leads`.

## Critérios de Aceite
- Envio do formulário na página de venda do SaaS persiste em `PlatformLead` sem criar registros em `Lead` de nenhum tenant.
- Usuários não-`isPlatformAdmin` recebem `403` em `/api/backoffice/leads` e `/api/backoffice/leads/[id]`.
- Super Admin visualiza, atualiza status/notas e inicia o provisionamento de tenant a partir de um lead no `/backoffice/leads`.
- `pnpm check` passa integralmente.

