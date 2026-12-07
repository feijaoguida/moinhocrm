# Task 17-02 — Rebrand Global da Plataforma e Migration Prisma

- **Fase:** Phase 17 — RKSpace Rebrand, Visual Identity & Tenant-Aware Theming
- **Status:** Concluída
- **Spec:** `specs/007-rkspace-rebrand-visual-identity-and-tenant-theming/spec.md` (FR-03)
- **Tasks SpecKit:** T151–T152

## Objetivo
Substituir todos os identificadores da plataforma SaaS (`MoinhoCMS` / `moinhocrm`) por `RKSpace` (`rkspace`), atualizar cookies/JWT com retrocompatibilidade e aplicar migration idempotente em `PlatformSetting` sem alterar os tenants `moinhomaquinas` e `jcbebedouros`.

## Critérios de Aceite
- `APP_NAME = "RKSpace"`, `APP_SLUG = "rkspace"`, `SAAS_BRAND_NAME = "RKSpace"`.
- Migration `20261207180000_rebrand_platform_rkspace` aplicada com sucesso.
- Tenant `moinhomaquinas` e redirect `/moinho -> /moinhomaquinas` intactos.

