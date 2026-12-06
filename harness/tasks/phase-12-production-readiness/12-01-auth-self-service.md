# Task 12-01 — Auth Self-Service (Alterar Senha e Esqueci Minha Senha)

- **Fase:** Phase 12 — Production Readiness (Onda 4)
- **Status:** Pendente
- **Spec:** `specs/002-cms-parity-production/spec.md` (FR-05)

## Entregáveis
- Migration Prisma `PasswordResetToken` com hash SHA-256 e expiração.
- APIs `/api/auth/change-password`, `/api/auth/forgot-password`, `/api/auth/reset-password` com CSRF, rate limit, SMTP e revogação de sessões.
- Páginas `/admin/account`, `/admin/forgot-password`, `/admin/reset-password` e testes de integração.

