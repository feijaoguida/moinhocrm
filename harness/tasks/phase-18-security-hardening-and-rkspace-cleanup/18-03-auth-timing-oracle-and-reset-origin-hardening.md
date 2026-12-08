# Task 18-03 — Timing Oracle, Origem de Reset e Segurança de Seeds

- **Fase:** Phase 18 — Security Hardening & RKSpace Platform Cleanup
- **Status:** Concluída
- **Spec:** `specs/008-security-hardening-and-rkspace-cleanup/spec.md` (SR-03)
- **Tasks SpecKit:** T160

## Objetivo
Mitigar enumeração de usuários por timing no login, impedir Host Header Poisoning no e-mail de redefinição de senha e evitar sobrescrita de senhas já alteradas em reexecuções dos seeds (mantendo o fallback `MC123456`).

## Critérios de Aceite
- `loginPlatformAdmin` e `loginWithPassword` executam `verifyPassword` com hash *dummy* quando o usuário não existe.
- `/api/auth/forgot-password` usa `resolveEffectiveAppUrl(getServerEnv())` + `tenant.basePath`.
- `prisma/seed.ts` e `prisma/seeds/jcbebedouros.ts` não atualizam `passwordHash` no bloco `update` do `upsert`.

