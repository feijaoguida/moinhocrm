# Tarefa 01-02 — Resolução de tenant/domínio e seed idempotente

- **Fase:** Phase 01 — Tenancy & Auth
- **Status:** Concluída
- **Data:** 2026-12-04

## Objetivo
Implementar catálogo base de permissões, normalização de hostnames, resolução server-side de tenant por domínio ativo/verificado, hash de senha com Argon2id e seed idempotente para o tenant inicial.

## Implementação realizada
1. **Catálogo de permissões e papéis (`src/modules/auth/permissions.ts`):**
   - Definidas 22 permissões granulares e os papéis de sistema `TENANT_ADMIN`, `EDITOR` e `COMMERCIAL`.
2. **Normalização e resolução de tenant:**
   - Criado `normalizeHostname` em `src/modules/domains/hostname.ts` (lowercase, remoção de porta e ponto final DNS, rejeição de entradas malformadas).
   - Criado `resolveTenantByHost` e `getPublicTenantContext` em `src/modules/tenants/resolve-tenant.ts`, filtrando por `status: "ACTIVE"`, `verifiedAt: { not: null }` e `tenant.status: "ACTIVE"`, sem confiar em headers como `x-tenant-id`.
3. **Hash de senha Argon2id (`src/lib/security/password.ts`):**
   - Implementado `hashPassword` e `verifyPassword` utilizando `crypto.argon2Sync("argon2id", ...)` nativo do Node 24 (`m=19456,t=2,p=1`) e comparação em tempo constante com `timingSafeEqual`.
4. **Seed idempotente (`prisma/seed.ts`):**
   - Popula permissões, tenant `moinho` (`Moinho Máquinas`), domínio verificado `localhost`, papéis de sistema e usuário administrador inicial (`admin@moinho.local`).

## Arquivos criados/modificados principais
- `src/modules/auth/permissions.ts`
- `src/modules/domains/hostname.ts`, `src/modules/domains/hostname.test.ts`
- `src/modules/tenants/resolve-tenant.ts`, `src/modules/tenants/resolve-tenant.test.ts`
- `src/lib/security/password.ts`, `src/lib/security/password.test.ts`
- `prisma/seed.ts`

## Testes e validações executados
- `pnpm db:seed && pnpm db:seed` — **passou** (idempotente em duas execuções consecutivas).
- `pnpm test` — **passou** (inclui testes unitários de hostname, Argon2id e teste de integração de resolução/isolamento de tenant contra PostgreSQL).

