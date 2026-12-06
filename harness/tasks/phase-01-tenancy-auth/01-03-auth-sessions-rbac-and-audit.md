# Tarefa 01-03 — Autenticação JWT/Sessões, RBAC, CSRF, Rate Limit, Auditoria e Shell Admin

- **Fase:** Phase 01 — Tenancy & Auth
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar autenticação server-side segura (Argon2id + JWT curto via `jose` + sessões persistidas com refresh token rotativo e detecção de reuso), proteção CSRF por Origin/Referer, rate limit em login, RBAC centralizado com isolamento de tenant, auditoria sem vazamento de segredos e shell administrativo inicial.

## Implementação realizada
1. **Primitivas de segurança:**
   - `src/lib/security/jwt.ts`: assinatura e verificação HS256 via `jose` (`iss: "moinhocms"`, `aud: "moinhocms-admin"`, `sub`, `sid`, expiração de 15 minutos).
   - `src/lib/security/csrf.ts`: `verifyCsrfOrigin` validando `Origin` e fallback de `Referer` contra `APP_URL` e `Host`.
   - `src/lib/security/rate-limit.ts`: interface `RateLimiter`, implementação sliding-window em memória e extração de IP (`getClientIp`).
   - `src/lib/security/cookies.ts`: cookies `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` em produção (`moinhocms_access`, `moinhocms_refresh`).
2. **Auditoria (`src/modules/audit/service.ts`):**
   - `recordAuditLog` com redação recursiva (`sanitizeAuditMetadata`) de chaves sensíveis (`password`, `secret`, `token`, `key`, `authorization`, `cookie`, `hash`).
3. **Sessões e Autenticação (`src/modules/auth/service.ts`, `src/modules/auth/types.ts`):**
   - `loginWithPassword`, `refreshSession` (rotação atômica e revogação de todas as sessões ativas em caso de reuso de refresh token revogado), `logoutSession`, `getAuthContextFromToken` e `getCurrentAuthContext`.
4. **RBAC centralizado (`src/server/policies/rbac.ts`):**
   - `hasPermission` (negar por padrão), `assertTenantScope`, `requireAuth` e `requirePermission`.
5. **Rotas e UI Admin:**
   - `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/refresh`, `GET /api/auth/me`.
   - `src/app/(admin)/admin/layout.tsx` (`robots: noindex, nofollow`), `/admin/login` (`LoginForm`), `/admin` (Server Component com `<Suspense>` compatível com `cacheComponents: true` e `LogoutButton`).

## Arquivos criados/modificados principais
- `src/lib/security/{jwt,csrf,rate-limit,cookies}.ts` e testes unitários
- `src/modules/audit/service.ts`
- `src/modules/auth/{types,service}.ts` e `src/modules/auth/service.test.ts`
- `src/server/policies/rbac.ts` e `src/server/policies/rbac.test.ts`
- `src/app/api/auth/{login,logout,refresh,me}/route.ts`
- `src/app/(admin)/admin/{layout,page}.tsx`, `src/app/(admin)/admin/login/page.tsx`
- `src/components/admin/{login-form,logout-button}.tsx`

## Testes e validações executados
- `pnpm check` (`eslint`, `tsc --noEmit`, `prettier --check .`, `vitest run`) — **passou** (12 arquivos de teste, 26 testes passando).
- `pnpm build` — **passou** (rotas `/`, `/admin`, `/admin/login`, `/api/auth/*`, `/api/health`).

