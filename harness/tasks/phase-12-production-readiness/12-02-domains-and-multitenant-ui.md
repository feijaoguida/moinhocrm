# Task 12-02 — Gestão de Domínios (`/admin/domains`) e Multi-Tenant na UI

- **Fase:** Phase 12 — Production Readiness (Onda 4)
- **Status:** Pendente
- **Spec:** `specs/002-cms-parity-production/spec.md` (FR-06)

## Entregáveis
- CRUD de domínios (`/api/admin/domains/**` + `/admin/domains`) com proteção do último domínio ativo primário.
- Troca de tenant (`POST /api/auth/switch-tenant` + seletor no header) e painel `/admin/tenants` para `isPlatformAdmin`.
- Testes de integração de isolamento multi-tenant.

