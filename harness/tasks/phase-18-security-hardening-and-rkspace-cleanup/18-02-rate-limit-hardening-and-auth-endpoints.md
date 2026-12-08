# Task 18-02 — Hardening de Rate Limiting e Endpoints Auth

- **Fase:** Phase 18 — Security Hardening & RKSpace Platform Cleanup
- **Status:** Concluída
- **Spec:** `specs/008-security-hardening-and-rkspace-cleanup/spec.md` (SR-02)
- **Tasks SpecKit:** T159

## Objetivo
Evitar vazamento de memória no limiter em memória, priorizar headers confiáveis de proxy no `getClientIp()` e proteger as rotas `/api/auth/reset-password`, `/api/auth/change-password` e `/api/auth/refresh` contra força bruta/abuso.

## Critérios de Aceite
- `createInMemoryRateLimiter` faz `prune` e respeita limite máximo de chaves (`MAX_TRACKED_KEYS`).
- `getClientIp` prioriza `x-vercel-forwarded-for`, `cf-connecting-ip` e `x-real-ip` antes de `x-forwarded-for`.
- Todas as rotas de autenticação retornam `429` com `Retry-After` quando excedido.
- Testes em `src/lib/security/rate-limit.test.ts` passam.

